'use client'

/** 全屏控制：浏览器原生 Fullscreen API 的轻量封装 */
export function isFullscreenSupported(): boolean {
  return typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)
}

export function isFullscreen(): boolean {
  return typeof document !== 'undefined' && Boolean(document.fullscreenElement)
}

export async function enterFullscreen(element?: HTMLElement): Promise<void> {
  const target = element ?? document.documentElement
  await target.requestFullscreen?.()
}

export async function exitFullscreen(): Promise<void> {
  if (!isFullscreen()) return
  await document.exitFullscreen?.()
}

export async function toggleFullscreen(element?: HTMLElement): Promise<void> {
  if (isFullscreen()) {
    await exitFullscreen()
  } else {
    await enterFullscreen(element)
  }
}
