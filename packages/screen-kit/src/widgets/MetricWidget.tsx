'use client'

import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { DataErrorBadge } from './DataStatus'
import type { WidgetProps } from './types'

/** 指标卡：核心数值 + 同比趋势，数据取首行的 value / compare */
export function MetricWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const { data, error } = useScreenData(layer)
  const row = data[0] ?? {}

  const props = layer.props
  const label = String(props.label ?? row.name ?? '指标')
  const unit = String(props.unit ?? '')
  const precision = Number(props.precision ?? 0)
  const accent = typeof props.accent === 'string' && props.accent ? props.accent : theme.brand.secondary
  const showTrend = props.showTrend !== false
  const compareLabel = String(props.compareLabel ?? '较昨日')
  const compare = row.compare === undefined || row.compare === null ? undefined : Number(row.compare)
  const value = Number(row.value ?? 0)

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 6,
        padding: '0 22px',
        borderRadius: 6,
        border: `1px solid ${theme.panel.border}`,
        background: theme.panel.background,
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          background: `linear-gradient(180deg, ${accent}, transparent)`,
        }}
      />
      <span style={{ fontSize: 14, color: theme.text.secondary, letterSpacing: 1 }}>{label}</span>
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span
          style={{
            fontFamily: theme.font.numericFamily,
            fontSize: 40,
            fontWeight: 700,
            lineHeight: 1,
            color: theme.text.primary,
            textShadow: `0 0 18px ${accent}55`,
          }}
        >
          {formatNumber(value, precision)}
        </span>
        {unit ? <span style={{ fontSize: 14, color: theme.text.muted }}>{unit}</span> : null}
      </span>
      {showTrend && compare !== undefined ? (
        <span style={{ fontSize: 13, color: theme.text.muted }}>
          {compareLabel}
          <span style={{ marginLeft: 6, color: compare >= 0 ? theme.brand.primary : '#ff7a5c' }}>
            {compare >= 0 ? '▲' : '▼'} {Math.abs(compare).toFixed(1)}%
          </span>
        </span>
      ) : null}
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </div>
  )
}

function formatNumber(value: number, precision: number): string {
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  })
}
