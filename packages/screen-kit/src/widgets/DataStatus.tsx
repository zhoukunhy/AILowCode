'use client'

import { useScreenTheme } from '../theme/ScreenThemeProvider'

export interface DataErrorBadgeProps {
  error: string | null
  /** 是否已有可展示的数据（异常时保留的上一帧） */
  hasData: boolean
}

/**
 * 数据异常降级提示：
 * 有历史数据时右上角显示小标记（继续展示上一帧），无数据时居中提示异常。
 */
export function DataErrorBadge({ error, hasData }: DataErrorBadgeProps) {
  const theme = useScreenTheme()
  if (!error) return null

  if (!hasData) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13,
          color: theme.text.muted,
          pointerEvents: 'none',
        }}
      >
        数据加载异常
      </div>
    )
  }

  return (
    <div
      title={error}
      style={{
        position: 'absolute',
        top: 8,
        right: 8,
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '2px 8px',
        borderRadius: 10,
        fontSize: 11,
        color: theme.brand.accent,
        background: `${theme.brand.accent}1f`,
        border: `1px solid ${theme.brand.accent}55`,
        pointerEvents: 'none',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: theme.brand.accent }} />
      数据异常 · 显示上次结果
    </div>
  )
}
