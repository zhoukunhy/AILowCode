'use client'

import { useEffect, useState } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import type { WidgetProps } from './types'

function formatNow(date: Date, format: string, showSeconds: boolean): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const y = date.getFullYear()
  const m = pad(date.getMonth() + 1)
  const d = pad(date.getDate())
  const hh = pad(date.getHours())
  const mm = pad(date.getMinutes())
  const ss = pad(date.getSeconds())
  const time = showSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`

  if (format === 'date') return `${y}-${m}-${d}`
  if (format === 'time') return time
  return `${y}-${m}-${d} ${time}`
}

/** 时钟：实时时间，支持日期 / 时间 / 日期时间三种格式 */
export function ClockWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const props = layer.props
  const label = String(props.label ?? '')
  const format = String(props.format ?? 'datetime')
  const showSeconds = props.showSeconds !== false
  const fontSize = Number(props.fontSize ?? 18)
  const align = String(props.align ?? 'left')
  const justifyContent = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start'

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent,
        gap: 8,
        fontSize,
        color: theme.text.primary,
        fontFamily: theme.font.numericFamily,
        letterSpacing: 1,
        whiteSpace: 'nowrap',
      }}
    >
      {label ? (
        <span
          style={{
            fontSize: Math.max(12, fontSize - 4),
            color: theme.text.secondary,
            fontFamily: theme.font.family,
          }}
        >
          {label}
        </span>
      ) : null}
      <span>{formatNow(now, format, showSeconds)}</span>
    </div>
  )
}
