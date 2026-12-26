import type { LayerNode, ScreenFragment } from '../types/screen'
import { cloneLayers, createId } from './schema'

/** 把一组图层沉淀为可复用片段，实现跨场景 / 跨项目复用 */
export function createFragment(layers: LayerNode[], name: string): ScreenFragment {
  const minX = Math.min(...layers.map((layer) => layer.rect.x))
  const minY = Math.min(...layers.map((layer) => layer.rect.y))
  const maxX = Math.max(...layers.map((layer) => layer.rect.x + layer.rect.width))
  const maxY = Math.max(...layers.map((layer) => layer.rect.y + layer.rect.height))

  const normalized = layers.map((layer) => ({
    ...layer,
    rect: { ...layer.rect, x: layer.rect.x - minX, y: layer.rect.y - minY },
  }))

  return {
    id: createId('fragment'),
    name,
    width: maxX - minX,
    height: maxY - minY,
    layers: normalized,
    createdAt: new Date().toISOString(),
  }
}

/** 把片段插入场景，自动重写 id 与 zIndex，避免与已有图层冲突 */
export function instantiateFragment(
  fragment: ScreenFragment,
  position: { x: number; y: number },
  baseZIndex: number
): LayerNode[] {
  return cloneLayers(fragment.layers, position).map((layer, index) => ({
    ...layer,
    zIndex: baseZIndex + index,
  }))
}
