import type { LayerNode } from '@ai-lowcode/screen-core'

export interface WidgetProps {
  layer: LayerNode
  /** 编辑态下不触发联动事件 */
  editing?: boolean
}
