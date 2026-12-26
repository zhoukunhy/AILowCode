import type { DataRow, ScreenTheme, SeriesData } from '@ai-lowcode/screen-core'

export type ChartType = 'bar' | 'line' | 'pie' | 'gauge' | 'radar'

export type ChartOption = Record<string, unknown>

export interface BuildChartOptionParams {
  chartType: ChartType
  props: Record<string, unknown>
  theme: ScreenTheme
  series: SeriesData
  rows: DataRow[]
}

/** 图表配置构建：视觉全部取自主题令牌，业务只关心数据与少量开关 */
export function buildChartOption({
  chartType,
  props,
  theme,
  series,
  rows,
}: BuildChartOptionParams): ChartOption {
  const unit = String(props.unit ?? '')
  const showLegend = props.showLegend !== false
  const palette = theme.chart.palette

  const base: ChartOption = {
    backgroundColor: 'transparent',
    color: palette,
    textStyle: { color: theme.text.secondary, fontFamily: theme.font.family },
    animationDuration: 600,
    tooltip: {
      show: chartType !== 'gauge',
      backgroundColor: theme.chart.tooltipBackground,
      borderColor: theme.panel.border,
      borderWidth: 1,
      textStyle: { color: theme.text.primary, fontSize: 12 },
      axisPointer: { type: chartType === 'bar' ? 'shadow' : 'line' },
    },
    grid: {
      left: 12,
      right: 20,
      top: showLegend ? 44 : 26,
      bottom: 8,
      containLabel: true,
    },
    legend: showLegend
      ? {
          top: 6,
          right: 8,
          icon: 'roundRect',
          itemWidth: 10,
          itemHeight: 10,
          textStyle: { color: theme.text.secondary, fontSize: 12 },
        }
      : { show: false },
  }

  switch (chartType) {
    case 'bar':
      return { ...base, ...buildBarOption(props, theme, series, unit) }
    case 'line':
      return { ...base, ...buildLineOption(props, theme, series, unit, showLegend) }
    case 'pie':
      return { ...base, ...buildPieOption(props, theme, series, showLegend) }
    case 'gauge':
      return { ...base, ...buildGaugeOption(props, theme, series, rows) }
    case 'radar':
    default:
      return { ...base, ...buildRadarOption(props, theme, series, showLegend) }
  }
}

function categoryAxis(theme: ScreenTheme) {
  return {
    type: 'category',
    data: [] as string[],
    axisTick: { show: false },
    axisLine: { lineStyle: { color: theme.chart.splitLine } },
    axisLabel: { color: theme.chart.axis, fontSize: 12, interval: 0, hideOverlap: true },
  }
}

function valueAxis(theme: ScreenTheme, unit: string) {
  return {
    type: 'value',
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: theme.chart.splitLine, type: 'dashed' } },
    axisLabel: {
      color: theme.chart.axis,
      fontSize: 12,
      formatter: (value: number) => formatAxisValue(value, unit),
    },
  }
}

function buildBarOption(
  props: Record<string, unknown>,
  theme: ScreenTheme,
  series: SeriesData,
  unit: string
): ChartOption {
  const horizontal = props.horizontal === true
  const barWidth = Number(props.barWidth ?? 14)
  const xAxis = categoryAxis(theme)
  const yAxis = valueAxis(theme, unit)

  return {
    xAxis: horizontal ? { ...yAxis, data: undefined } : { ...xAxis, data: series.categories },
    yAxis: horizontal ? { ...xAxis, data: series.categories } : yAxis,
    series: series.series.map((item, index) => ({
      name: item.name,
      type: 'bar',
      data: item.data,
      stack: props.stack ? 'total' : undefined,
      barWidth,
      barMaxWidth: 36,
      itemStyle: {
        borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: horizontal ? 1 : 0,
          y2: horizontal ? 0 : 1,
          colorStops: [
            { offset: 0, color: theme.chart.palette[index % theme.chart.palette.length] },
            { offset: 1, color: adjustAlpha(theme.chart.palette[index % theme.chart.palette.length], 0.35) },
          ],
        },
      },
      label: props.showLabel
        ? {
            show: true,
            position: horizontal ? 'right' : 'top',
            color: theme.text.secondary,
            fontSize: 12,
          }
        : { show: false },
    })),
  }
}

function buildLineOption(
  props: Record<string, unknown>,
  theme: ScreenTheme,
  series: SeriesData,
  unit: string,
  showLegend: boolean
): ChartOption {
  return {
    xAxis: { ...categoryAxis(theme), data: series.categories, boundaryGap: false },
    yAxis: valueAxis(theme, unit),
    grid: {
      left: 12,
      right: 20,
      top: showLegend ? 44 : 26,
      bottom: 8,
      containLabel: true,
    },
    series: series.series.map((item, index) => {
      const color = theme.chart.palette[index % theme.chart.palette.length]
      return {
        name: item.name,
        type: 'line',
        data: item.data,
        smooth: props.smooth !== false,
        showSymbol: props.showSymbol === true,
        symbolSize: 6,
        lineStyle: { width: 2, color, shadowBlur: 12, shadowColor: adjustAlpha(color, 0.45) },
        itemStyle: { color },
        areaStyle:
          props.area !== false
            ? {
                opacity: 1,
                color: {
                  type: 'linear',
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: adjustAlpha(color, 0.42) },
                    { offset: 1, color: adjustAlpha(color, 0.02) },
                  ],
                },
              }
            : undefined,
      }
    }),
  }
}

function buildPieOption(
  props: Record<string, unknown>,
  theme: ScreenTheme,
  series: SeriesData,
  showLegend: boolean
): ChartOption {
  const legendBottom = props.legendPosition === 'bottom'
  const values = series.series[0]?.data ?? []
  const data = series.categories.map((name, index) => ({ name, value: values[index] ?? 0 }))

  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: theme.chart.tooltipBackground,
      borderColor: theme.panel.border,
      textStyle: { color: theme.text.primary, fontSize: 12 },
      formatter: '{b}: {c} ({d}%)',
    },
    legend: showLegend
      ? {
          show: true,
          orient: legendBottom ? 'horizontal' : 'vertical',
          right: legendBottom ? 'center' : 8,
          bottom: legendBottom ? 0 : undefined,
          top: legendBottom ? undefined : 'middle',
          itemWidth: 10,
          itemHeight: 10,
          icon: 'circle',
          textStyle: { color: theme.text.secondary, fontSize: 12 },
        }
      : { show: false },
    grid: { show: false },
    series: [
      {
        type: 'pie',
        radius: props.donut ? ['46%', '70%'] : '68%',
        center: legendBottom ? ['50%', '42%'] : ['40%', '52%'],
        roseType: props.roseType ? 'radius' : undefined,
        avoidLabelOverlap: true,
        itemStyle: { borderColor: 'rgba(4, 14, 34, 0.55)', borderWidth: 2 },
        label: { color: theme.text.secondary, fontSize: 12, formatter: '{b}\n{d}%' },
        labelLine: { lineStyle: { color: theme.chart.splitLine } },
        data,
      },
    ],
  }
}

function buildGaugeOption(
  props: Record<string, unknown>,
  theme: ScreenTheme,
  series: SeriesData,
  rows: DataRow[]
): ChartOption {
  const unit = String(props.unit ?? '')
  const min = Number(props.min ?? 0)
  const max = Number(props.max ?? 100)
  const precision = Number(props.precision ?? 0)
  const rawValue = rows[0]?.value ?? series.series[0]?.data[0] ?? 0
  const value = Number(rawValue) || 0

  return {
    tooltip: { show: false },
    grid: { show: false },
    series: [
      {
        type: 'gauge',
        min,
        max,
        radius: '82%',
        center: ['50%', '56%'],
        startAngle: 210,
        endAngle: -30,
        progress: { show: true, width: 12, itemStyle: { color: theme.brand.secondary } },
        axisLine: { lineStyle: { width: 12, color: [[1, theme.chart.splitLine]] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        pointer: { width: 3, length: '62%', itemStyle: { color: theme.panel.accent } },
        anchor: { show: true, size: 10, itemStyle: { color: theme.panel.accent } },
        title: { show: false },
        detail: {
          valueAnimation: true,
          fontSize: 28,
          fontWeight: 700,
          color: theme.text.primary,
          offsetCenter: [0, '46%'],
          formatter: (val: number) => `${val.toFixed(precision)}${unit}`,
        },
        data: [{ value }],
      },
    ],
  }
}

function buildRadarOption(
  props: Record<string, unknown>,
  theme: ScreenTheme,
  series: SeriesData,
  showLegend: boolean
): ChartOption {
  const max = Number(props.max ?? 100)
  return {
    legend: showLegend
      ? {
          show: true,
          bottom: 0,
          icon: 'roundRect',
          itemWidth: 10,
          itemHeight: 10,
          textStyle: { color: theme.text.secondary, fontSize: 12 },
        }
      : { show: false },
    grid: { show: false },
    radar: {
      center: ['50%', '50%'],
      radius: '60%',
      indicator: series.categories.map((name) => ({ name, max })),
      axisName: { color: theme.text.secondary, fontSize: 11 },
      splitLine: { lineStyle: { color: theme.chart.splitLine } },
      splitArea: { areaStyle: { color: ['rgba(255,255,255,0.02)', 'rgba(255,255,255,0.06)'] } },
      axisLine: { lineStyle: { color: theme.chart.splitLine } },
    },
    series: [
      {
        type: 'radar',
        symbolSize: 4,
        // 无维度（数据加载中 / 空数据）时不传数据，避免 ECharts 雷达布局空指针
        data:
          series.categories.length === 0
            ? []
            : series.series.map((item, index) => {
                const color = theme.chart.palette[index % theme.chart.palette.length]
                return {
                  name: item.name,
                  value: item.data,
                  lineStyle: { color },
                  itemStyle: { color },
                  areaStyle: { opacity: 0.18, color },
                }
              }),
      },
    ],
  }
}

function formatAxisValue(value: number, unit: string): string {
  if (Math.abs(value) >= 10000) {
    return `${(value / 10000).toFixed(1)}万${unit}`
  }
  return `${value}${unit}`
}

/** #rrggbb -> rgba，用于渐变与阴影 */
export function adjustAlpha(color: string, alpha: number): string {
  const hex = color.replace('#', '')
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  return color
}
