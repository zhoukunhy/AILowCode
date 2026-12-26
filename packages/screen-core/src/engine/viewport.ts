import type { ViewportConfig } from '../types/screen'

export interface ScaleResult {
  scaleX: number
  scaleY: number
  /** 渲染盒子的实际尺寸（设计稿 x 缩放） */
  width: number
  height: number
  /** 居中偏移 */
  offsetX: number
  offsetY: number
}

export interface ContainerSize {
  width: number
  height: number
}

/**
 * 自适应核心算法：设计稿坐标系 -> 容器坐标系。
 * fit 保比例全览 / cover 保比例铺满 / width、height 单边对齐 / stretch 拉伸 / none 不缩放。
 */
export function computeScale(
  viewport: ViewportConfig,
  container: ContainerSize
): ScaleResult {
  const designWidth = viewport.designWidth || 1920
  const designHeight = viewport.designHeight || 1080

  if (!container.width || !container.height || viewport.scaleMode === 'none') {
    return {
      scaleX: 1,
      scaleY: 1,
      width: designWidth,
      height: designHeight,
      offsetX: 0,
      offsetY: 0,
    }
  }

  const ratioX = container.width / designWidth
  const ratioY = container.height / designHeight

  let scaleX = ratioX
  let scaleY = ratioY

  switch (viewport.scaleMode) {
    case 'fit':
      scaleX = scaleY = Math.min(ratioX, ratioY)
      break
    case 'cover':
      scaleX = scaleY = Math.max(ratioX, ratioY)
      break
    case 'width':
      scaleX = scaleY = ratioX
      break
    case 'height':
      scaleX = scaleY = ratioY
      break
    case 'stretch':
    default:
      break
  }

  const uniform = scaleX === scaleY ? scaleX : undefined
  if (uniform !== undefined) {
    const clamped = clamp(uniform, viewport.minScale, viewport.maxScale)
    scaleX = clamped
    scaleY = clamped
  }

  const width = designWidth * scaleX
  const height = designHeight * scaleY

  return {
    scaleX,
    scaleY,
    width,
    height,
    offsetX: (container.width - width) / 2,
    offsetY: (container.height - height) / 2,
  }
}

function clamp(value: number, min?: number, max?: number): number {
  let result = value
  if (typeof min === 'number' && result < min) result = min
  if (typeof max === 'number' && result > max) result = max
  return result
}

/** 客户端坐标 -> 设计稿坐标，编辑器拖拽/缩放换算用 */
export function toDesignPoint(
  point: { x: number; y: number },
  scale: ScaleResult
): { x: number; y: number } {
  return {
    x: (point.x - scale.offsetX) / scale.scaleX,
    y: (point.y - scale.offsetY) / scale.scaleY,
  }
}

/** 设计稿长度 -> 客户端长度 */
export function toClientLength(length: number, scale: ScaleResult): number {
  return length * scale.scaleX
}

export function toDesignLength(length: number, scale: ScaleResult): number {
  return length / scale.scaleX
}
