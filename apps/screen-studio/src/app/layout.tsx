import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '大屏可视化工作台 | CanvasCode Screen',
  description: '可复用、多场景、快速交付的大屏可视化模板工程，兼顾低代码平台版与自研代码版',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
