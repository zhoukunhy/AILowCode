'use client'

import { useEffect, useMemo, useRef } from 'react'
import { normalizeSeries } from '@ai-lowcode/screen-core'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenRuntime } from '../runtime/ScreenRuntimeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { buildChartOption } from './chartOptions'
import type { ChartType } from './chartOptions'
import { WidgetPanel } from './WidgetPanel'
import { DataErrorBadge } from './DataStatus'
import type { WidgetProps } from './types'

interface ChartInstance {
  setOption: (option: unknown, notMerge?: boolean) => void
  resize: () => void
  dispose: () => void
  on: (
    event: string,
    handler: (params: { data?: unknown; name?: string; seriesName?: string; value?: unknown }) => void
  ) => void
}

const CHART_TYPES: Record<string, ChartType> = {
  'chart.bar': 'bar',
  'chart.line': 'line',
  'chart.pie': 'pie',
  'chart.gauge': 'gauge',
  'chart.radar': 'radar',
}

/** 图表组件：ECharts 按需动态加载，配置由主题 + 组件 props + 数据共同生成 */
export function ChartWidget({ layer, editing }: WidgetProps) {
  const theme = useScreenTheme()
  const runtime = useScreenRuntime()
  const { data, error } = useScreenData(layer)

  const chartType = CHART_TYPES[layer.type] ?? 'bar'
  const containerRef = useRef<HTMLDivElement | null>(null)
  const instanceRef = useRef<ChartInstance | null>(null)

  const series = useMemo(
    () =>
      normalizeSeries(data, {
        fieldMapping: layer.data?.fieldMapping,
        seriesName: typeof layer.props.title === 'string' ? layer.props.title : '',
      }),
    [data, layer.data?.fieldMapping, layer.props.title]
  )

  const option = useMemo(
    () => buildChartOption({ chartType, props: layer.props, theme, series, rows: data }),
    [chartType, layer.props, theme, series, data]
  )

  const optionRef = useRef(option)
  optionRef.current = option
  const handlerRef = useRef({ runtime, layer, editing })
  handlerRef.current = { runtime, layer, editing }

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    let disposed = false
    let instance: ChartInstance | null = null
    let observer: ResizeObserver | null = null

    void (async () => {
      const echarts = (await import('echarts')) as unknown as {
        init: (el: HTMLElement, theme?: string | null, opts?: Record<string, unknown>) => ChartInstance
      }
      if (disposed) return

      instance = echarts.init(element, undefined, { renderer: 'canvas' })
      instanceRef.current = instance
      instance.setOption(optionRef.current)

      instance.on('click', (params) => {
        const current = handlerRef.current
        if (current.editing) return
        // 统一事件载荷：分类名 / 系列名 / 数值 + 原始数据项，便于联动规则按 field 取值
        current.runtime.emitInteraction(current.layer, 'click', {
          name: params.name,
          seriesName: params.seriesName,
          value: params.value,
          data: params.data,
        })
      })

      observer = new ResizeObserver(() => instance?.resize())
      observer.observe(element)
    })()

    return () => {
      disposed = true
      observer?.disconnect()
      instance?.dispose()
      instanceRef.current = null
    }
  }, [])

  useEffect(() => {
    instanceRef.current?.setOption(option, true)
  }, [option])

  const title = typeof layer.props.title === 'string' ? layer.props.title : undefined
  const showPanel = layer.props.showPanel !== false

  return (
    <WidgetPanel title={title} panel={showPanel} contentStyle={{ padding: 8 }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {data.length === 0 && !error ? <EmptyState /> : null}
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </WidgetPanel>
  )
}

function EmptyState() {
  const theme = useScreenTheme()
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
      暂无数据
    </div>
  )
}
