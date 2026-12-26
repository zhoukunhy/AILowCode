'use client'

import { useMemo } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { WidgetPanel } from './WidgetPanel'
import { DataErrorBadge } from './DataStatus'
import type { WidgetProps } from './types'

interface AlertColumn {
  key: string
  label: string
  width?: number
}

type AlertLevel = 'critical' | 'warning' | 'info'

const BLINK_KEYFRAMES = '@keyframes screen-alert-blink { 0%, 100% { opacity: 1 } 50% { opacity: 0.2 } }'

const CRITICAL_KEYS = ['严重', '告警', '紧急', '高', 'critical', 'error', 'high']
const WARNING_KEYS = ['预警', '一般', '中', 'warning', 'warn', 'medium']

const DEFAULT_COLUMNS: AlertColumn[] = [
  { key: 'time', label: '时间' },
  { key: 'name', label: '告警' },
  { key: 'level', label: '级别' },
  { key: 'status', label: '状态' },
]

/** 告警级别分级：严重 / 预警 / 正常 */
function resolveAlertLevel(value: unknown): AlertLevel {
  const text = String(value ?? '').toLowerCase()
  if (CRITICAL_KEYS.some((key) => text.includes(key))) return 'critical'
  if (WARNING_KEYS.some((key) => text.includes(key))) return 'warning'
  return 'info'
}

/** 告警列表：颜色分级 + 高级别闪烁标记 + 级别统计 */
export function AlertWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const { data, error } = useScreenData(layer)
  const props = layer.props

  const title = typeof props.title === 'string' ? props.title : undefined
  const showPanel = props.showPanel !== false
  const showSummary = props.showSummary !== false
  const blink = props.blink !== false
  const rowHeight = Number(props.rowHeight ?? 36)
  const maxRows = Number(props.maxRows ?? 8)
  const levelField = String(props.levelField ?? 'level')
  const columns = Array.isArray(props.columns) ? (props.columns as AlertColumn[]) : DEFAULT_COLUMNS

  const rows = data.slice(0, maxRows)

  const counts = useMemo(() => {
    const result: Record<AlertLevel, number> = { critical: 0, warning: 0, info: 0 }
    data.forEach((row) => {
      result[resolveAlertLevel(row[levelField])] += 1
    })
    return result
  }, [data, levelField])

  const levelColor = (level: AlertLevel) =>
    level === 'critical' ? '#ff5c5c' : level === 'warning' ? theme.brand.accent : theme.brand.secondary
  const levelLabel = (level: AlertLevel) =>
    level === 'critical' ? '告警' : level === 'warning' ? '预警' : '正常'

  return (
    <WidgetPanel title={title} panel={showPanel}>
      <style>{BLINK_KEYFRAMES}</style>
      <div style={{ display: 'flex', height: '100%', flexDirection: 'column', overflow: 'hidden' }}>
        {showSummary ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '8px 12px',
              fontSize: 12,
              color: theme.text.secondary,
              flexShrink: 0,
            }}
          >
            {(['critical', 'warning', 'info'] as AlertLevel[]).map((level) => (
              <span key={level} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: levelColor(level) }} />
                {levelLabel(level)} {counts[level]}
              </span>
            ))}
          </div>
        ) : null}

        <div style={{ flex: 1, overflow: 'hidden' }}>
          {rows.map((row, index) => {
            const level = resolveAlertLevel(row[levelField])
            const color = levelColor(level)
            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  height: rowHeight,
                  padding: '0 12px',
                  fontSize: 13,
                  color: theme.text.primary,
                  borderBottom: `1px solid ${theme.chart.splitLine}`,
                  borderLeft: `3px solid ${color}`,
                  background: level === 'critical' ? `${color}12` : 'transparent',
                }}
              >
                {level === 'critical' && blink ? (
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: color,
                      flexShrink: 0,
                      animation: 'screen-alert-blink 1.1s ease-in-out infinite',
                    }}
                  />
                ) : null}

                {columns.map((column) =>
                  column.key === levelField ? (
                    <span key={column.key} style={{ flex: column.width ?? 1, whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '1px 8px',
                          borderRadius: 10,
                          fontSize: 11,
                          color,
                          background: `${color}22`,
                          border: `1px solid ${color}55`,
                        }}
                      >
                        {String(row[column.key] ?? '')}
                      </span>
                    </span>
                  ) : (
                    <span
                      key={column.key}
                      style={{
                        flex: column.width ?? 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        color: theme.text.secondary,
                      }}
                    >
                      {String(row[column.key] ?? '')}
                    </span>
                  )
                )}
              </div>
            )
          })}

          {rows.length === 0 && !error ? (
            <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: theme.text.muted }}>
              暂无告警
            </div>
          ) : null}
        </div>
      </div>
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </WidgetPanel>
  )
}
