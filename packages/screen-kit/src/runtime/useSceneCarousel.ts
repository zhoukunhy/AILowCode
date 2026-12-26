'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseSceneCarouselOptions {
  /** 按顺序轮播的场景 id 列表 */
  sceneIds: string[]
  activeSceneId: string
  onChange: (sceneId: string) => void
  /** 是否启用自动轮播 */
  enabled?: boolean
  /** 切换间隔（ms），默认 10000 */
  interval?: number
}

export interface UseSceneCarouselResult {
  /** 当前是否暂停（手动暂停或鼠标悬停） */
  paused: boolean
  /** 是否由用户手动暂停（用于按钮文案，不受悬停影响） */
  manualPaused: boolean
  /** 手动暂停 / 恢复轮播 */
  togglePause: () => void
  /** 绑定到轮播控制区：鼠标悬停暂停，移出恢复 */
  hoverProps: {
    onMouseEnter: () => void
    onMouseLeave: () => void
  }
}

/**
 * 场景自动轮播：定时切换到下一个场景，支持手动暂停与鼠标悬停暂停。
 * 低代码平台版与代码版共用同一套轮播行为。
 */
export function useSceneCarousel({
  sceneIds,
  activeSceneId,
  onChange,
  enabled = true,
  interval = 10000,
}: UseSceneCarouselOptions): UseSceneCarouselResult {
  const [manualPaused, setManualPaused] = useState(false)
  const [hovered, setHovered] = useState(false)

  const latest = useRef({ sceneIds, activeSceneId, onChange })
  latest.current = { sceneIds, activeSceneId, onChange }

  useEffect(() => {
    if (!enabled || manualPaused || hovered) return
    if (sceneIds.length <= 1) return

    const timer = setInterval(() => {
      const current = latest.current
      const index = current.sceneIds.indexOf(current.activeSceneId)
      const next = current.sceneIds[(index + 1) % current.sceneIds.length]
      if (next && next !== current.activeSceneId) current.onChange(next)
    }, Math.max(2000, interval))

    return () => clearInterval(timer)
  }, [enabled, manualPaused, hovered, interval, sceneIds, activeSceneId])

  const togglePause = useCallback(() => setManualPaused((value) => !value), [])

  return {
    paused: manualPaused || hovered,
    manualPaused,
    togglePause,
    hoverProps: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
    },
  }
}
