'use client'

import type { CSSProperties } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import type { WidgetProps } from './types'

function MediaPlaceholder({ text, radius = 6 }: { text: string; radius?: number }) {
  const theme = useScreenTheme()
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: `1px dashed ${theme.panel.border}`,
        borderRadius: radius,
        color: theme.text.muted,
        fontSize: 12,
        background: 'rgba(255, 255, 255, 0.03)',
      }}
    >
      {text}
    </div>
  )
}

/** 图片：cover / contain / fill，未配置地址时显示占位 */
export function ImageWidget({ layer }: WidgetProps) {
  const src = String(layer.props.src ?? '')
  const fit = String(layer.props.fit ?? 'cover') as CSSProperties['objectFit']
  const radius = Number(layer.props.radius ?? 6)
  const opacity = Number(layer.props.opacity ?? 1)

  if (!src) {
    return <MediaPlaceholder text="未配置图片地址" radius={radius} />
  }

  return (
    <div style={{ width: '100%', height: '100%', borderRadius: radius, overflow: 'hidden', opacity }}>
      <img
        src={src}
        alt={String(layer.props.alt ?? layer.name)}
        style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }}
      />
    </div>
  )
}

/** 视频：支持自动播放 / 静音 / 循环 / 控制条，未配置地址时显示占位 */
export function VideoWidget({ layer }: WidgetProps) {
  const src = String(layer.props.src ?? '')
  const fit = String(layer.props.fit ?? 'cover') as CSSProperties['objectFit']
  const autoplay = layer.props.autoplay !== false
  const muted = layer.props.muted !== false
  const loop = layer.props.loop !== false
  const controls = layer.props.controls === true

  if (!src) {
    return <MediaPlaceholder text="未配置视频地址" />
  }

  return (
    <div style={{ width: '100%', height: '100%', borderRadius: 6, overflow: 'hidden', background: '#000' }}>
      <video
        src={src}
        style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }}
        autoPlay={autoplay}
        muted={muted}
        loop={loop}
        controls={controls}
        playsInline
      />
    </div>
  )
}
