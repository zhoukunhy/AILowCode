# 大屏可视化模块（Screen Module）

面向大屏 / 数据可视化场景的独立模块：一套 `ScreenSchema` 同时驱动**低代码平台版**（在线配置 + 实时渲染）与**自研代码版**（导出可独立运行的 Vite + React 工程），做到统一视觉规范、组件复用、数据配置化、自适应适配、联动交互与可扩展三维能力。

模块由 3 个 workspace 包组成（另对接仓库内 `apps/nest-server` 提供鉴权、草稿持久化、版本管理与数据网关）：

| 包 | 路径 | 职责 |
| --- | --- | --- |
| `@ai-lowcode/screen-core` | `packages/screen-core` | 屏 schema 类型、主题令牌、自适应缩放算法、数据源适配、联动总线、物料注册表、内置模板、代码生成器（纯 TS，无框架依赖） |
| `@ai-lowcode/screen-kit` | `packages/screen-kit` | React 渲染层：主题注入、自适应视口、运行时内核、场景渲染器，以及 ECharts 图表 / 指标 / 文本 / 列表 / 装饰 / three.js 三维组件 |
| `@ai-lowcode/screen-studio` | `apps/screen-studio` | Next.js 工作台：模板库、全屏多场景预览、可视化编辑器、代码导出页 |

## 文档

| 文档 | 内容 |
| --- | --- |
| [开发文档.md](./开发文档.md) | 整体方案：需求场景、技术选型、四层架构、开发流程、性能与部署 |
| [docs/视觉规范.md](./docs/视觉规范.md) | 主题令牌、4 套主题色板、语义色、字体字号、面板规范、动效规范、CSS 变量 |
| [docs/组件库文档.md](./docs/组件库文档.md) | 16 类组件的参数、数据约定、事件、示例与新增组件步骤 |
| [docs/模板Schema说明.md](./docs/模板Schema说明.md) | `ScreenSchema` 全字段说明：viewport / scenes / layers / 数据源 / 联动 / 轮播 / 校验 / 代码导出 |

## 快速开始

环境要求：Node.js >= 18、pnpm >= 8（仓库根目录执行）。

```bash
# 安装依赖（首次会拉取 echarts / three 等）
pnpm install

# 启动工作台（默认端口 3001）
pnpm --filter @ai-lowcode/screen-studio dev

# 启动后端服务（默认端口 3002，大屏登录 / 云端草稿 / 版本 / 数据网关）
pnpm --filter @ai-lowcode/nest-server dev

# 生产构建 / 启动
pnpm --filter @ai-lowcode/screen-studio build
pnpm --filter @ai-lowcode/screen-studio start

# 类型检查
pnpm --filter @ai-lowcode/screen-core typecheck
pnpm --filter @ai-lowcode/screen-kit typecheck
pnpm --filter @ai-lowcode/screen-studio typecheck
```

> 注意：`screen-studio` 占用 3001 端口；若本机浏览器此前访问过 canvas-editor 的 dev 服务，首次打开可能命中旧 chunk 缓存（表现为被跳到 `/login`），硬刷新一次即可。

工作台默认连接 `http://localhost:3002` 的 `nest-server`，可在右上角「登录 / 注册」弹窗中修改服务地址；也可用环境变量 `NEXT_PUBLIC_SCREEN_SERVER_URL` 指定默认地址。未登录时草稿只保存在浏览器 localStorage，登录后「保存草稿」会同步云端并生成版本快照。

## 页面入口

| 路由 | 说明 |
| --- | --- |
| `/` | 模板库：展示内置模板卡片、统计信息与能力底座说明，可进入预览 / 编辑 / 导出 |
| `/preview/[id]` | 全屏预览：按 schema 渲染大屏，底部切换场景，支持自动轮播（可暂停、悬停暂停）与浏览器全屏；内置模板的联动可直接点击体验 |
| `/studio/[id]` | 可视化编辑器：组件库、图层树、画布拖拽缩放、属性 / 数据 / 联动 / 场景面板（场景底色与背景图）、主题与缩放策略切换、本地草稿保存、数据源管理、云端保存与版本恢复 |
| `/export/[id]` | 代码导出：预览并复制 / 下载「自研代码版」工程文件，可按场景查看生成的 TSX |

## 目录结构

```
packages/screen-core/src/
├── types/            # ScreenSchema / LayerNode / ScreenScene / DataSourceConfig / ScreenTheme 等类型
├── theme/            # 4 套主题预设 + 主题转 CSS 变量
├── engine/
│   ├── viewport.ts   # 设计稿 → 容器的缩放算法（fit / cover / width / height / stretch / none）
│   ├── datasource.ts # static / mock / http / websocket 适配器、数据网关配置、字段映射、排序/过滤/限量
│   ├── linkage.ts    # 联动总线 LinkageBus、联动规则解析
│   ├── schema.ts     # 屏的创建 / 归一化 / 校验 / 克隆 / 统计 / 复制
│   └── fragment.ts   # 图层片段复用（沉淀为 fragment 再插入场景）
├── registry/widgets.ts # 16 类组件物料元数据 + propSchema
├── templates/        # 3 套内置模板（共 7 个场景）
└── codegen/index.ts  # 生成独立工程与单场景 TSX

packages/screen-kit/src/
├── theme/ScreenThemeProvider.tsx   # 主题令牌 → CSS 变量注入
├── viewport/ScreenViewport.tsx     # 自适应视口（ResizeObserver + transform 缩放）
├── runtime/
│   ├── ScreenRuntimeProvider.tsx   # 场景切换、联动参数 / 过滤状态、取数
│   ├── useScreenData.ts            # 图层取数（支持轮询与联动过滤）
│   └── ScreenStage.tsx             # schema → 图层渲染
└── widgets/                        # 各组件渲染实现 + ECharts option 构建

apps/screen-studio/src/
├── app/              # 4 个页面路由
├── components/       # SiteHeader / WidgetPalette / LayerTree / StudioCanvas / InspectorPanel
│                     # AuthMenu（登录注册）/ DataSourceManagerModal（数据源管理）/ VersionHistoryModal（版本历史）
├── store/studioStore.ts   # 编辑器状态（Zustand，含数据源 CRUD）
├── store/authStore.ts     # 登录态（token / 用户 / 服务地址，同步数据网关配置）
├── lib/api.ts             # nest-server 接口封装（鉴权、草稿、版本、数据网关）
└── lib/repository.ts      # 内置模板 + localStorage 草稿（screen-studio:screens:v1）+ 云端草稿 / 版本同步
```

## 核心概念

### 屏 Schema

`ScreenSchema` 是一个大屏工程的完整描述，序列化后即 `screen.json`：

- `viewport`：设计稿尺寸（默认 1920×1080）与缩放策略
- `theme`：主题 key
- `scenes[]`：多个场景，每个场景包含 `layers`（图层）、`dataSources`（数据源）、`interactions`（联动规则）、`background`（底色）与 `backgroundImage`（背景图 `{ url, fit: 'cover' | 'contain' | 'stretch', opacity }`，叠加在底色之上、图层之下；编辑器右侧「场景」页签可直接配置）
- `defaultSceneId`：默认场景

`LayerNode` 描述单个图层：`type`（组件类型）、`rect`（设计稿坐标与尺寸）、`props`（组件属性）、`data`（数据绑定）、`zIndex` / `visible`。

### 主题与视觉规范

主题令牌（`ScreenTheme`）是视觉规范的唯一来源：画布底色、面板底框与角标、品牌色、文字层级、图表色板、字体与数字字体。组件与图表只读令牌，不写死颜色。

内置 4 套主题：`tech-blue`（深空科技蓝）、`deep-purple`（紫夜指挥台）、`emerald-energy`（能源绿洲）、`gov-light`（政务浅色）。

### 自适应

`computeScale(viewport, container)` 把 1920×1080 设计稿坐标映射到任意容器，支持 6 种策略：`fit`（等比全览）、`cover`（等比铺满）、`width`、`height`、`stretch`、`none`，可配置 `minScale` / `maxScale`。

### 数据源与数据加工

场景级 `dataSources` 由图层通过 `data.sourceId` 引用，统一由 `DataSourceManager` 取数：

| 类型 | 说明 | 主要配置 |
| --- | --- | --- |
| `static` | 静态数据，直接写在绑定或数据源里 | `binding.staticData` 或 `source.config.data` |
| `mock` | 按 seed 生成稳定的模拟数据 | `categories` / `series` / `min` / `max` / `precision` |
| `http` | 标准 REST 拉取 | `url` / `method` / `headers` / `params` / `dataPath` / `viaGateway` |
| `websocket` | 长连接实时推送（直连或网关频道订阅） | `url` / `channel` / `viaGateway` / `interval` / `mock` / `dataPath` / `subscribeMessage` |

编辑器顶部「数据源」按钮（或右侧「数据」页签）打开数据源管理弹窗：按当前场景增删改数据源，按类型提供表单，并可「测试连接」预览前 5 条数据。

### 后端对接（nest-server）

| 能力 | 接口 | 说明 |
| --- | --- | --- |
| 鉴权 | `POST /api/auth/register`、`POST /api/auth/login` | JWT 存 localStorage，所有大屏接口带 `Authorization: Bearer <token>` |
| 草稿持久化 | `POST/GET/PUT/DELETE /api/screens` | 按登录用户隔离；首次保存创建云端草稿（v1），后续保存版本号 +1 并写快照 |
| 版本管理 | `GET /api/screens/:id/versions`、`GET .../versions/:versionId`、`POST .../versions/:versionId/restore` | 编辑器顶部「版本」查看历史并恢复；恢复会覆盖当前草稿并新增一条恢复快照 |
| HTTP 数据网关 | `POST /api/screen-gateway/proxy` | `http` 数据源开启 `viaGateway` 且已登录时，由服务端代发请求（支持 `dataPath` / 参数） |
| Mock 数据 | `POST /api/screen-gateway/mock` | 服务端生成与前端同算法的演示数据 |
| WebSocket 数据源 | `WS /ws/screen-gateway?token=<JWT>` | 客户端发送 `{ action: 'subscribe', channel, interval, mock }`，服务端按频道推送 `{ type: 'data', channel, data, ts }`；`mock: true` 时定时推模拟数据，`mock: false` 时仅接收 `POST /api/screen-gateway/channels/:channel/publish` 的推送 |

`configureScreenGateway({ baseUrl, token })`（screen-core）由 `authStore` 在登录 / 退出 / 修改服务地址时自动同步；`http` 的 `viaGateway` 在未登录时自动退回浏览器直连。

图层数据绑定还支持：

- `fieldMapping`：指定 `category` / `value` / `series` 字段，留空按 `name` / `value` / `series` 自动识别
- `transforms`：`sort`、`limit`、`filter`
- `refreshInterval`：轮询间隔（ms）；`websocket` 数据源未单独配置 `interval` 时也会复用该值作为推送订阅间隔

`normalizeSeries(rows, options)` 把任意数据源结果归一化为图表消费的 `{ categories, series, rows }`。

**异常降级**：接口失败时 `useScreenData` 保留上一帧数据不清空，组件右上角显示「数据异常 · 显示上次结果」标记；没有历史数据时显示「数据加载异常」，避免大屏黑屏。

### 自动轮播与全屏

- `ScreenSchema.carousel`：`{ enabled, interval }`，控制多场景自动轮播（默认关闭，内置模板为 12000ms）。
- `useSceneCarousel`（screen-kit）：按场景顺序定时切换，支持手动暂停 / 恢复、鼠标悬停控制区暂停，低代码预览页与导出代码版共用。
- `toggleFullscreen` / `isFullscreen` / `isFullscreenSupported`（screen-kit）：浏览器原生 Fullscreen API 封装，预览页右上角提供全屏按钮。

### 联动交互

联动是声明式的：在 `scene.interactions` 中写规则（来源图层的 `click` / `hover` / `change` 事件 → 动作），运行时由 `ScreenRuntimeProvider` 统一调度，组件通过 `emitInteraction` 派发事件。

支持的动作：`filter`（过滤目标图层数据）、`highlight`（高亮）、`switchScene`（切场景）、`setParams`（写入请求参数）、`refresh`（刷新）。内置模板里已有「点击柱状图 → 过滤饼图 / 列表」的示例规则。

### 组件清单

物料注册表 `widgetRegistry` 共 18 类（`type` 与渲染器一一对应）：

| 分类 | type | 名称 | 说明 |
| --- | --- | --- | --- |
| 图表 | `chart.bar` | 柱状图 | 支持横向、堆叠、数值标签 |
| 图表 | `chart.line` | 折线图 | 支持平滑、面积渐变、图例 |
| 图表 | `chart.pie` | 饼图 | 支持环形、南丁格尔玫瑰 |
| 图表 | `chart.gauge` | 仪表盘 | 单值达标率 / 完成度 |
| 图表 | `chart.radar` | 雷达图 | 多维能力对比 |
| 指标 | `indicator.metric` | 指标卡 | 核心数值 + 同比趋势 |
| 指标 | `progress.bar` | 进度条 | 单值进度 / 达标率，可配标签、单位、最大最小值 |
| 文本 | `text.title` | 大屏标题 | 居中标题 + 两侧装饰线 |
| 文本 | `text.label` | 文本 | 通用文本标签 |
| 文本 | `text.clock` | 时钟 | 实时时间，支持日期 / 时间 / 日期时间与秒开关 |
| 列表 | `table.scroll` | 滚动列表 | 实时明细 / 排行，自动轮播 |
| 告警 | `alert.list` | 告警列表 | 颜色分级（告警 / 预警 / 正常）、高级别闪烁标记、级别统计 |
| 媒体 | `media.image` | 图片 | cover / contain / fill，未配置地址显示占位 |
| 媒体 | `media.video` | 视频 | 自动播放 / 静音 / 循环 / 控制条 |
| 地图 | `map.geojson` | GeoJSON 地图 | ECharts geo 区域地图，支持内联 / URL GeoJSON、缩放漫游与数据点位 |
| 地图 | `map.amap` | 高德地图 | 高德 JS API 2.0，配置 Key 后按需加载，支持深色底图与数据点位 |
| 装饰 | `decoration.frame` | 装饰面板 | 底框 + 标题 + 四角装饰 |
| 三维 | `scene3d` | 三维场景 | three.js 场景：`bar3d` 三维柱林 / `grid` 网格地形 / `gltf` GLTF·GLB 模型（自动居中缩放、播放首段动画） |

图表通过 `echarts` 按需动态加载；地图复用 `echarts` 的 geo 能力；高德地图按 Key 动态注入脚本；三维通过 `three` 动态加载（GLTFLoader 按需加载），均不进入首屏包。

### 内置模板

| 模板 id | 名称 | 场景数 | 主题 | 说明 |
| --- | --- | --- | --- | --- |
| `tpl-command-center` | 城市运行指挥中心 | 3 | `tech-blue` | 总体态势 / 区域分析 / 事件处置，含柱状图点击联动 |
| `tpl-energy-monitor` | 园区能源监测中心 | 2 | `emerald-energy` | 能耗总览 / 设备运行，含三维机房与楼栋联动、分级告警列表 |
| `tpl-park-ops` | 智慧园区运营中心 | 2 | `deep-purple` | 园区概览 / 安防态势，含园区三维与安防事件 |

模板以 `ScreenTemplate` 形式导出（含封面渐变色与标签），模板库页面按 `scenario` 过滤展示。

## 两条交付路线

### 低代码平台版

在 `/studio/[id]` 中基于模板修改：增删图层、拖拽与缩放、改属性、管理并绑定数据源、配置联动、切换主题与缩放策略，保存到本地草稿（localStorage）；登录后可同步到 `nest-server` 云端并查看 / 恢复历史版本，在 `/preview/[id]` 实时查看效果。

### 自研代码版

`/export/[id]` 调用 `generateStandaloneProject(screen)` 生成可独立运行的 Vite + React 工程文件：

```
package.json        # 依赖 @ai-lowcode/screen-core / screen-kit、echarts、three、react
vite.config.ts
tsconfig.json
index.html
src/main.tsx        # 挂载 App，读取 screen.json
src/App.tsx         # 运行时入口，含多场景切换、自动轮播（暂停 / 悬停暂停）与全屏按钮
src/screen.json     # 完整屏 schema（与低代码平台版共用）
src/scenes/<sceneId>.tsx  # 单场景 TSX（由 generateSceneTsx 生成，便于开发逐层接管）
README.md
```

导出页支持按文件查看、复制与单文件下载；开发接手后在生成的工程里替换组件实现、接入真实数据源即可，视觉规范、组件与数据层仍由公共包统一维护。

## 扩展指引

**新增组件**

1. 在 `packages/screen-core/src/registry/widgets.ts` 的 `widgetRegistry` 中新增物料（`type`、`name`、`category`、`defaultProps`、`propSchema`、`defaultRect`）。
2. 在 `packages/screen-kit/src/widgets/` 实现渲染组件（接收 `WidgetProps`：`layer` 与 `editing`），并在 `widgets/index.ts` 的 `widgetRenderers` 中按 `type` 注册。
3. 编辑器组件库、属性面板、代码导出会自动生效（都读取注册表）。

**新增主题**

在 `packages/screen-core/src/theme/presets.ts` 定义 `ScreenTheme` 并加入 `themePresets` 即可。

**新增数据源类型**

实现 `DataSourceAdapter`（`type` / `label`，非流式实现 `request`，流式实现 `subscribe` 并返回取消订阅函数），通过 `DataSourceManager.register()` 注册；或在 `ScreenRuntimeProvider` 的 `adapters` 属性中传入自定义适配器。流式数据源由 `useScreenData` 自动走订阅路径，断线重连与取消由适配器负责。

## 当前实现范围与已知限制

- 编辑器为基础版：支持点击添加组件、拖拽移动、右下角拖拽缩放、图层显示/隐藏/层级/删除/复制，暂不支持框选多选、对齐吸附、撤销重做、组合图层。
- 数据源管理弹窗支持 static / mock / http / websocket 四类配置与测试连接；`http` 的 `headers` / `params` 与 `websocket` 的 `subscribeMessage` 等高级字段仍可直接编辑 schema 配置。
- 本地草稿始终可用；云端草稿 / 版本依赖 `nest-server`，未登录或后端不可达时自动保留本地保存结果并提示。版本历史仅展示版本号、备注与时间，暂不支持版本间 diff。
- `nest-server` 完整启动依赖 Redis（`RedisModule` 初始化时会尝试连接，未启动 Redis 时会等待连接失败后回退内存缓存），大屏相关接口本身不依赖 Redis。
- 数据网关 WebSocket 的频道订阅与最近一次 publish 数据保存在进程内存中，服务重启后清空；`mock: true` 的模拟推送为服务端按 tick 生成。
- 导出的自研代码版如使用 `http.viaGateway` 或 `websocket` 网关订阅，需在生成工程入口调用 `configureScreenGateway({ baseUrl, token })` 配置网关地址与 JWT；直连 `url` 的 `http` / `websocket` 无需额外配置。
- 图层片段（`createFragment` / `instantiateFragment`）已有能力，但编辑器里还没有片段库入口。
- 代码导出为逐文件复制 / 下载，尚未打包为 zip；导出工程依赖 `workspace:*`，需放回本 monorepo 内安装。
- 联动动作 `setParams` 已在运行时实现，编辑器联动面板暂只提供 `filter` / `highlight` / `refresh` / `switchScene` 四种。
- 告警组件暂只支持颜色分级与闪烁标记，未支持声音提示；自动轮播在编辑器内不生效，仅在预览页与导出代码版生效。
- 尚未补充单元测试与 E2E 测试。
