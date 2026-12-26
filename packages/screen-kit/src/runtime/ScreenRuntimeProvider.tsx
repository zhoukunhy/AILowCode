'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  DataSourceManager,
  LinkageBus,
  extractLinkageParams,
  findScene,
  getTheme,
  layerEventChannel,
  resolveInteractionRules,
  resolveTargetLayers,
} from '@ai-lowcode/screen-core'
import type {
  DataSourceAdapter,
  InteractionEvent,
  LayerNode,
  ScreenScene,
  ScreenSchema,
  ScreenTheme,
} from '@ai-lowcode/screen-core'

export interface LayerFilter {
  field: string
  value: unknown
}

export interface ScreenRuntimeValue {
  screen: ScreenSchema
  scene: ScreenScene
  theme: ScreenTheme
  dataManager: DataSourceManager
  bus: LinkageBus
  /** 图层级请求参数（联动写入） */
  params: Record<string, Record<string, unknown>>
  /** 图层级过滤条件（联动写入） */
  filters: Record<string, LayerFilter>
  highlightIds: string[]
  /** 变化即触发图层重新取数 */
  refreshToken: number
  switchScene: (sceneId: string) => void
  emitInteraction: (layer: LayerNode, event: InteractionEvent, data?: unknown) => void
  clearFilter: (layerId?: string) => void
}

const ScreenRuntimeContext = createContext<ScreenRuntimeValue | null>(null)

export function useScreenRuntime(): ScreenRuntimeValue {
  const context = useContext(ScreenRuntimeContext)
  if (!context) {
    throw new Error('useScreenRuntime 必须在 ScreenRuntimeProvider 内使用')
  }
  return context
}

export interface ScreenRuntimeProviderProps {
  screen: ScreenSchema
  sceneId?: string
  /** 覆盖 schema 中的主题 */
  themeKey?: string
  onSceneChange?: (sceneId: string) => void
  adapters?: DataSourceAdapter[]
  children: ReactNode
}

/** 运行时内核：场景切换 + 数据源 + 联动状态集中管理，供两个版本共用 */
export function ScreenRuntimeProvider({
  screen,
  sceneId,
  themeKey,
  onSceneChange,
  adapters,
  children,
}: ScreenRuntimeProviderProps) {
  const [activeSceneId, setActiveSceneId] = useState(sceneId ?? screen.defaultSceneId)
  const [params, setParams] = useState<Record<string, Record<string, unknown>>>({})
  const [filters, setFilters] = useState<Record<string, LayerFilter>>({})
  const [highlightIds, setHighlightIds] = useState<string[]>([])
  const [refreshToken, setRefreshToken] = useState(0)

  // 只在 sceneId 这个「外部输入」真正变化时同步，避免覆盖联动内部触发的场景切换
  const lastScenePropRef = useRef(sceneId)
  useEffect(() => {
    if (sceneId && sceneId !== lastScenePropRef.current) {
      lastScenePropRef.current = sceneId
      setActiveSceneId(sceneId)
    }
  }, [sceneId])

  const dataManager = useMemo(() => new DataSourceManager(adapters), [adapters])
  const bus = useMemo(() => new LinkageBus(), [])
  const scene = useMemo(() => findScene(screen, activeSceneId), [screen, activeSceneId])
  const theme = useMemo(() => getTheme(themeKey ?? screen.theme), [themeKey, screen.theme])

  const switchScene = useCallback(
    (nextSceneId: string) => {
      setActiveSceneId(nextSceneId)
      setFilters({})
      onSceneChange?.(nextSceneId)
    },
    [onSceneChange]
  )

  const emitInteraction = useCallback(
    (layer: LayerNode, event: InteractionEvent, data?: unknown) => {
      const payload = { sceneId: scene.id, layerId: layer.id, event, data }
      bus.emit(layerEventChannel(layer.id, event), payload)

      const rules = resolveInteractionRules(scene.interactions, payload)
      rules.forEach((rule) => {
        const targets = resolveTargetLayers(rule, scene.layers).map((item) => item.id)

        switch (rule.action.type) {
          case 'filter': {
            const extracted = extractLinkageParams(rule, payload)
            const entry = Object.entries(extracted)[0]
            if (!entry) break
            const [field, value] = entry
            setFilters((prev) => {
              const next = { ...prev }
              targets.forEach((id) => {
                next[id] = { field, value }
              })
              return next
            })
            setParams((prev) => {
              const next = { ...prev }
              targets.forEach((id) => {
                next[id] = { ...prev[id], [field]: value }
              })
              return next
            })
            break
          }
          case 'setParams': {
            const extra = { ...rule.action.params, ...extractLinkageParams(rule, payload) }
            setParams((prev) => {
              const next = { ...prev }
              targets.forEach((id) => {
                next[id] = { ...prev[id], ...extra }
              })
              return next
            })
            break
          }
          case 'highlight': {
            setHighlightIds(targets)
            break
          }
          case 'refresh': {
            setRefreshToken((token) => token + 1)
            break
          }
          case 'switchScene': {
            if (rule.action.sceneId) {
              switchScene(rule.action.sceneId)
            }
            break
          }
          default:
            break
        }
      })
    },
    [bus, scene, switchScene]
  )

  const clearFilter = useCallback((layerId?: string) => {
    setFilters((prev) => {
      if (!layerId) return {}
      const next = { ...prev }
      delete next[layerId]
      return next
    })
  }, [])

  const value = useMemo<ScreenRuntimeValue>(
    () => ({
      screen,
      scene,
      theme,
      dataManager,
      bus,
      params,
      filters,
      highlightIds,
      refreshToken,
      switchScene,
      emitInteraction,
      clearFilter,
    }),
    [
      screen,
      scene,
      theme,
      dataManager,
      bus,
      params,
      filters,
      highlightIds,
      refreshToken,
      switchScene,
      emitInteraction,
      clearFilter,
    ]
  )

  return <ScreenRuntimeContext.Provider value={value}>{children}</ScreenRuntimeContext.Provider>
}
