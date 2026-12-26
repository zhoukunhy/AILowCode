# 模板 Schema 说明（ScreenSchema）

一份大屏工程 = 一份 `ScreenSchema` JSON（导出为 `screen.json`）。低代码平台版（在线渲染 / 编辑器 / 预览）与自研代码版（代码导出）共用同一份 schema，做到「数据和视图分离」：模板只描述布局、组件属性、数据源与事件，换数据源不改布局。

- 类型定义：`packages/screen-core/src/types/screen.ts`、`packages/screen-core/src/types/widget.ts`
- 归一化与校验：`packages/screen-core/src/engine/schema.ts`（`normalizeScreen` / `validateScreen`）
- 内置模板：`packages/screen-core/src/templates/`（`command-center.ts`、`energy-monitor.ts`、`park-ops.ts`）
- 代码导出：`packages/screen-core/src/codegen/index.ts`

## 1. 顶层结构

```json
{
  "schemaVersion": "1.0.0",
  "id": "tpl-command-center",
  "name": "城市运行指挥中心",
  "description": "综合态势、区域分析与事件处置",
  "scenario": "指挥中心",
  "tags": ["综合监控", "多场景"],
  "theme": "tech-blue",
  "viewport": {
    "designWidth": 1920,
    "designHeight": 1080,
    "scaleMode": "fit",
    "minScale": 0.2,
    "maxScale": 2,
    "background": "#040e22"
  },
  "carousel": { "enabled": true, "interval": 12000 },
  "defaultSceneId": "scene-overview",
  "scenes": [ /* ScreenScene[] */ ],
  "author": "",
  "version": "1.0.0",
  "updatedAt": "2026-12-25T00:00:00.000Z"
}
```

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `schemaVersion` | string | 否 | 当前 `1.0.0`，缺省由 `normalizeScreen` 补齐 |
| `id` | string | 是 | 屏 / 模板唯一标识 |
| `name` | string | 是 | 大屏名称，校验不允许为空 |
| `description` | string | 否 | 描述 |
| `scenario` | string | 是 | 业务分类，模板库按它筛选（如「指挥中心」） |
| `tags` | string[] | 否 | 标签，模板卡片展示 |
| `theme` | string | 否 | 主题 key，缺省 `tech-blue`；对应 `themePresets` |
| `viewport` | object | 否 | 设计稿尺寸与缩放策略，见 §2 |
| `scenes` | ScreenScene[] | 是 | 至少 1 个场景，见 §3 |
| `defaultSceneId` | string | 是 | 默认场景 id，不存在时归一化为第一个场景 |
| `carousel` | object | 否 | 自动轮播 `{ enabled?: boolean, interval?: number }`，默认 `{ enabled: false, interval: 10000 }` |
| `author` / `version` / `updatedAt` | string | 否 | 元信息，`updatedAt` 在编辑保存时自动刷新 |

> 模板文件额外用 `ScreenTemplate` 包装：`{ id, name, scenario, description, tags, cover: [主色, 辅色], schema }`，`cover` 只用于模板卡片封面渐变。

## 2. viewport 视口与自适应

| 字段 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `designWidth` | number | `1920` | 设计稿宽 |
| `designHeight` | number | `1080` | 设计稿高 |
| `scaleMode` | enum | `fit` | 缩放策略，见下表 |
| `minScale` / `maxScale` | number | `0.2` / `2` | 等比缩放时的上下限（仅等比策略生效） |
| `background` | string | 主题画布底色 | CSS background，作用于外层容器与缩放画布（建议只放底色，背景图用场景级配置） |

`computeScale(viewport, container)`（`packages/screen-core/src/engine/viewport.ts`）计算 `{ scaleX, scaleY, width, height, offsetX, offsetY }`，画布居中显示：

| scaleMode | 计算 | 适用 |
| --- | --- | --- |
| `fit` | `scale = min(容器宽/设计宽, 容器高/设计高)` | 等比全览，留边（拼接屏 / 普通显示器通用） |
| `cover` | `scale = max(...)` | 等比铺满，超出裁切 |
| `width` | `scale = 容器宽/设计宽` | 宽度对齐，高度可能溢出 |
| `height` | `scale = 容器高/设计高` | 高度对齐 |
| `stretch` | 非等比拉伸 `scaleX`、`scaleY` | 铺满不变形需求较弱时 |
| `none` | 不缩放，按设计稿尺寸渲染 | 固定画布 / 调试 |

## 3. scenes[] 场景

一个屏包含多个可切换的场景（等价于「总览 / 告警 / 明细」多布局）。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 场景唯一标识 |
| `name` | string | 场景名，预览页底部按钮文案 |
| `description` | string | 可选描述 |
| `background` | string | 场景底色（CSS color / gradient） |
| `backgroundImage` | object | 背景图 `{ url, fit?: 'cover' \| 'contain' \| 'stretch', opacity?: number }`，叠加在底色之上、图层之下；编辑器右侧「场景」页签可配置 |
| `layers` | LayerNode[] | 图层列表，见 §4 |
| `dataSources` | DataSourceConfig[] | 场景级数据源，见 §5 |
| `interactions` | InteractionRule[] | 联动规则，见 §6 |

场景叠放顺序：`background` 底色 → `backgroundImage` 背景图（`z-index: 0`，居中不重复）→ 图层（`zIndex` 从 1 起）。

## 4. layers[] 图层

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 图层唯一标识 |
| `name` | string | 图层名（图层树 / 编辑器标签显示） |
| `type` | string | 组件类型，取值见 `组件库文档.md`（如 `chart.bar`、`indicator.metric`） |
| `rect` | object | 设计稿坐标与尺寸 `{ x, y, width, height, rotate?, opacity? }`，单位 px，`rotate` 顺时针角度，`opacity` 0~1 |
| `zIndex` | number | 层级，数值越大越靠上；归一化时缺省按数组顺序补齐 |
| `visible` | boolean | 是否显示，缺省 `true` |
| `locked` | boolean | 预留字段，当前未生效 |
| `props` | object | 组件属性，字段由组件 `propSchema` 定义 |
| `style` | object | 图层级通用样式 `{ background?, borderColor?, borderWidth?, borderRadius?, padding?, shadow? }`，当前编辑器未暴露 |
| `data` | object | 数据绑定，见 §5 |
| `children` | LayerNode[] | 预留字段（组合图层），当前未生效 |

## 5. data 数据绑定与 dataSources

### 5.1 图层绑定 LayerDataBinding

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `mode` | enum | `static` 静态数据 / `query` 查数据源 / `stream` 流式订阅；运行时按 `sourceId` 对应数据源类型决定走拉取还是订阅，`websocket` 类型自动走订阅 |
| `sourceId` | string | 引用 `scene.dataSources[].id`；为空时用 `staticData` |
| `staticData` | array | 静态数据行数组（`mode: static`） |
| `params` | object | 图层级请求参数（联动 `setParams` / `filter` 也会写入） |
| `fieldMapping` | object | `{ category?, value?, series?, name?, extra? }`，留空按 `name` / `value` / `series` 自动识别 |
| `transforms` | array | 数据加工规则，按顺序执行，见 5.3 |
| `refreshInterval` | number | 轮询间隔（ms），0 或不填表示不轮询 |

### 5.2 数据源 DataSourceConfig

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 数据源唯一标识，图层通过 `sourceId` 引用 |
| `name` | string | 数据源名称（编辑器下拉显示） |
| `type` | enum | `static` / `http` / `mock` / `websocket` |
| `enabled` | boolean | 数据源管理弹窗可配置；当前运行时不会跳过停用数据源 |
| `config` | object | 各类型的配置，见下表 |

| type | config 字段 | 说明 |
| --- | --- | --- |
| `static` | `data` 或 `rows`（行数组） | 直接返回配置数据；图层 `staticData` 优先于数据源 `config.data` |
| `mock` | `categories: string[]`、`series: string[]`、`min`、`max`、`precision` | 按 `seed = hash(id + categories)` 生成稳定的模拟数据，默认分类为 6 个城市、`min 20`、`max 100` |
| `http` | `url`、`method`（默认 GET）、`headers`、`params`、`dataPath`、`viaGateway` | 标准 REST 拉取；`GET` 时 `params` 拼到查询串，其余方法作为 JSON body；`dataPath` 支持点路径（如 `data.list`）从响应中取数组；响应若为 `{ list / rows / records / items / data }` 结构会自动解包；`viaGateway: true` 且已登录时经 `nest-server` 的 `/api/screen-gateway/proxy` 服务端转发，未登录自动退回浏览器直连 |
| `websocket` | `url`、`channel`、`viaGateway`、`interval`、`mock`、`subscribeMessage`、`dataPath`、`params`、`reconnect`、`reconnectDelay` | 长连接实时数据源：`url` 为空或 `viaGateway: true` 时经网关 `ws://<server>/ws/screen-gateway?token=<JWT>` 订阅；`channel` 为频道名；`interval` 默认取 `binding.refreshInterval` 兜底 2000ms；`mock` 默认 `true` 接收服务端模拟推送，设为 `false` 仅接收 publish 推送；`subscribeMessage` 为字符串时直接发送、为对象时与默认订阅消息合并；`dataPath` 支持点路径；默认断线重连（`reconnectDelay` 默认 3000ms） |

参数合并顺序（后者覆盖前者）：`source.config.params` → `layer.data.params` → 联动运行时写入的 `params`。`http` 请求带 `AbortController`，组件卸载或重新取数时中断；`websocket` 订阅取消时关闭连接并清理重连定时器。

**WebSocket 网关协议**（`WS /ws/screen-gateway?token=<JWT>`，token 为登录接口返回的 `access_token`，非法 token 以关闭码 `4001` 断开）：

| 方向 | 消息 | 说明 |
| --- | --- | --- |
| 客户端 → 服务端 | `{ "action": "subscribe", "channel": "demo", "interval": 2000, "mock": true }` | 订阅频道；`mock` 也可传对象 `{ categories, series, min, max, precision }` 定制模拟数据 |
| 客户端 → 服务端 | `{ "action": "unsubscribe", "channel": "demo" }` / `{ "action": "ping" }` | 取消订阅 / 心跳 |
| 服务端 → 客户端 | `{ "type": "subscribed", "channel": "demo", "interval": 2000 }` | 订阅成功 |
| 服务端 → 客户端 | `{ "type": "data", "channel": "demo", "data": [...], "ts": 1700000000000 }` | 数据推送（模拟推送或 `POST /api/screen-gateway/channels/:channel/publish` 的推送） |
| 服务端 → 客户端 | `{ "type": "pong", "ts": ... }` / `{ "type": "error", "message": "..." }` | 心跳响应 / 错误 |

**异常降级**：取数或订阅失败时不抛出到界面，保留上一帧数据并在组件右上角显示「数据异常 · 显示上次结果」；无历史数据时显示「数据加载异常」。

**扩展数据源**：实现 `DataSourceAdapter`（`type` / `label`，非流式实现 `request`，流式实现 `subscribe` 并返回取消订阅函数），通过 `DataSourceManager.register()` 或在 `ScreenRuntimeProvider` 的 `adapters` 属性传入即可，无需改 schema。

### 5.3 transforms 数据加工

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | enum | `sort` 排序 / `limit` 截断 / `filter` 过滤 |
| `field` | string | 作用字段；`sort` 默认 `value`，`filter` 必填 |
| `order` | enum | `sort` 用：`asc` / `desc` |
| `value` | unknown | `limit` 的条数（默认 10）；`filter` 的比较值 |
| `operator` | enum | `filter` 用：`eq`（默认）/ `neq` / `gt` / `gte` / `lt` / `lte` / `contains` |

```json
{
  "data": {
    "mode": "query",
    "sourceId": "ds-ranking",
    "transforms": [
      { "type": "sort", "field": "value", "order": "desc" },
      { "type": "limit", "value": 10 }
    ]
  }
}
```

### 5.4 取数流程

非流式：`useScreenData`（screen-kit）→ `DataSourceManager.request` → 适配器取数 → `toRows` 解包 → `applyTransforms` 加工 → 组件消费（图表再经 `normalizeSeries` 归一化为 `{ categories, series, rows }`）→ 联动 `filter` 命中时按 `field === value` 裁剪（未命中保留全量，避免空态）→ 若配置 `refreshInterval` 则定时重取。

流式（`websocket`）：`useScreenData` 通过 `DataSourceManager.supportsStream` 判定后调用 `DataSourceManager.subscribe` → 适配器建立连接并持续 `onData` → 每帧同样经过 `toRows` / `applyTransforms` / 联动过滤 → 组件卸载或绑定变化时取消订阅。

## 6. interactions[] 联动规则

```json
{
  "id": "rule-1",
  "name": "点击区域联动事件列表",
  "enabled": true,
  "from": { "layerId": "cc-s1-bar", "event": "click", "field": "name" },
  "action": {
    "type": "filter",
    "targetLayerIds": ["cc-s1-table"],
    "sceneId": null,
    "params": {}
  }
}
```

| 字段 | 说明 |
| --- | --- |
| `id` | 规则唯一标识 |
| `name` | 可选名称 |
| `enabled` | 是否启用，`false` 时忽略该规则 |
| `from.layerId` | 事件来源图层 id |
| `from.event` | 事件类型：`click` / `hover` / `load` / `change`（当前只有图表类派发 `click`） |
| `from.field` | 从事件载荷中取值的字段名（图表点击载荷为 `{ name, seriesName, value, data }`） |
| `action.type` | `filter` / `highlight` / `switchScene` / `setParams` / `refresh` |
| `action.targetLayerIds` | 目标图层 id 数组；为空表示当前场景除 `decoration.frame` 外的全部图层 |
| `action.sceneId` | `switchScene` 的目标场景 id |
| `action.params` | `setParams` 写入的固定参数 |

| action.type | 行为 |
| --- | --- |
| `filter` | 取 `from.field` 在事件载荷中的值，写入目标图层的 `filters` 与 `params`，目标图层重新取数并按该字段等值裁剪 |
| `highlight` | 给目标图层加主题强调色描边（`outline`） |
| `refresh` | `refreshToken + 1`，当前场景所有图层重新取数 |
| `switchScene` | 切换到 `action.sceneId` 场景并清空过滤条件 |
| `setParams` | 把 `action.params` 与提取到的字段值合并写入目标图层请求参数，触发重新取数 |

运行时由 `ScreenRuntimeProvider` 统一调度；组件通过 `useScreenRuntime().emitInteraction(layer, event, payload)` 派发；`LinkageBus` 提供 `layer:<layerId>:<event>` 通道供外部订阅。

> 说明：`filter` 动作的裁剪字段就是 `from.field` 本身，目标数据行里必须存在同名字段且值一致才会命中；未命中时保留全量数据（避免空态）。内置模板的示例规则（点击区域柱状图联动类型占比 / 事件列表）目标数据里没有区域字段，因此裁剪通常不命中，但联动值会写入目标图层 `params`，对接真实接口后由后端按参数过滤。

## 7. carousel 自动轮播

| 字段 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `enabled` | boolean | `false` | 是否启用多场景自动轮播（内置模板为 `true`） |
| `interval` | number | `10000` | 切换间隔（ms），运行时下限 2000ms |

- 轮播在**预览页**与**导出代码版**生效，编辑器内不轮播
- `useSceneCarousel`（screen-kit）：按 `scenes` 顺序循环切换，支持手动暂停 / 恢复；鼠标悬停在轮播控制区时暂停
- 单场景或 `enabled: false` 时不轮播

## 8. 片段 ScreenFragment（可选）

```ts
interface ScreenFragment {
  id: string
  name: string
  width: number
  height: number
  layers: LayerNode[]
  createdAt: string
}
```

`createFragment` / `instantiateFragment`（`packages/screen-core/src/engine/fragment.ts`）支持把一组图层沉淀为可复用片段并实例化到场景；当前编辑器尚无片段库 UI，属于代码级能力。

## 9. 归一化与校验

`normalizeScreen(input)`（导入 / 读取草稿 / 预览前调用）：

- 补齐 `schemaVersion`、`theme`（默认 `tech-blue`）、`tags`、`viewport`（默认值合并）、`carousel`
- 场景：`layers` 补齐 `visible`（默认 true）、`zIndex`（缺省按顺序）、`props`、`rect.rotate`（0）、`rect.opacity`（1），并按 `zIndex` 升序排列；`dataSources`、`interactions` 缺省空数组
- 无场景时补一个「默认场景」；`defaultSceneId` 不存在时回退第一个场景

`validateScreen(screen)` 返回 `{ level, message, target? }[]`：

| 级别 | 规则 |
| --- | --- |
| error | 大屏名称为空；场景数为 0；默认场景不存在 |
| warning | 图层宽或高 ≤ 0；图层引用的 `sourceId` 不存在；联动规则 `from.layerId` 不存在；`switchScene` 的目标场景不存在 |

## 10. 代码导出映射

`generateStandaloneProject(screen)`（`/export/[id]` 调用）输出：

| 文件 | 说明 |
| --- | --- |
| `package.json` | 依赖 `@ai-lowcode/screen-core`、`@ai-lowcode/screen-kit`（`workspace:*`）、`echarts`、`three`、`react` |
| `vite.config.ts` / `tsconfig.json` / `index.html` | Vite + React + TS 工程配置，dev 端口 5180 |
| `src/main.tsx` | 读取 `screen.json` 挂载 `App` |
| `src/App.tsx` | 运行时入口：`ScreenThemeProvider` + `ScreenViewport` + `ScreenStage`，含场景切换、自动轮播（暂停 / 悬停暂停）与全屏按钮 |
| `src/screen.json` | 完整屏 schema（与低代码平台版共用） |
| `README.md` | 工程说明 |
| `src/scenes/<sceneId>.tsx` | 导出页额外生成：单场景 TSX（`generateSceneTsx`），便于开发逐层接管 |

## 11. 完整最小示例

```json
{
  "schemaVersion": "1.0.0",
  "id": "demo-001",
  "name": "演示大屏",
  "scenario": "综合监控",
  "theme": "tech-blue",
  "viewport": { "designWidth": 1920, "designHeight": 1080, "scaleMode": "fit" },
  "carousel": { "enabled": false, "interval": 10000 },
  "defaultSceneId": "s1",
  "scenes": [
    {
      "id": "s1",
      "name": "总览",
      "background": "#06142b",
      "backgroundImage": { "url": "/bg/demo.jpg", "fit": "cover", "opacity": 0.6 },
      "dataSources": [
        {
          "id": "ds-sales",
          "name": "销售数据",
          "type": "static",
          "config": {
            "data": [
              { "name": "一月", "value": 120 },
              { "name": "二月", "value": 168 }
            ]
          }
        }
      ],
      "layers": [
        {
          "id": "title",
          "name": "标题",
          "type": "text.title",
          "rect": { "x": 460, "y": 16, "width": 1000, "height": 56 },
          "zIndex": 1,
          "visible": true,
          "props": { "content": "演示大屏", "subtitle": "DEMO", "fontSize": 32 }
        },
        {
          "id": "bar",
          "name": "销售趋势",
          "type": "chart.bar",
          "rect": { "x": 40, "y": 240, "width": 880, "height": 300 },
          "zIndex": 2,
          "visible": true,
          "props": { "title": "销售趋势", "unit": "万", "showLabel": true },
          "data": { "mode": "query", "sourceId": "ds-sales" }
        }
      ],
      "interactions": []
    }
  ]
}
```

## 12. 现状与限制

- `layer.locked`、`layer.children`、`dataSource.enabled` 为预留字段，当前运行时未生效
- `layer.style` 可被渲染但编辑器未提供编辑入口
- 联动事件目前只有图表类派发 `click`，`hover` / `load` / `change` 为预留类型
- 片段（fragment）只有代码级 API，没有编辑器 UI
- 草稿支持本地 localStorage 与 `nest-server` 云端双写；云端按登录用户隔离，版本恢复会覆盖当前草稿并新增恢复快照，暂不支持版本 diff
- 数据源管理弹窗支持 static / mock / http / websocket 四类配置与测试连接，`websocket` 的 `subscribeMessage` 等高级字段仍可通过 schema JSON 配置
- 数据网关 WebSocket 频道为进程内存态，重启后清空
- 代码导出版如使用 `viaGateway` 或网关 `websocket`，需在生成工程中调用 `configureScreenGateway({ baseUrl, token })`
