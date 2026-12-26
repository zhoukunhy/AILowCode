'use client'

import type { ComponentType } from 'react'
import { ChartWidget } from './ChartWidget'
import { MetricWidget } from './MetricWidget'
import { TableWidget } from './TableWidget'
import { DecorationWidget } from './DecorationWidget'
import { TextWidget, TitleWidget } from './TextWidgets'
import { ThreeSceneWidget } from './ThreeSceneWidget'
import { ProgressWidget } from './ProgressWidget'
import { ClockWidget } from './ClockWidget'
import { ImageWidget, VideoWidget } from './MediaWidgets'
import { AlertWidget } from './AlertWidget'
import { GeoJsonMapWidget } from './GeoJsonMapWidget'
import { AMapWidget } from './AMapWidget'
import type { WidgetProps } from './types'

/** 组件类型 -> 渲染实现，与 screen-core 的物料注册表 type 一一对应 */
export const widgetRenderers: Record<string, ComponentType<WidgetProps>> = {
  'chart.bar': ChartWidget,
  'chart.line': ChartWidget,
  'chart.pie': ChartWidget,
  'chart.gauge': ChartWidget,
  'chart.radar': ChartWidget,
  'indicator.metric': MetricWidget,
  'progress.bar': ProgressWidget,
  'text.title': TitleWidget,
  'text.label': TextWidget,
  'text.clock': ClockWidget,
  'table.scroll': TableWidget,
  'alert.list': AlertWidget,
  'media.image': ImageWidget,
  'media.video': VideoWidget,
  'map.geojson': GeoJsonMapWidget,
  'map.amap': AMapWidget,
  'decoration.frame': DecorationWidget,
  scene3d: ThreeSceneWidget,
}

export function getWidgetRenderer(type: string): ComponentType<WidgetProps> | undefined {
  return widgetRenderers[type]
}

export * from './types'
export { WidgetPanel } from './WidgetPanel'
export { DataErrorBadge } from './DataStatus'
export { ChartWidget } from './ChartWidget'
export { MetricWidget } from './MetricWidget'
export { ProgressWidget } from './ProgressWidget'
export { TableWidget } from './TableWidget'
export { AlertWidget } from './AlertWidget'
export { DecorationWidget } from './DecorationWidget'
export { TitleWidget, TextWidget } from './TextWidgets'
export { ClockWidget } from './ClockWidget'
export { ImageWidget, VideoWidget } from './MediaWidgets'
export { GeoJsonMapWidget } from './GeoJsonMapWidget'
export { AMapWidget } from './AMapWidget'
export { ThreeSceneWidget } from './ThreeSceneWidget'
