import type { ScreenTheme } from '../types/theme'

const FONT_FAMILY =
  '"PingFang SC", "Microsoft YaHei", "HarmonyOS Sans SC", -apple-system, sans-serif'
const NUMERIC_FAMILY = '"DIN Alternate", "Bebas Neue", "Roboto Mono", monospace'

export const techBlue: ScreenTheme = {
  key: 'tech-blue',
  name: '深空科技蓝',
  canvas: {
    background:
      'radial-gradient(120% 120% at 50% 0%, #0b2a5b 0%, #071a3a 45%, #040e22 100%)',
    grid: 'rgba(64, 158, 255, 0.08)',
  },
  panel: {
    background: 'linear-gradient(180deg, rgba(16, 48, 96, 0.72) 0%, rgba(8, 26, 56, 0.72) 100%)',
    border: 'rgba(64, 158, 255, 0.35)',
    accent: '#3ddcff',
  },
  brand: {
    primary: '#409eff',
    secondary: '#3ddcff',
    accent: '#ffd15c',
  },
  text: {
    primary: '#eaf4ff',
    secondary: '#a8c6e8',
    muted: '#6a89ad',
  },
  chart: {
    palette: ['#3ddcff', '#409eff', '#8b5cf6', '#ffd15c', '#36d79a', '#ff7a5c'],
    axis: '#7fa5cf',
    splitLine: 'rgba(122, 165, 207, 0.18)',
    tooltipBackground: 'rgba(6, 22, 46, 0.92)',
  },
  font: {
    family: FONT_FAMILY,
    titleSize: 20,
    bodySize: 14,
    numericFamily: NUMERIC_FAMILY,
  },
}

export const deepPurple: ScreenTheme = {
  key: 'deep-purple',
  name: '紫夜指挥台',
  canvas: {
    background:
      'radial-gradient(120% 120% at 50% 0%, #2b1a55 0%, #170f36 45%, #0a0620 100%)',
    grid: 'rgba(151, 117, 250, 0.08)',
  },
  panel: {
    background: 'linear-gradient(180deg, rgba(52, 32, 96, 0.72) 0%, rgba(24, 14, 48, 0.72) 100%)',
    border: 'rgba(151, 117, 250, 0.35)',
    accent: '#c4a6ff',
  },
  brand: {
    primary: '#9775fa',
    secondary: '#c4a6ff',
    accent: '#5ce1e6',
  },
  text: {
    primary: '#f2ecff',
    secondary: '#bfaee6',
    muted: '#8474a8',
  },
  chart: {
    palette: ['#c4a6ff', '#9775fa', '#5ce1e6', '#ffd166', '#ff6b9d', '#63e6be'],
    axis: '#a493c9',
    splitLine: 'rgba(164, 147, 201, 0.18)',
    tooltipBackground: 'rgba(18, 11, 38, 0.92)',
  },
  font: {
    family: FONT_FAMILY,
    titleSize: 20,
    bodySize: 14,
    numericFamily: NUMERIC_FAMILY,
  },
}

export const emeraldEnergy: ScreenTheme = {
  key: 'emerald-energy',
  name: '能源绿洲',
  canvas: {
    background:
      'radial-gradient(120% 120% at 50% 0%, #073b33 0%, #04241f 45%, #01110f 100%)',
    grid: 'rgba(54, 215, 154, 0.08)',
  },
  panel: {
    background: 'linear-gradient(180deg, rgba(10, 66, 56, 0.72) 0%, rgba(4, 32, 28, 0.72) 100%)',
    border: 'rgba(54, 215, 154, 0.32)',
    accent: '#7cf7c1',
  },
  brand: {
    primary: '#36d79a',
    secondary: '#7cf7c1',
    accent: '#ffd15c',
  },
  text: {
    primary: '#e6fff6',
    secondary: '#9fd8c4',
    muted: '#5f8f80',
  },
  chart: {
    palette: ['#7cf7c1', '#36d79a', '#3ddcff', '#ffd15c', '#ff9f5c', '#a0e35c'],
    axis: '#8fbfae',
    splitLine: 'rgba(143, 191, 174, 0.18)',
    tooltipBackground: 'rgba(3, 26, 22, 0.92)',
  },
  font: {
    family: FONT_FAMILY,
    titleSize: 20,
    bodySize: 14,
    numericFamily: NUMERIC_FAMILY,
  },
}

export const govLight: ScreenTheme = {
  key: 'gov-light',
  name: '政务浅色',
  canvas: {
    background: 'linear-gradient(180deg, #eef4ff 0%, #dfe9fb 100%)',
    grid: 'rgba(64, 158, 255, 0.06)',
  },
  panel: {
    background: 'rgba(255, 255, 255, 0.86)',
    border: 'rgba(64, 158, 255, 0.28)',
    accent: '#3d7eff',
  },
  brand: {
    primary: '#3d7eff',
    secondary: '#2a9d8f',
    accent: '#f4a261',
  },
  text: {
    primary: '#10233f',
    secondary: '#4a6584',
    muted: '#8aa2bd',
  },
  chart: {
    palette: ['#3d7eff', '#2a9d8f', '#8b5cf6', '#f4a261', '#e76f51', '#48cae4'],
    axis: '#6b86a5',
    splitLine: 'rgba(107, 134, 165, 0.16)',
    tooltipBackground: 'rgba(255, 255, 255, 0.96)',
  },
  font: {
    family: FONT_FAMILY,
    titleSize: 20,
    bodySize: 14,
    numericFamily: NUMERIC_FAMILY,
  },
}

export const themePresets: ScreenTheme[] = [techBlue, deepPurple, emeraldEnergy, govLight]

export const defaultTheme = techBlue
