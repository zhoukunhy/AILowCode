'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  getScreenStats,
  getTemplate,
  listTemplateScenarios,
  listThemes,
  widgetRegistry,
} from '@ai-lowcode/screen-core'
import { SiteHeader } from '@/components/SiteHeader'
import { listScreens } from '@/lib/repository'
import type { ScreenRecord } from '@/lib/repository'

const CAPABILITIES = [
  { title: '统一视觉规范', desc: '主题令牌驱动，颜色 / 字号 / 面板 / 图表配置全部来自一套 theme，换肤即换屏。' },
  { title: '组件复用', desc: '物料注册表 + 渲染器分离，图表 / 指标 / 列表 / 三维组件在两条路线间共享。' },
  { title: '数据配置化', desc: '静态、HTTP、Mock 三类数据源统一适配，字段映射与加工规则写在 schema 里。' },
  { title: '自适应适配', desc: '设计稿 1920×1080，fit / cover / width / height / stretch 五种缩放策略一键切换。' },
  { title: '联动交互', desc: '声明式联动规则：点击下钻、过滤、高亮、切场景、刷新，运行时统一调度。' },
  { title: '三维可扩展', desc: 'three.js 适配层封装相机、灯光与数据驱动几何体，业务模型后续按需接入。' },
]

export default function TemplateLibraryPage() {
  const [records, setRecords] = useState<ScreenRecord[]>([])
  const [scenario, setScenario] = useState('all')

  useEffect(() => {
    setRecords(listScreens())
  }, [])

  const scenarios = useMemo(() => listTemplateScenarios(), [])
  const filtered = useMemo(
    () => (scenario === 'all' ? records : records.filter((record) => record.schema.scenario === scenario)),
    [records, scenario]
  )

  const totals = useMemo(() => {
    const stats = records.map((record) => getScreenStats(record.schema))
    return {
      templates: records.length,
      scenes: stats.reduce((sum, item) => sum + item.sceneCount, 0),
      layers: stats.reduce((sum, item) => sum + item.layerCount, 0),
    }
  }, [records])

  return (
    <div className="min-h-screen">
      <SiteHeader
        active="library"
        actions={
          <Link href="/studio/tpl-command-center" className="btn-primary">
            进入工作台
          </Link>
        }
      />

      <main className="mx-auto max-w-[1400px] px-6 pb-20">
        <section className="panel mt-6 flex flex-col gap-6 p-8 lg:flex-row lg:items-center">
          <div className="flex-1">
            <h1 className="text-3xl font-semibold tracking-wide text-gray-900">
              大屏可视化模板工程
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500">
              可复用 · 多场景切换 · 快速交付。一套 schema 同时驱动「低代码平台版」在线渲染与「自研代码版」代码导出，
              覆盖视觉规范、组件复用、数据配置、自适应、联动交互与三维扩展能力。
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs text-gray-600">
              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-blue-600">
                模板 {totals.templates}
              </span>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1">
                场景 {totals.scenes}
              </span>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1">
                图层 {totals.layers}
              </span>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1">
                组件 {widgetRegistry.length}
              </span>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1">
                主题 {listThemes().length}
              </span>
            </div>
          </div>

          <div className="grid w-full max-w-md gap-3 lg:w-96">
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <div className="text-xs font-medium uppercase tracking-widest text-blue-600">低代码平台版</div>
              <p className="mt-2 text-sm text-gray-600">
                在可视化编辑器里选模板、调图层、配数据源、加联动，实时预览后发布。
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <div className="text-xs font-medium uppercase tracking-widest text-blue-600">自研代码版</div>
              <p className="mt-2 text-sm text-gray-600">
                一键导出 Vite + React 工程，开发直接接管代码，视觉与组件仍由公共包统一维护。
              </p>
            </div>
          </div>
        </section>

        <section className="mt-8 flex items-center gap-2">
          {scenarios.map((item) => (
            <button
              key={item.key}
              onClick={() => setScenario(item.key)}
              className={`tab ${scenario === item.key ? 'tab-active' : ''}`}
            >
              {item.label}
              <span className="ml-1 text-xs text-gray-400">{item.count}</span>
            </button>
          ))}
        </section>

        <section className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((record) => {
            const template = getTemplate(record.schema.id)
            const stats = getScreenStats(record.schema)
            const cover = template?.cover ?? (['#0b2a5b', '#3ddcff'] as [string, string])
            return (
              <article key={record.schema.id} className="panel overflow-hidden">
                <div
                  className="relative h-36"
                  style={{ background: `linear-gradient(135deg, ${cover[0]} 0%, ${cover[1]} 100%)` }}
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.25),transparent_60%)]" />
                  <div className="absolute left-4 top-4 rounded bg-black/30 px-2 py-0.5 text-[11px] text-white/90">
                    {record.schema.scenario}
                  </div>
                  {record.source === 'local' ? (
                    <div className="absolute right-4 top-4 rounded bg-amber-400/95 px-2 py-0.5 text-[11px] text-amber-950">
                      本地草稿
                    </div>
                  ) : null}
                  <div className="absolute bottom-4 left-4 text-lg font-semibold text-white drop-shadow">
                    {record.schema.name}
                  </div>
                </div>

                <div className="p-4">
                  <p className="line-clamp-2 min-h-[40px] text-sm text-gray-500">
                    {record.schema.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {record.schema.tags?.map((tag) => (
                      <span key={tag} className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
                    <span>
                      {stats.sceneCount} 场景 · {stats.layerCount} 图层 · {stats.interactionCount} 联动
                    </span>
                    <span>{record.schema.viewport.designWidth}×{record.schema.viewport.designHeight}</span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link href={`/preview/${record.schema.id}`} className="btn flex-1">
                      预览
                    </Link>
                    <Link href={`/studio/${record.schema.id}`} className="btn flex-1">
                      编辑
                    </Link>
                    <Link href={`/export/${record.schema.id}`} className="btn flex-1">
                      导出代码
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </section>

        <section className="mt-12">
          <h2 className="text-sm font-medium uppercase tracking-widest text-gray-400">工程能力底座</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <div key={item.title} className="panel p-5">
                <div className="text-sm font-medium text-gray-800">{item.title}</div>
                <p className="mt-2 text-xs leading-5 text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
