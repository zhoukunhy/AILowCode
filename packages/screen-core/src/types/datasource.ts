import type { DataSourceConfig, FieldMapping, LayerDataBinding } from './screen'

/** 数据行，统一为「记录数组」，图表侧再归一化 */
export type DataRow = Record<string, unknown>

export interface DataResult<T = DataRow[]> {
  data: T
  total?: number
  updatedAt: number
}

export interface DataRequestContext {
  screenId: string
  sceneId: string
  layerId?: string
  params?: Record<string, unknown>
  signal?: AbortSignal
}

/** 流式数据源连接状态 */
export type DataStreamStatus = 'connecting' | 'connected' | 'reconnecting' | 'closed'

export interface DataStreamHandlers {
  onData: (result: DataResult) => void
  onError?: (error: Error) => void
  onStatus?: (status: DataStreamStatus) => void
}

/** 数据源适配器：http / mock / static / websocket 均实现该接口，业务侧可注册自定义适配器 */
export interface DataSourceAdapter {
  type: string
  label: string
  /** 一次性拉取：非流式数据源实现 */
  request?(
    source: DataSourceConfig,
    binding: LayerDataBinding,
    ctx: DataRequestContext
  ): Promise<DataResult>
  /** 流式订阅：长连接数据源实现，返回取消订阅函数 */
  subscribe?(
    source: DataSourceConfig,
    binding: LayerDataBinding,
    ctx: DataRequestContext,
    handlers: DataStreamHandlers
  ): () => void
}

/** 图表归一化结果 */
export interface SeriesData {
  categories: string[]
  series: Array<{ name: string; data: number[] }>
  /** 原始记录，供表格 / 3D 等组件使用 */
  rows: DataRow[]
}

export interface NormalizeOptions {
  fieldMapping?: FieldMapping
  /** 单系列时使用的名称 */
  seriesName?: string
}
