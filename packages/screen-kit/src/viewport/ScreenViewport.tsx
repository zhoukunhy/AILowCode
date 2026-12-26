'use client'

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { computeScale } from '@ai-lowcode/screen-core'
import type { ScaleResult, ViewportConfig } from '@ai-lowcode/screen-core'

const ScreenScaleContext = createContext<ScaleResult>({
  scaleX: 1,
  scaleY: 1,
  width: 1920,
  height: 1080,
  offsetX: 0,
  offsetY: 0,
})

export function useScreenScale(): ScaleResult {
  return useContext(ScreenScaleContext)
}

export interface ScreenViewportProps {
  viewport: ViewportConfig
  children: ReactNode
  className?: string
  style?: CSSProperties
  onScaleChange?: (scale: ScaleResult) => void
}

/**
 * 自适应视口：把设计稿坐标系等比映射到实际容器，一套 schema 适配任意分辨率。
 */
export function ScreenViewport({ viewport, children, className, style, onScaleChange }: ScreenViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onScaleChange)
  callbackRef.current = onScaleChange

  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const update = () => {
      setSize({ width: element.clientWidth, height: element.clientHeight })
    }
    update()

    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const scale = useMemo(() => computeScale(viewport, size), [viewport, size])

  useEffect(() => {
    callbackRef.current?.(scale)
  }, [scale])

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: viewport.background ?? 'var(--screen-canvas-bg)',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: viewport.designWidth,
          height: viewport.designHeight,
          transformOrigin: 'left top',
          transform: `translate(${scale.offsetX}px, ${scale.offsetY}px) scale(${scale.scaleX}, ${scale.scaleY})`,
          background: viewport.background ?? 'var(--screen-canvas-bg)',
        }}
      >
        <ScreenScaleContext.Provider value={scale}>{children}</ScreenScaleContext.Provider>
      </div>
    </div>
  )
}
