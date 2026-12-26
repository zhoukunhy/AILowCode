/** 组件（图层）定义：低代码面板用它生成物料，代码版用它生成 TSX */

export type WidgetCategory =
  | 'chart'
  | 'indicator'
  | 'text'
  | 'table'
  | 'alert'
  | 'media'
  | 'map'
  | 'decoration'
  | 'scene3d'

/** 属性面板字段描述 */
export interface PropField {
  key: string
  label: string
  type: 'string' | 'number' | 'boolean' | 'color' | 'select' | 'json'
  group?: string
  default?: unknown
  options?: Array<{ label: string; value: string | number }>
  description?: string
}

/** 组件注册表条目（纯元数据，不含渲染实现；渲染实现由 screen-kit 绑定） */
export interface WidgetDefinition {
  type: string
  name: string
  category: WidgetCategory
  description?: string
  /** 物料面板展示用的字符图标 */
  icon: string
  defaultRect: { width: number; height: number }
  defaultProps: Record<string, unknown>
  propSchema?: PropField[]
  /** 是否消费数据源 */
  dataDriven?: boolean
}
