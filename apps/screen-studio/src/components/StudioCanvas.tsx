'use client'

import { useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { findScene } from '@ai-lowcode/screen-core'
import type { LayerNode, Rect } from '@ai-lowcode/screen-core'
import { ScreenStage, ScreenThemeProvider, ScreenViewport, useScreenScale } from '@ai-lowcode/screen-kit'
import { useStudioStore } from '@/store/studioStore'

/** 设计画布：预览渲染 + 选中 / 拖拽 / 缩放交互层 */
export function StudioCanvas() {
  const screen = useStudioStore((state) => state.screen)
  const activeSceneId = useStudioStore((state) => state.activeSceneId)
  const selectedLayerId = useStudioStore((state) => state.selectedLayerId)
  const selectLayer = useStudioStore((state) => state.selectLayer)
  const scene = findScene(screen, activeSceneId)

  return (
    <div className="relative flex-1 overflow-hidden bg-gray-100 p-6">
      <ScreenThemeProvider theme={screen.theme} style={{ width: '100%', height: '100%' }}>
        <ScreenViewport
          viewport={screen.viewport}
          style={{
            borderRadius: 8,
            boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.08), 0 12px 32px rgba(15, 23, 42, 0.12)',
          }}
        >
          <ScreenStage screen={screen} sceneId={activeSceneId} editing />
          <div
            style={{ position: 'absolute', inset: 0, zIndex: 999, userSelect: 'none' }}
            onPointerDown={() => selectLayer(null)}
          >
            {scene.layers.map((layer) => (
              <LayerHandle key={layer.id} layer={layer} active={layer.id === selectedLayerId} />
            ))}
          </div>
        </ScreenViewport>
      </ScreenThemeProvider>
    </div>
  )
}

function LayerHandle({ layer, active }: { layer: LayerNode; active: boolean }) {
  const scale = useScreenScale()
  const selectLayer = useStudioStore((state) => state.selectLayer)
  const updateLayerRect = useStudioStore((state) => state.updateLayerRect)
  const dragRef = useRef<{
    mode: 'move' | 'resize'
    startX: number
    startY: number
    rect: Rect
  } | null>(null)

  const start = (mode: 'move' | 'resize') => (event: ReactPointerEvent<HTMLDivElement>) => {
    event.stopPropagation()
    selectLayer(layer.id)
    dragRef.current = { mode, startX: event.clientX, startY: event.clientY, rect: layer.rect }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = (event.clientX - drag.startX) / scale.scaleX
    const dy = (event.clientY - drag.startY) / scale.scaleY

    if (drag.mode === 'move') {
      updateLayerRect(layer.id, {
        x: Math.round(drag.rect.x + dx),
        y: Math.round(drag.rect.y + dy),
      })
      return
    }

    updateLayerRect(layer.id, {
      width: Math.max(60, Math.round(drag.rect.width + dx)),
      height: Math.max(40, Math.round(drag.rect.height + dy)),
    })
  }

  const end = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return (
    <div
      onPointerDown={start('move')}
      onPointerMove={move}
      onPointerUp={end}
      style={{
        position: 'absolute',
        left: layer.rect.x,
        top: layer.rect.y,
        width: layer.rect.width,
        height: layer.rect.height,
        cursor: 'move',
        outline: active ? '1px solid #3ddcff' : '1px dashed rgba(148, 163, 184, 0.18)',
        background: active ? 'rgba(61, 220, 255, 0.05)' : 'transparent',
        opacity: layer.visible ? 1 : 0.35,
      }}
    >
      {active ? (
        <>
          <span
            style={{
              position: 'absolute',
              left: 0,
              top: -20,
              padding: '1px 6px',
              borderRadius: 3,
              background: '#3ddcff',
              color: '#041020',
              fontSize: 11,
              whiteSpace: 'nowrap',
            }}
          >
            {layer.name}
          </span>
          <div
            onPointerDown={start('resize')}
            onPointerMove={move}
            onPointerUp={end}
            style={{
              position: 'absolute',
              right: -5,
              bottom: -5,
              width: 12,
              height: 12,
              borderRadius: 2,
              background: '#3ddcff',
              cursor: 'nwse-resize',
            }}
          />
        </>
      ) : null}
    </div>
  )
}
