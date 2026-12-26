import type { ScreenTheme } from '../types/theme'
import { defaultTheme, themePresets } from './presets'

export * from './presets'

/** 取主题，未知 key 回退到默认主题 */
export function getTheme(key?: string): ScreenTheme {
  if (!key) return defaultTheme
  return themePresets.find((item) => item.key === key) ?? defaultTheme
}

export function listThemes(): ScreenTheme[] {
  return themePresets
}

/** 主题 -> CSS 变量，供 DOM 组件与代码版复用 */
export function themeToCssVars(theme: ScreenTheme): Record<string, string> {
  return {
    '--screen-canvas-bg': theme.canvas.background,
    '--screen-canvas-grid': theme.canvas.grid ?? 'transparent',
    '--screen-panel-bg': theme.panel.background,
    '--screen-panel-border': theme.panel.border,
    '--screen-panel-accent': theme.panel.accent,
    '--screen-brand-primary': theme.brand.primary,
    '--screen-brand-secondary': theme.brand.secondary,
    '--screen-brand-accent': theme.brand.accent,
    '--screen-text-primary': theme.text.primary,
    '--screen-text-secondary': theme.text.secondary,
    '--screen-text-muted': theme.text.muted,
    '--screen-axis-color': theme.chart.axis,
    '--screen-split-line': theme.chart.splitLine,
    '--screen-font-family': theme.font.family,
    '--screen-font-title-size': `${theme.font.titleSize}px`,
    '--screen-font-body-size': `${theme.font.bodySize}px`,
    '--screen-font-numeric': theme.font.numericFamily,
  }
}
