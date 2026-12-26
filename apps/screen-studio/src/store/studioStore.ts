'use client'

import { create } from 'zustand'
import {
  cloneLayers,
  createScreen,
  createLayerFromWidget,
  findScene,
  nextZIndex,
} from '@ai-lowcode/screen-core'
import type {
  DataSourceConfig,
  InteractionRule,
  LayerDataBinding,
  LayerNode,
  Rect,
  ScaleMode,
  ScreenScene,
  ScreenSchema,
} from '@ai-lowcode/screen-core'

interface StudioState {
  screen: ScreenSchema
  activeSceneId: string
  selectedLayerId: string | null
  dirty: boolean
  dataSourceModalOpen: boolean
  openDataSourceModal: () => void
  closeDataSourceModal: () => void
  hydrate: (screen: ScreenSchema) => void
  selectScene: (sceneId: string) => void
  selectLayer: (layerId: string | null) => void
  renameScreen: (name: string) => void
  setTheme: (theme: string) => void
  setScaleMode: (mode: ScaleMode) => void
  updateSceneBackground: (
    patch: Partial<Pick<ScreenScene, 'background' | 'backgroundImage'>>
  ) => void
  addLayer: (type: string) => void
  updateLayerRect: (layerId: string, patch: Partial<Rect>) => void
  updateLayerProps: (layerId: string, patch: Record<string, unknown>) => void
  updateLayerMeta: (layerId: string, patch: Partial<Pick<LayerNode, 'name' | 'visible' | 'zIndex'>>) => void
  updateLayerData: (layerId: string, patch: Partial<LayerDataBinding>) => void
  addDataSource: (source: DataSourceConfig) => void
  updateDataSource: (sourceId: string, patch: Partial<DataSourceConfig>) => void
  removeDataSource: (sourceId: string) => void
  removeLayer: (layerId: string) => void
  duplicateLayer: (layerId: string) => void
  moveLayerZ: (layerId: string, delta: number) => void
  addInteraction: (rule: InteractionRule) => void
  removeInteraction: (ruleId: string) => void
  markSaved: () => void
}

const placeholder = createScreen({ name: '未命名大屏' })

function updateScene(
  screen: ScreenSchema,
  sceneId: string,
  updater: (scene: ScreenScene) => ScreenScene
): ScreenSchema {
  return {
    ...screen,
    scenes: screen.scenes.map((scene) => (scene.id === sceneId ? updater(scene) : scene)),
    updatedAt: new Date().toISOString(),
  }
}

function updateLayers(
  scene: ScreenScene,
  updater: (layers: LayerNode[]) => LayerNode[]
): ScreenScene {
  return { ...scene, layers: updater(scene.layers) }
}

/** 编辑器状态：所有变更以不可变方式写回 schema，保证与运行时 / 导出共用同一份数据 */
export const useStudioStore = create<StudioState>((set, get) => ({
  screen: placeholder,
  activeSceneId: placeholder.defaultSceneId,
  selectedLayerId: null,
  dirty: false,
  dataSourceModalOpen: false,

  openDataSourceModal: () => set({ dataSourceModalOpen: true }),

  closeDataSourceModal: () => set({ dataSourceModalOpen: false }),

  hydrate: (screen) =>
    set({
      screen,
      activeSceneId: screen.defaultSceneId,
      selectedLayerId: null,
      dirty: false,
    }),

  selectScene: (sceneId) => set({ activeSceneId: sceneId, selectedLayerId: null }),

  selectLayer: (layerId) => set({ selectedLayerId: layerId }),

  renameScreen: (name) =>
    set((state) => ({ screen: { ...state.screen, name }, dirty: true })),

  setTheme: (theme) => set((state) => ({ screen: { ...state.screen, theme }, dirty: true })),

  setScaleMode: (mode) =>
    set((state) => ({
      screen: {
        ...state.screen,
        viewport: { ...state.screen.viewport, scaleMode: mode },
      },
      dirty: true,
    })),

  updateSceneBackground: (patch) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) => ({ ...scene, ...patch })),
      dirty: true,
    })),

  addLayer: (type) =>
    set((state) => {
      const scene = findScene(state.screen, state.activeSceneId)
      const layer = createLayerFromWidget(type, { x: 80, y: 140 }, {
        zIndex: nextZIndex(scene.layers),
      })
      return {
        screen: updateScene(state.screen, scene.id, (current) =>
          updateLayers(current, (layers) => [...layers, layer])
        ),
        selectedLayerId: layer.id,
        dirty: true,
      }
    }),

  updateLayerRect: (layerId, patch) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) =>
        updateLayers(scene, (layers) =>
          layers.map((layer) =>
            layer.id === layerId ? { ...layer, rect: { ...layer.rect, ...patch } } : layer
          )
        )
      ),
      dirty: true,
    })),

  updateLayerProps: (layerId, patch) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) =>
        updateLayers(scene, (layers) =>
          layers.map((layer) =>
            layer.id === layerId ? { ...layer, props: { ...layer.props, ...patch } } : layer
          )
        )
      ),
      dirty: true,
    })),

  updateLayerMeta: (layerId, patch) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) =>
        updateLayers(scene, (layers) =>
          layers.map((layer) => (layer.id === layerId ? { ...layer, ...patch } : layer))
        )
      ),
      dirty: true,
    })),

  updateLayerData: (layerId, patch) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) =>
        updateLayers(scene, (layers) =>
          layers.map((layer) =>
            layer.id === layerId
              ? { ...layer, data: { mode: 'static', ...layer.data, ...patch } }
              : layer
          )
        )
      ),
      dirty: true,
    })),

  addDataSource: (source) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) => ({
        ...scene,
        dataSources: [...scene.dataSources, source],
      })),
      dirty: true,
    })),

  updateDataSource: (sourceId, patch) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) => ({
        ...scene,
        dataSources: scene.dataSources.map((source) =>
          source.id === sourceId ? { ...source, ...patch } : source
        ),
      })),
      dirty: true,
    })),

  removeDataSource: (sourceId) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) => ({
        ...scene,
        dataSources: scene.dataSources.filter((source) => source.id !== sourceId),
        layers: scene.layers.map((layer) =>
          layer.data?.sourceId === sourceId
            ? { ...layer, data: { ...layer.data, sourceId: undefined, mode: 'static' } }
            : layer
        ),
      })),
      dirty: true,
    })),

  removeLayer: (layerId) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) => ({
        ...scene,
        layers: scene.layers.filter((layer) => layer.id !== layerId),
        interactions: scene.interactions.filter(
          (rule) => rule.from.layerId !== layerId && !rule.action.targetLayerIds?.includes(layerId)
        ),
      })),
      selectedLayerId: state.selectedLayerId === layerId ? null : state.selectedLayerId,
      dirty: true,
    })),

  duplicateLayer: (layerId) =>
    set((state) => {
      const scene = findScene(state.screen, state.activeSceneId)
      const origin = scene.layers.find((layer) => layer.id === layerId)
      if (!origin) return { dirty: state.dirty }

      const [copy] = cloneLayers([origin], { x: 24, y: 24 }).map((layer) => ({
        ...layer,
        name: `${layer.name} 副本`,
        zIndex: nextZIndex(scene.layers),
      }))

      return {
        screen: updateScene(state.screen, scene.id, (current) =>
          updateLayers(current, (layers) => [...layers, copy])
        ),
        selectedLayerId: copy.id,
        dirty: true,
      }
    }),

  moveLayerZ: (layerId, delta) =>
    set((state) => {
      const scene = findScene(state.screen, state.activeSceneId)
      const sorted = [...scene.layers].sort((a, b) => a.zIndex - b.zIndex)
      const index = sorted.findIndex((layer) => layer.id === layerId)
      const targetIndex = index + delta
      if (index < 0 || targetIndex < 0 || targetIndex >= sorted.length) return { dirty: state.dirty }

      const reordered = [...sorted]
      const [moved] = reordered.splice(index, 1)
      reordered.splice(targetIndex, 0, moved)
      const withZ = reordered.map((layer, zIndex) => ({ ...layer, zIndex: zIndex + 1 }))

      return {
        screen: updateScene(state.screen, scene.id, (current) =>
          updateLayers(current, () => withZ)
        ),
        dirty: true,
      }
    }),

  addInteraction: (rule) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) => ({
        ...scene,
        interactions: [...scene.interactions, rule],
      })),
      dirty: true,
    })),

  removeInteraction: (ruleId) =>
    set((state) => ({
      screen: updateScene(state.screen, state.activeSceneId, (scene) => ({
        ...scene,
        interactions: scene.interactions.filter((rule) => rule.id !== ruleId),
      })),
      dirty: true,
    })),

  markSaved: () =>
    set({ dirty: false, screen: { ...get().screen, updatedAt: new Date().toISOString() } }),
}))

export function useActiveScene(): ScreenScene {
  return findScene(
    useStudioStore((state) => state.screen),
    useStudioStore((state) => state.activeSceneId)
  )
}
