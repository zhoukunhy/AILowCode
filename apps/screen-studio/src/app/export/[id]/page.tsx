'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { generateSceneTsx, generateStandaloneProject } from '@ai-lowcode/screen-core'
import type { GeneratedFile, ScreenSchema } from '@ai-lowcode/screen-core'
import { SiteHeader } from '@/components/SiteHeader'
import { getScreen } from '@/lib/repository'

export default function ExportPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id

  const [screen, setScreen] = useState<ScreenSchema | null>(null)
  const [sceneId, setSceneId] = useState('')
  const [activePath, setActivePath] = useState('')
  const [tip, setTip] = useState('')

  useEffect(() => {
    if (!id) return
    const found = getScreen(id)
    if (found) {
      setScreen(found)
      setSceneId(found.defaultSceneId)
    }
  }, [id])

  const files = useMemo<GeneratedFile[]>(() => {
    if (!screen) return []
    const targetSceneId = sceneId || screen.defaultSceneId
    return [
      ...generateStandaloneProject(screen),
      {
        path: `src/scenes/${targetSceneId}.tsx`,
        content: generateSceneTsx(screen, targetSceneId),
      },
    ]
  }, [screen, sceneId])

  useEffect(() => {
    if (files.length === 0) return
    if (!files.some((file) => file.path === activePath)) {
      setActivePath(files[0].path)
    }
  }, [files, activePath])

  const activeFile = files.find((file) => file.path === activePath)

  const handleCopy = async () => {
    if (!activeFile) return
    await navigator.clipboard.writeText(activeFile.content)
    setTip('已复制到剪贴板')
    window.setTimeout(() => setTip(''), 1800)
  }

  const handleDownload = () => {
    if (!activeFile) return
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = activeFile.path.split('/').pop() ?? 'file.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  if (!screen) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-gray-400">
        正在生成交付工程…
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <SiteHeader
        active="export"
        actions={
          <>
            <Link href={`/studio/${screen.id}`} className="btn">
              返回编辑
            </Link>
            <Link href={`/preview/${screen.id}`} className="btn">
              预览大屏
            </Link>
          </>
        }
      />

      <main className="mx-auto max-w-[1400px] px-6 py-6">
        <div className="panel flex flex-wrap items-center gap-4 p-4">
          <div className="flex-1">
            <h1 className="text-lg font-medium text-gray-900">自研代码版交付</h1>
            <p className="mt-1 text-xs leading-5 text-gray-500">
              由当前 schema 生成可独立运行的 Vite + React 工程，开发者接管代码后仍复用统一视觉规范、
              组件与数据层；低代码平台版继续在线配置，两条路线共用同一份 schema。
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-500">
            场景文件
            <select className="field w-40" value={sceneId} onChange={(event) => setSceneId(event.target.value)}>
              {screen.scenes.map((scene) => (
                <option key={scene.id} value={scene.id}>
                  {scene.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr]">
          <aside className="panel max-h-[70vh] overflow-auto p-2">
            <div className="px-2 py-1 text-[11px] uppercase tracking-widest text-gray-400">
              工程文件 {files.length}
            </div>
            {files.map((file) => (
              <button
                key={file.path}
                onClick={() => setActivePath(file.path)}
                className={`block w-full truncate rounded px-2 py-1.5 text-left text-xs transition ${
                  file.path === activePath
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
                title={file.path}
              >
                {file.path}
              </button>
            ))}
          </aside>

          <section className="panel flex max-h-[70vh] flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-2">
              <span className="text-xs text-gray-600">{activeFile?.path}</span>
              <div className="ml-auto flex items-center gap-2">
                {tip ? <span className="text-[11px] text-blue-600">{tip}</span> : null}
                <button className="btn text-xs" onClick={handleCopy}>
                  复制
                </button>
                <button className="btn text-xs" onClick={handleDownload}>
                  下载文件
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto bg-gray-50 p-4 text-[12px] leading-5 text-gray-700">
              <code>{activeFile?.content}</code>
            </pre>
          </section>
        </div>
      </main>
    </div>
  )
}
