'use client'

import { WidgetPanel } from './WidgetPanel'
import type { WidgetProps } from './types'

/** 装饰面板：仅提供底框与标题，用于给自定义内容分区 */
export function DecorationWidget({ layer }: WidgetProps) {
  const props = layer.props
  const title = typeof props.title === 'string' ? props.title : undefined
  const subtitle = typeof props.subtitle === 'string' ? props.subtitle : undefined
  const showTitle = props.showTitle !== false

  return <WidgetPanel title={showTitle ? title : undefined} subtitle={subtitle} panel>{null}</WidgetPanel>
}
