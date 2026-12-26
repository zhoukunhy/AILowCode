import type {
  DataSourceConfig,
  InteractionRule,
  LayerNode,
  ScreenScene,
  ScreenSchema,
  ViewportConfig,
} from '../types/screen'
import { createLayerFromWidget } from '../registry/widgets'

export const SCREEN_SCHEMA_VERSION = '1.0.0'

export const DEFAULT_VIEWPORT: ViewportConfig = {
  designWidth: 1920,
  designHeight: 1080,
  scaleMode: 'fit',
  minScale: 0.2,
  maxScale: 2,
}

export const DEFAULT_CAROUSEL = {
  enabled: false,
  interval: 10000,
}

let idSeed = 0

export function createId(prefix: string): string {
  idSeed += 1
  return `${prefix}-${Date.now().toString(36)}-${idSeed}`
}

export interface CreateScreenOptions {
  name?: string
  description?: string
  scenario?: string
  theme?: string
  tags?: string[]
  viewport?: Partial<ViewportConfig>
}

/** 新建空屏：一个默认场景 + 默认视口 */
export function createScreen(options: CreateScreenOptions = {}): ScreenSchema {
  const scene = createScene({ name: '默认场景' })
  return {
    schemaVersion: SCREEN_SCHEMA_VERSION,
    id: createId('screen'),
    name: options.name ?? '未命名大屏',
    description: options.description ?? '',
    scenario: options.scenario ?? '综合',
    tags: options.tags ?? [],
    theme: options.theme ?? 'tech-blue',
    viewport: { ...DEFAULT_VIEWPORT, ...options.viewport },
    scenes: [scene],
    defaultSceneId: scene.id,
    carousel: { ...DEFAULT_CAROUSEL },
    version: '1.0.0',
    updatedAt: new Date().toISOString(),
  }
}

export function createScene(options: Partial<ScreenScene> = {}): ScreenScene {
  return {
    id: options.id ?? createId('scene'),
    name: options.name ?? '新场景',
    description: options.description ?? '',
    background: options.background,
    backgroundImage: options.backgroundImage,
    layers: options.layers ?? [],
    dataSources: options.dataSources ?? [],
    interactions: options.interactions ?? [],
  }
}

/** 补齐字段，保证外部导入的 schema 也能被渲染 */
export function normalizeScreen(input: ScreenSchema): ScreenSchema {
  const scenes =
    input.scenes && input.scenes.length > 0
      ? input.scenes.map((scene) => ({
          ...scene,
          layers: [...(scene.layers ?? [])]
            .map((layer, index) => ({
              ...layer,
              visible: layer.visible !== false,
              zIndex: layer.zIndex ?? index + 1,
              props: layer.props ?? {},
              rect: {
                ...layer.rect,
                rotate: layer.rect.rotate ?? 0,
                opacity: layer.rect.opacity ?? 1,
              },
            }))
            .sort((a, b) => a.zIndex - b.zIndex),
          dataSources: scene.dataSources ?? [],
          interactions: scene.interactions ?? [],
        }))
      : [createScene({ name: '默认场景' })]

  const defaultSceneId = scenes.some((scene) => scene.id === input.defaultSceneId)
    ? input.defaultSceneId
    : scenes[0].id

  return {
    ...input,
    schemaVersion: input.schemaVersion ?? SCREEN_SCHEMA_VERSION,
    theme: input.theme ?? 'tech-blue',
    tags: input.tags ?? [],
    viewport: { ...DEFAULT_VIEWPORT, ...input.viewport },
    scenes,
    defaultSceneId,
    carousel: { ...DEFAULT_CAROUSEL, ...input.carousel },
  }
}

export interface ValidationIssue {
  level: 'error' | 'warning'
  message: string
  target?: string
}

/** 交付前校验：模板复用与代码导出前的守门 */
export function validateScreen(screen: ScreenSchema): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (!screen.name) issues.push({ level: 'error', message: '大屏名称不能为空' })
  if (screen.scenes.length === 0) issues.push({ level: 'error', message: '至少需要一个场景' })

  const sceneIds = new Set(screen.scenes.map((scene) => scene.id))
  if (!sceneIds.has(screen.defaultSceneId)) {
    issues.push({ level: 'error', message: '默认场景不存在' })
  }

  screen.scenes.forEach((scene) => {
    const layerIds = new Set(scene.layers.map((layer) => layer.id))
    scene.layers.forEach((layer) => {
      if (layer.rect.width <= 0 || layer.rect.height <= 0) {
        issues.push({
          level: 'warning',
          message: `图层「${layer.name}」尺寸不合法`,
          target: layer.id,
        })
      }
      if (layer.data?.sourceId && !scene.dataSources.some((s) => s.id === layer.data?.sourceId)) {
        issues.push({
          level: 'warning',
          message: `图层「${layer.name}」引用的数据源不存在`,
          target: layer.id,
        })
      }
    })

    scene.interactions.forEach((rule) => {
      if (!layerIds.has(rule.from.layerId)) {
        issues.push({
          level: 'warning',
          message: `联动规则「${rule.name ?? rule.id}」的来源图层不存在`,
          target: rule.id,
        })
      }
      if (rule.action.type === 'switchScene' && rule.action.sceneId && !sceneIds.has(rule.action.sceneId)) {
        issues.push({
          level: 'warning',
          message: `联动规则「${rule.name ?? rule.id}」的目标场景不存在`,
          target: rule.id,
        })
      }
    })
  })

  return issues
}

export function findScene(screen: ScreenSchema, sceneId?: string): ScreenScene {
  return (
    screen.scenes.find((scene) => scene.id === sceneId) ??
    screen.scenes.find((scene) => scene.id === screen.defaultSceneId) ??
    screen.scenes[0]
  )
}

export function findLayer(scene: ScreenScene, layerId: string): LayerNode | undefined {
  return scene.layers.find((layer) => layer.id === layerId)
}

export function nextZIndex(layers: LayerNode[]): number {
  return layers.reduce((max, layer) => Math.max(max, layer.zIndex), 0) + 1
}

/** 深拷贝（schema 全部为可序列化数据） */
function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** 深拷贝并重写 id，用于图层复制、片段插入、模板复用 */
export function cloneLayers(layers: LayerNode[], offset = { x: 0, y: 0 }): LayerNode[] {
  return layers.map((layer) => {
    const copy = deepClone(layer)
    return {
      ...copy,
      id: createId('layer'),
      rect: {
        ...copy.rect,
        x: copy.rect.x + offset.x,
        y: copy.rect.y + offset.y,
      },
      children: copy.children ? cloneLayers(copy.children) : undefined,
    }
  })
}

/** 新增图层：自动分配 zIndex 并插入 */
export function addLayer(scene: ScreenScene, type: string, position?: { x: number; y: number }): LayerNode {
  const layer = createLayerFromWidget(type, position ?? { x: 60, y: 120 }, {
    zIndex: nextZIndex(scene.layers),
  })
  scene.layers.push(layer)
  return layer
}

export function removeLayer(scene: ScreenScene, layerId: string): void {
  scene.layers = scene.layers.filter((layer) => layer.id !== layerId)
  scene.interactions = scene.interactions.filter(
    (rule) => rule.from.layerId !== layerId && !rule.action.targetLayerIds?.includes(layerId)
  )
}

export interface ScreenStats {
  sceneCount: number
  layerCount: number
  dataSourceCount: number
  interactionCount: number
  widgetTypes: string[]
}

export function getScreenStats(screen: ScreenSchema): ScreenStats {
  const widgetTypes = new Set<string>()
  let layerCount = 0
  let dataSourceCount = 0
  let interactionCount = 0

  screen.scenes.forEach((scene) => {
    layerCount += scene.layers.length
    dataSourceCount += scene.dataSources.length
    interactionCount += scene.interactions.length
    scene.layers.forEach((layer) => widgetTypes.add(layer.type))
  })

  return {
    sceneCount: screen.scenes.length,
    layerCount,
    dataSourceCount,
    interactionCount,
    widgetTypes: Array.from(widgetTypes),
  }
}

/** 复制大屏（含 id 重写），用于"基于模板创建" */
export function duplicateScreen(screen: ScreenSchema, name: string): ScreenSchema {
  // 先整体深拷贝，复制品与原始 screen 不共享任何可变引用
  const source = deepClone(screen)
  const scenes = source.scenes.map((scene) => {
    const layerIdMap = new Map<string, string>()
    const dataSourceIdMap = new Map<string, string>()

    const dataSources: DataSourceConfig[] = scene.dataSources.map((dataSource) => {
      const nextId = createId('ds')
      dataSourceIdMap.set(dataSource.id, nextId)
      return { ...dataSource, id: nextId }
    })

    const layers = scene.layers.map((layer) => {
      const nextId = createId('layer')
      layerIdMap.set(layer.id, nextId)
      const sourceId = layer.data?.sourceId
      return {
        ...layer,
        id: nextId,
        data:
          layer.data && sourceId
            ? { ...layer.data, sourceId: dataSourceIdMap.get(sourceId) ?? sourceId }
            : layer.data,
      }
    })

    const interactions: InteractionRule[] = scene.interactions.map((rule) => ({
      ...rule,
      id: createId('rule'),
      from: { ...rule.from, layerId: layerIdMap.get(rule.from.layerId) ?? rule.from.layerId },
      action: {
        ...rule.action,
        targetLayerIds: rule.action.targetLayerIds?.map((id) => layerIdMap.get(id) ?? id),
      },
    }))

    return { ...scene, id: createId('scene'), layers, interactions, dataSources }
  })

  const defaultSceneIndex = Math.max(
    0,
    source.scenes.findIndex((scene) => scene.id === source.defaultSceneId)
  )

  return {
    ...source,
    id: createId('screen'),
    name,
    scenes,
    defaultSceneId: scenes[defaultSceneIndex]?.id ?? scenes[0].id,
    updatedAt: new Date().toISOString(),
  }
}
