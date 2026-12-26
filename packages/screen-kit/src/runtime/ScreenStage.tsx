'use client'

import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import type { LayerNode, ScreenSchema } from '@ai-lowcode/screen-core'
import { ScreenRuntimeProvider, useScreenRuntime } from './ScreenRuntimeProvider'
import { ScreenThemeProvider } from '../theme/ScreenThemeProvider'
import { getWidgetRenderer } from '../widgets'

export interface ScreenStageProps {
  screen: ScreenSchema
  /** 指定场景，不传走 schema 默认场景 */
  sceneId?: string
  themeKey?: string
  /** 编辑态：组件不派发联动事件 */
  editing?: boolean
  onSceneChange?: (sceneId: string) => void
  className?: string
  style?: CSSProperties
}

/**
 * 场景渲染器（低代码平台版运行时）：schema -> 可视大屏。
 * 代码版也可以直接复用，二者共用同一套主题、组件与数据层。
 */
export function ScreenStage(props: ScreenStageProps) {
  const { screen, sceneId, themeKey, onSceneChange } = props

  return (
    <ScreenRuntimeProvider
      screen={screen}
      sceneId={sceneId}
      themeKey={themeKey}
      onSceneChange={onSceneChange}
    >
      <ScreenThemeProvider
        theme={themeKey ?? screen.theme}
        style={{ position: 'relative', width: '100%', height: '100%' }}
      >
        <SceneSurface editing={props.editing} />
      </ScreenThemeProvider>
    </ScreenRuntimeProvider>
  )
}

function SceneSurface({ editing }: { editing?: boolean }) {
  const { scene } = useScreenRuntime()
  const layers = useMemo(() => [...scene.layers].sort((a, b) => a.zIndex - b.zIndex), [scene.layers])
  const bgImage = scene.backgroundImage
  const backgroundSize =
    bgImage?.fit === 'contain' ? 'contain' : bgImage?.fit === 'stretch' ? '100% 100%' : 'cover'

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: scene.background ?? 'transparent',
      }}
    >
      {bgImage?.url ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 0,
            backgroundImage: `url("${bgImage.url}")`,
            backgroundSize,
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: bgImage.opacity ?? 1,
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {layers.map((layer) => (
        <LayerBox key={layer.id} layer={layer} editing={editing} />
      ))}
    </div>
  )
}

function LayerBox({ layer, editing }: { layer: LayerNode; editing?: boolean }) {
  const runtime = useScreenRuntime()
  const Renderer = getWidgetRenderer(layer.type)

  if (!layer.visible) return null

  const highlighted = runtime.highlightIds.includes(layer.id)

  return (
    <div
      style={{
        position: 'absolute',
        left: layer.rect.x,
        top: layer.rect.y,
        width: layer.rect.width,
        height: layer.rect.height,
        zIndex: layer.zIndex,
        opacity: layer.rect.opacity ?? 1,
        transform: layer.rect.rotate ? `rotate(${layer.rect.rotate}deg)` : undefined,
        outline: highlighted ? `2px solid ${runtime.theme.brand.accent}` : undefined,
        outlineOffset: highlighted ? 2 : undefined,
        background: layer.style?.background,
        border: layer.style?.borderColor
          ? `${layer.style.borderWidth ?? 1}px solid ${layer.style.borderColor}`
          : undefined,
        borderRadius: layer.style?.borderRadius,
        boxShadow: layer.style?.shadow,
      }}
    >
      {Renderer ? <Renderer layer={layer} editing={editing} /> : <FallbackLayer layer={layer} />}
    </div>
  )
}

function FallbackLayer({ layer }: { layer: LayerNode }) {
  const runtime = useScreenRuntime()
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: `1px dashed ${runtime.theme.panel.border}`,
        borderRadius: 4,
        color: runtime.theme.text.muted,
        fontSize: 12,
        background: 'rgba(255, 255, 255, 0.03)',
      }}
    >
      {layer.type} 未注册
    </div>
  )
}
