import type { ScreenSchema, ScreenTemplate } from '../types/screen'
import { commandCenterTemplate } from './command-center'
import { energyMonitorTemplate } from './energy-monitor'
import { parkOpsTemplate } from './park-ops'

export const screenTemplates: ScreenTemplate[] = [
  commandCenterTemplate,
  energyMonitorTemplate,
  parkOpsTemplate,
]

export function listTemplates(scenario?: string): ScreenTemplate[] {
  if (!scenario || scenario === 'all') return screenTemplates
  return screenTemplates.filter((template) => template.scenario === scenario)
}

export function getTemplate(id: string): ScreenTemplate | undefined {
  return screenTemplates.find((template) => template.id === id)
}

/** 模板库筛选维度：场景分类 */
export function listTemplateScenarios(): Array<{ key: string; label: string; count: number }> {
  const counter = new Map<string, number>()
  screenTemplates.forEach((template) => {
    counter.set(template.scenario, (counter.get(template.scenario) ?? 0) + 1)
  })
  return [
    { key: 'all', label: '全部场景', count: screenTemplates.length },
    ...Array.from(counter.entries()).map(([key, count]) => ({ key, label: key, count })),
  ]
}

export function getTemplateSchema(id: string): ScreenSchema | undefined {
  return getTemplate(id)?.schema
}
