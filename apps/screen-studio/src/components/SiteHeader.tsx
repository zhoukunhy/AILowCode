'use client'

import Link from 'next/link'
import { AuthMenu } from '@/components/AuthMenu'

export interface SiteHeaderProps {
  active?: 'library' | 'studio' | 'export'
  actions?: React.ReactNode
}

const NAV_ITEMS: Array<{ key: SiteHeaderProps['active']; label: string; href: string }> = [
  { key: 'library', label: '模板库', href: '/' },
]

export function SiteHeader({ active = 'library', actions }: SiteHeaderProps) {
  return (
    <header className="flex h-14 items-center gap-6 border-b border-gray-200 bg-white px-6">
      <Link href="/" className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded bg-blue-500 text-sm font-bold text-white">
          S
        </span>
        <span className="text-sm font-semibold tracking-wide text-gray-800">大屏可视化工作台</span>
        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">CanvasCode Screen</span>
      </Link>

      <nav className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`tab ${active === item.key ? 'tab-active' : ''}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <AuthMenu />
        {actions}
      </div>
    </header>
  )
}
