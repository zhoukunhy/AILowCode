import type { DataSourceConfig, LayerNode, ScreenScene } from '../types/screen'
import { getWidgetDefinition } from '../registry/widgets'

/** 模板编写辅助：把物料默认 props 与覆盖项合并，保证与编辑器一致 */
export function layer(
  id: string,
  type: string,
  name: string,
  rect: [number, number, number, number],
  props: Record<string, unknown> = {},
  extra: Partial<LayerNode> = {}
): LayerNode {
  const definition = getWidgetDefinition(type)
  if (!definition) {
    throw new Error(`未注册的组件类型：${type}`)
  }
  return {
    id,
    name,
    type,
    rect: { x: rect[0], y: rect[1], width: rect[2], height: rect[3] },
    zIndex: extra.zIndex ?? 1,
    visible: true,
    props: { ...definition.defaultProps, ...props },
    ...extra,
  }
}

export function source(
  id: string,
  name: string,
  type: DataSourceConfig['type'],
  config: Record<string, unknown>
): DataSourceConfig {
  return { id, name, type, enabled: true, config }
}

export function scene(options: {
  id: string
  name: string
  description: string
  layers: LayerNode[]
  dataSources: DataSourceConfig[]
  interactions?: ScreenScene['interactions']
}): ScreenScene {
  return {
    id: options.id,
    name: options.name,
    description: options.description,
    layers: options.layers.map((item, index) => ({ ...item, zIndex: item.zIndex || index + 1 })),
    dataSources: options.dataSources,
    interactions: options.interactions ?? [],
  }
}

/** 统一顶部标题层 */
export function titleLayer(id: string, content: string, subtitle = ''): LayerNode {
  return layer(id, 'text.title', '大屏标题', [0, 18, 1920, 70], { content, subtitle })
}
