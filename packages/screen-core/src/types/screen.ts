/**
 * 大屏数据结构：一套 schema 同时驱动「低代码平台版」渲染与「自研代码版」导出。
 */

/** 图层区域（设计稿坐标系，单位 px） */
export interface Rect {
  x: number
  y: number
  width: number
  height: number
  /** 旋转角度，顺时针 */
  rotate?: number
  /** 0 ~ 1 */
  opacity?: number
}

/** 图层级样式，仅承载布局类的通用样式，组件内部视觉由主题 + props 决定 */
export interface LayerStyle {
  background?: string
  borderColor?: string
  borderWidth?: number
  borderRadius?: number
  padding?: number
  shadow?: string
}

/** 数据绑定：图层如何取数 */
export interface LayerDataBinding {
  /** 关联场景数据源 id，为空时使用 staticData */
  sourceId?: string
  mode: 'static' | 'query' | 'stream'
  staticData?: unknown
  /** 请求参数（可被联动写入） */
  params?: Record<string, unknown>
  /** 字段映射，把原始数据映射为组件消费的 categories / series */
  fieldMapping?: FieldMapping
  transforms?: DataTransform[]
  /** 轮询间隔，单位 ms；0 表示不轮询 */
  refreshInterval?: number
}

export interface FieldMapping {
  category?: string
  value?: string
  series?: string
  name?: string
  extra?: Record<string, string>
}

export interface DataTransform {
  type: 'sort' | 'limit' | 'filter'
  field?: string
  order?: 'asc' | 'desc'
  value?: unknown
  /** filter 时使用的比较方式 */
  operator?: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains'
}

/** 图层 = 大屏上一个可视单元 */
export interface LayerNode {
  id: string
  name: string
  /** 组件类型，对应组件注册表 key，如 chart.bar */
  type: string
  rect: Rect
  zIndex: number
  visible: boolean
  locked?: boolean
  props: Record<string, unknown>
  style?: LayerStyle
  data?: LayerDataBinding
  /** 组合图层子节点（容器类组件） */
  children?: LayerNode[]
}

/** 自适应缩放策略 */
export type ScaleMode = 'fit' | 'cover' | 'width' | 'height' | 'stretch' | 'none'

export interface ViewportConfig {
  /** 设计稿宽，默认 1920 */
  designWidth: number
  /** 设计稿高，默认 1080 */
  designHeight: number
  scaleMode: ScaleMode
  minScale?: number
  maxScale?: number
  background?: string
}

/** 数据源配置（场景级共享，图层按 sourceId 引用） */
export type DataSourceType = 'static' | 'http' | 'mock' | 'websocket'

export interface DataSourceConfig {
  id: string
  name: string
  type: DataSourceType
  enabled?: boolean
  config: Record<string, unknown>
}

/** 联动事件类型 */
export type InteractionEvent = 'click' | 'hover' | 'load' | 'change'

/** 联动动作类型 */
export type InteractionActionType =
  | 'filter'
  | 'highlight'
  | 'switchScene'
  | 'setParams'
  | 'refresh'

/** 一条联动规则：来源图层事件 -> 目标动作 */
export interface InteractionRule {
  id: string
  name?: string
  enabled?: boolean
  from: {
    layerId: string
    event: InteractionEvent
    /** 事件携带的字段名 */
    field?: string
  }
  action: {
    type: InteractionActionType
    /** 目标图层，为空表示当前场景全部图层 */
    targetLayerIds?: string[]
    /** switchScene 时的目标场景 */
    sceneId?: string
    params?: Record<string, unknown>
  }
}

/** 场景背景图配置 */
export interface SceneBackgroundImage {
  /** 图片地址：外部 URL 或 public 下相对路径 */
  url: string
  /** 填充方式，默认 cover */
  fit?: 'cover' | 'contain' | 'stretch'
  /** 图片透明度 0 ~ 1，默认 1 */
  opacity?: number
}

/** 场景：一个屏内的多套视图，可切换 */
export interface ScreenScene {
  id: string
  name: string
  description?: string
  background?: string
  /** 背景图，叠加在底色之上、图层之下 */
  backgroundImage?: SceneBackgroundImage
  layers: LayerNode[]
  dataSources: DataSourceConfig[]
  interactions: InteractionRule[]
}

/** 可复用的图层片段（组合复用） */
export interface ScreenFragment {
  id: string
  name: string
  width: number
  height: number
  layers: LayerNode[]
  createdAt: string
}

/** 多场景自动轮播配置 */
export interface ScreenCarouselConfig {
  enabled?: boolean
  /** 切换间隔（ms），默认 10000 */
  interval?: number
}

/** 一个大屏工程 */
export interface ScreenSchema {
  schemaVersion: string
  id: string
  name: string
  description?: string
  /** 业务场景分类：指挥中心 / 能源 / 园区 ... */
  scenario: string
  tags?: string[]
  /** 主题 key，指向 screen-core 主题预设 */
  theme: string
  viewport: ViewportConfig
  scenes: ScreenScene[]
  defaultSceneId: string
  /** 自动轮播配置（预览 / 代码版使用） */
  carousel?: ScreenCarouselConfig
  author?: string
  version?: string
  updatedAt?: string
}

/** 模板：带展示元信息的屏 schema */
export interface ScreenTemplate {
  id: string
  name: string
  scenario: string
  description: string
  tags: string[]
  /** 卡片封面渐变色 */
  cover: [string, string]
  schema: ScreenSchema
}
