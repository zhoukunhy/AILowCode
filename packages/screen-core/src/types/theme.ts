/** 大屏主题令牌：统一视觉规范的唯一来源，组件与图表只读令牌不写死颜色 */

export interface ScreenTheme {
  key: string
  name: string
  canvas: {
    /** 画布底色 */
    background: string
    /** 画布底纹/网格 */
    grid?: string
  }
  panel: {
    background: string
    border: string
    /** 面板角标与标题装饰色 */
    accent: string
  }
  brand: {
    primary: string
    secondary: string
    accent: string
  }
  text: {
    primary: string
    secondary: string
    muted: string
  }
  chart: {
    palette: string[]
    axis: string
    splitLine: string
    tooltipBackground: string
  }
  font: {
    family: string
    titleSize: number
    bodySize: number
    numericFamily: string
  }
}
