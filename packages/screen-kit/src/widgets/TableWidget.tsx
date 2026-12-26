'use client'

import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { WidgetPanel } from './WidgetPanel'
import { DataErrorBadge } from './DataStatus'
import type { WidgetProps } from './types'

interface ColumnConfig {
  key: string
  label: string
  width?: number
}

const KEYFRAMES = '@keyframes screen-table-scroll { from { transform: translateY(0); } to { transform: translateY(-50%); } }'

/** 滚动列表：适用于实时明细 / 排行榜，大数据量自动滚动轮播 */
export function TableWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const { data, error } = useScreenData(layer)

  const props = layer.props
  const title = typeof props.title === 'string' ? props.title : undefined
  const showPanel = props.showPanel !== false
  const showIndex = props.showIndex !== false
  const rowHeight = Number(props.rowHeight ?? 32)
  const headerHeight = Number(props.headerHeight ?? 34)
  const maxRows = Number(props.maxRows ?? 8)
  const scrollSpeed = Number(props.scrollSpeed ?? 40)
  const columns = Array.isArray(props.columns)
    ? (props.columns as ColumnConfig[])
    : [{ key: 'name', label: '名称' }, { key: 'value', label: '数值' }]

  const rows = data.slice(0, maxRows * 4)
  const shouldScroll = props.scroll !== false && rows.length > maxRows
  const duration = Math.max(6, (rows.length * rowHeight) / Math.max(scrollSpeed, 1))

  return (
    <WidgetPanel title={title} panel={showPanel}>
      <style>{KEYFRAMES}</style>
      <div style={{ display: 'flex', height: '100%', flexDirection: 'column', overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            height: headerHeight,
            padding: '0 12px',
            fontSize: 13,
            color: theme.text.secondary,
            background: 'rgba(255, 255, 255, 0.03)',
            flexShrink: 0,
          }}
        >
          {showIndex ? <span style={{ width: 36 }}>#</span> : null}
          {columns.map((column) => (
            <span
              key={column.key}
              style={{ flex: column.width ?? 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {column.label}
            </span>
          ))}
        </div>
        <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
          <div
            style={{
              animation: shouldScroll ? `screen-table-scroll ${duration}s linear infinite` : undefined,
            }}
          >
            {(shouldScroll ? [0, 1] : [0]).map((pass) => (
              <div key={pass}>
                {rows.map((row, index) => (
                  <div
                    key={`${pass}-${index}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      height: rowHeight,
                      padding: '0 12px',
                      fontSize: 13,
                      color: theme.text.primary,
                      borderBottom: `1px solid ${theme.chart.splitLine}`,
                    }}
                  >
                    {showIndex ? (
                      <span style={{ width: 36, color: index < 3 ? theme.brand.accent : theme.text.muted }}>
                        {index + 1}
                      </span>
                    ) : null}
                    {columns.map((column) => (
                      <span
                        key={column.key}
                        style={{
                          flex: column.width ?? 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          color: index < 3 ? theme.text.primary : theme.text.secondary,
                        }}
                      >
                        {String(row[column.key] ?? '')}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </WidgetPanel>
  )
}
