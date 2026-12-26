import type { InteractionEvent, InteractionRule, LayerNode } from '../types/screen'

export interface InteractionPayload {
  sceneId: string
  layerId: string
  event: InteractionEvent
  /** 被点击/选中的数据项 */
  data?: unknown
  /** 事件携带的业务参数，如 { region: '杭州' } */
  params?: Record<string, unknown>
}

export type InteractionChannel = string

export type InteractionHandler = (payload: InteractionPayload) => void

/** 联动总线：组件事件与运行时状态解耦，编辑器/运行时都能订阅 */
export class LinkageBus {
  private handlers = new Map<InteractionChannel, Set<InteractionHandler>>()

  on(channel: InteractionChannel, handler: InteractionHandler): () => void {
    const set = this.handlers.get(channel) ?? new Set<InteractionHandler>()
    set.add(handler)
    this.handlers.set(channel, set)
    return () => {
      set.delete(handler)
    }
  }

  emit(channel: InteractionChannel, payload: InteractionPayload): void {
    const set = this.handlers.get(channel)
    if (!set) return
    set.forEach((handler) => handler(payload))
  }

  clear(): void {
    this.handlers.clear()
  }
}

export const layerEventChannel = (layerId: string, event: InteractionEvent): InteractionChannel =>
  `layer:${layerId}:${event}`

export const screenFilterChannel = (sceneId: string): InteractionChannel => `scene:${sceneId}:filter`

/** 命中当前事件的所有联动规则 */
export function resolveInteractionRules(
  rules: InteractionRule[] | undefined,
  payload: InteractionPayload
): InteractionRule[] {
  if (!rules || rules.length === 0) return []
  return rules.filter((rule) => {
    if (rule.enabled === false) return false
    return rule.from.layerId === payload.layerId && rule.from.event === payload.event
  })
}

/** 根据规则声明解析出实际要影响的目标图层 */
export function resolveTargetLayers(
  rule: InteractionRule,
  layers: LayerNode[]
): LayerNode[] {
  const targets = rule.action.targetLayerIds
  if (!targets || targets.length === 0) return layers.filter((layer) => layer.type !== 'decoration.frame')
  return layers.filter((layer) => targets.includes(layer.id))
}

/** 从事件数据中提取联动参数（如点击柱状图的分类） */
export function extractLinkageParams(
  rule: InteractionRule,
  payload: InteractionPayload
): Record<string, unknown> {
  const field = rule.from.field
  const data = payload.data
  if (field && data && typeof data === 'object') {
    const value = (data as Record<string, unknown>)[field]
    return { [field]: value }
  }
  return payload.params ?? {}
}
