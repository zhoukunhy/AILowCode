'use client'

import type { CSSProperties } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import type { WidgetProps } from './types'
/** 大屏标题：居中 + 两侧装饰线，标题字号与字色取自主题 */
export function TitleWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const content = String(layer.props.content ?? '')
  const subtitle = String(layer.props.subtitle ?? '')
  const align = layer.props.align === 'left' ? 'flex-start' : 'center'
  const showDecor = layer.props.showDecor !== false
  const fontSize = Number(layer.props.fontSize ?? 34)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: align,
        justifyContent: 'center',
        gap: 4,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, width: '100%', justifyContent: align }}>
        {showDecor ? <DecorLine /> : null}
        <span
          style={{
            fontSize,
            fontWeight: 700,
            letterSpacing: 4,
            color: theme.text.primary,
            textShadow: `0 0 24px ${theme.brand.secondary}66`,
            whiteSpace: 'nowrap',
          }}
        >
          {content}
        </span>
        {showDecor ? <DecorLine flip /> : null}
      </div>
      {subtitle ? (
        <span style={{ fontSize: 12, letterSpacing: 6, color: theme.text.muted }}>{subtitle}</span>
      ) : null}
    </div>
  )
}

function DecorLine({ flip = false }: { flip?: boolean }) {
  const theme = useScreenTheme()
  return (
    <span
      style={{
        flex: 1,
        maxWidth: 260,
        height: 2,
        background: flip
          ? `linear-gradient(90deg, ${theme.panel.accent}, transparent)`
          : `linear-gradient(90deg, transparent, ${theme.panel.accent})`,
        opacity: 0.7,
      }}
    />
  )
}

/** 通用文本 */
export function TextWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const content = String(layer.props.content ?? '')
  const fontSize = Number(layer.props.fontSize ?? 16)
  const color = typeof layer.props.color === 'string' && layer.props.color ? layer.props.color : theme.text.primary
  const weight = String(layer.props.weight ?? 'normal')
  const align = String(layer.props.align ?? 'left')
  const letterSpacing = Number(layer.props.letterSpacing ?? 0)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        fontSize,
        fontWeight: weight as CSSProperties['fontWeight'],
        color,
        letterSpacing,
        whiteSpace: 'pre-wrap',
        lineHeight: 1.5,
      }}
    >
      {content}
    </div>
  )
}
