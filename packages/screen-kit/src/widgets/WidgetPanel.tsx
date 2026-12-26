'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'

export interface WidgetPanelProps {
  title?: string
  subtitle?: string
  /** 是否显示面板底框，关闭后组件直接铺在画布上 */
  panel?: boolean
  children: ReactNode
  contentStyle?: CSSProperties
}

const HEADER_HEIGHT = 44

/** 大屏面板容器：底框 + 标题栏 + 四角装饰，保证所有组件视觉一致 */
export function WidgetPanel({ title, subtitle, panel = true, children, contentStyle }: WidgetPanelProps) {
  const theme = useScreenTheme()

  if (!panel) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', ...contentStyle }}>{children}</div>
    )
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: theme.panel.background,
        border: `1px solid ${theme.panel.border}`,
        borderRadius: 6,
        overflow: 'hidden',
        boxShadow: '0 10px 30px rgba(2, 10, 26, 0.35)',
      }}
    >
      {title ? (
        <div
          style={{
            position: 'absolute',
            inset: '0 0 auto 0',
            height: HEADER_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 14px',
            borderBottom: `1px solid ${theme.panel.border}`,
            background: 'linear-gradient(90deg, rgba(61, 220, 255, 0.14) 0%, rgba(61, 220, 255, 0) 70%)',
          }}
        >
          <span
            style={{
              width: 3,
              height: 16,
              borderRadius: 2,
              background: theme.panel.accent,
              boxShadow: `0 0 8px ${theme.panel.accent}`,
            }}
          />
          <span
            style={{
              fontSize: theme.font.titleSize - 2,
              fontWeight: 600,
              letterSpacing: 1,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {title}
          </span>
          {subtitle ? (
            <span style={{ fontSize: 12, color: theme.text.muted, marginLeft: 'auto' }}>{subtitle}</span>
          ) : null}
        </div>
      ) : null}

      <div
        style={{
          position: 'absolute',
          inset: title ? `${HEADER_HEIGHT}px 0 0 0` : 0,
          ...contentStyle,
        }}
      >
        {children}
      </div>

      <Corner position="top-left" color={theme.panel.accent} />
      <Corner position="top-right" color={theme.panel.accent} />
      <Corner position="bottom-left" color={theme.panel.accent} />
      <Corner position="bottom-right" color={theme.panel.accent} />
    </div>
  )
}

function Corner({ position, color }: { position: string; color: string }) {
  const size = 10
  const vertical = position.startsWith('top') ? { top: 4 } : { bottom: 4 }
  const horizontal = position.endsWith('left') ? { left: 4 } : { right: 4 }
  return (
    <span
      style={{
        position: 'absolute',
        width: size,
        height: size,
        pointerEvents: 'none',
        ...vertical,
        ...horizontal,
        borderTop: position.startsWith('top') ? `2px solid ${color}` : undefined,
        borderBottom: position.startsWith('bottom') ? `2px solid ${color}` : undefined,
        borderLeft: position.endsWith('left') ? `2px solid ${color}` : undefined,
        borderRight: position.endsWith('right') ? `2px solid ${color}` : undefined,
        opacity: 0.75,
      }}
    />
  )
}
