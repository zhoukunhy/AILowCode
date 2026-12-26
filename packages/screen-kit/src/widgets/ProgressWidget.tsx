'use client'

import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { WidgetPanel } from './WidgetPanel'
import { DataErrorBadge } from './DataStatus'
import type { WidgetProps } from './types'

/** 进度条：单值进度 / 达标率展示，数值取首行的 value */
export function ProgressWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const { data, error } = useScreenData(layer)
  const row = data[0] ?? {}
  const props = layer.props

  const label = String(props.label ?? row.name ?? '进度')
  const unit = String(props.unit ?? '')
  const min = Number(props.min ?? 0)
  const max = Number(props.max ?? 100)
  const precision = Number(props.precision ?? 0)
  const showValue = props.showValue !== false
  const showPercent = props.showPercent !== false

  const value = Number(row.value ?? 0)
  const ratio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0
  const accent = theme.brand.secondary

  return (
    <WidgetPanel panel={props.showPanel === true} contentStyle={{ padding: '0 12px' }}>
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            fontSize: 13,
            color: theme.text.secondary,
          }}
        >
          <span>{label}</span>
          {showValue ? (
            <span
              style={{
                color: theme.text.primary,
                fontFamily: theme.font.numericFamily,
                fontSize: 20,
                fontWeight: 600,
              }}
            >
              {value.toFixed(precision)}
              {unit}
            </span>
          ) : null}
        </div>
        <div
          style={{
            position: 'relative',
            height: 10,
            borderRadius: 5,
            background: theme.chart.splitLine,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${ratio * 100}%`,
              borderRadius: 5,
              background: `linear-gradient(90deg, ${theme.brand.primary}, ${accent})`,
              boxShadow: `0 0 12px ${accent}88`,
              transition: 'width 0.6s ease',
            }}
          />
        </div>
        {showPercent ? (
          <div style={{ fontSize: 12, color: theme.text.muted }}>完成 {(ratio * 100).toFixed(1)}%</div>
        ) : null}
      </div>
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </WidgetPanel>
  )
}
