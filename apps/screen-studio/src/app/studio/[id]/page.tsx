'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { listThemes } from '@ai-lowcode/screen-core'
import type { ScaleMode } from '@ai-lowcode/screen-core'
import { AuthMenu } from '@/components/AuthMenu'
import { DataSourceManagerModal } from '@/components/DataSourceManagerModal'
import { InspectorPanel } from '@/components/InspectorPanel'
import { LayerTree } from '@/components/LayerTree'
import { StudioCanvas } from '@/components/StudioCanvas'
import { VersionHistoryModal } from '@/components/VersionHistoryModal'
import { WidgetPalette } from '@/components/WidgetPalette'
import { getScreen, pushScreenToRemote, resetScreen, saveScreen } from '@/lib/repository'
import { useAuthStore } from '@/store/authStore'
import { useStudioStore } from '@/store/studioStore'

const SCALE_MODES: Array<{ value: ScaleMode; label: string }> = [
  { value: 'fit', label: '等比全览 fit' },
  { value: 'cover', label: '等比铺满 cover' },
  { value: 'width', label: '宽度对齐' },
  { value: 'height', label: '高度对齐' },
  { value: 'stretch', label: '拉伸 stretch' },
]

export default function StudioPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id

  const screen = useStudioStore((state) => state.screen)
  const dirty = useStudioStore((state) => state.dirty)
  const activeSceneId = useStudioStore((state) => state.activeSceneId)
  const hydrate = useStudioStore((state) => state.hydrate)
  const selectScene = useStudioStore((state) => state.selectScene)
  const renameScreen = useStudioStore((state) => state.renameScreen)
  const setTheme = useStudioStore((state) => state.setTheme)
  const setScaleMode = useStudioStore((state) => state.setScaleMode)
  const markSaved = useStudioStore((state) => state.markSaved)
  const openDataSourceModal = useStudioStore((state) => state.openDataSourceModal)
  const hydrateAuth = useAuthStore((state) => state.hydrate)

  const [ready, setReady] = useState(false)
  const [leftTab, setLeftTab] = useState<'widgets' | 'layers'>('widgets')
  const [tip, setTip] = useState('')
  const [saving, setSaving] = useState(false)
  const [versionOpen, setVersionOpen] = useState(false)

  useEffect(() => {
    hydrateAuth()
  }, [hydrateAuth])

  useEffect(() => {
    if (!id) return
    const found = getScreen(id)
    if (found) {
      hydrate(found)
      setReady(true)
    }
  }, [id, hydrate])

  const showTip = (message: string) => {
    setTip(message)
    window.setTimeout(() => setTip(''), 3000)
  }

  const handleSave = async () => {
    const current = useStudioStore.getState().screen
    saveScreen(current)
    markSaved()

    if (!useAuthStore.getState().token) {
      showTip('已保存为本地草稿（登录后可同步云端）')
      return
    }

    setSaving(true)
    try {
      const detail = await pushScreenToRemote(current, '编辑器保存')
      showTip(`已同步云端 · v${detail.version}`)
    } catch (error) {
      showTip(`本地已保存，云端同步失败：${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    if (!id) return
    resetScreen(id)
    const found = getScreen(id)
    if (found) hydrate(found)
    showTip('已还原模板初始状态')
  }

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-gray-400">
        正在加载大屏数据…
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-3 overflow-x-auto border-b border-gray-200 bg-white px-4">
        <Link href="/" className="shrink-0 whitespace-nowrap text-sm text-gray-600 hover:text-gray-900">
          ← 模板库
        </Link>

        <input
          className="field max-w-[220px] shrink-0"
          value={screen.name}
          onChange={(event) => renameScreen(event.target.value)}
        />

        <div className="flex shrink-0 items-center gap-1 rounded-md border border-gray-200 p-1">
          {screen.scenes.map((scene) => (
            <button
              key={scene.id}
              onClick={() => selectScene(scene.id)}
              className={`tab whitespace-nowrap text-xs ${activeSceneId === scene.id ? 'tab-active' : ''}`}
            >
              {scene.name}
            </button>
          ))}
        </div>

        <select
          className="field w-[132px] shrink-0"
          value={screen.theme}
          onChange={(event) => setTheme(event.target.value)}
        >
          {listThemes().map((theme) => (
            <option key={theme.key} value={theme.key}>
              主题 · {theme.name}
            </option>
          ))}
        </select>

        <select
          className="field w-[150px] shrink-0"
          value={screen.viewport.scaleMode}
          onChange={(event) => setScaleMode(event.target.value as ScaleMode)}
        >
          {SCALE_MODES.map((mode) => (
            <option key={mode.value} value={mode.value}>
              自适应 · {mode.label}
            </option>
          ))}
        </select>

        <span className="shrink-0 whitespace-nowrap text-xs text-gray-400">{dirty ? '未保存' : '已同步'}</span>
        {tip ? <span className="shrink-0 whitespace-nowrap text-xs text-blue-600">{tip}</span> : null}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <AuthMenu />
          <button className="btn whitespace-nowrap" onClick={openDataSourceModal}>
            数据源
          </button>
          <button className="btn whitespace-nowrap" onClick={() => setVersionOpen(true)}>
            版本
          </button>
          <button className="btn whitespace-nowrap" onClick={handleReset}>
            还原模板
          </button>
          <button className="btn whitespace-nowrap" disabled={saving} onClick={() => void handleSave()}>
            {saving ? '保存中…' : '保存草稿'}
          </button>
          <Link href={`/preview/${screen.id}`} className="btn whitespace-nowrap">
            预览
          </Link>
          <Link href={`/export/${screen.id}`} className="btn-primary whitespace-nowrap">
            导出代码
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[248px] shrink-0 flex-col border-r border-gray-200 bg-white">
          <div className="flex gap-1 border-b border-gray-200 p-2">
            <button
              onClick={() => setLeftTab('widgets')}
              className={`tab flex-1 text-xs ${leftTab === 'widgets' ? 'tab-active' : ''}`}
            >
              组件库
            </button>
            <button
              onClick={() => setLeftTab('layers')}
              className={`tab flex-1 text-xs ${leftTab === 'layers' ? 'tab-active' : ''}`}
            >
              图层树
            </button>
          </div>
          <div className="flex-1 overflow-auto">
            {leftTab === 'widgets' ? <WidgetPalette /> : <LayerTree />}
          </div>
        </aside>

        <StudioCanvas />

        <InspectorPanel />
      </div>

      <DataSourceManagerModal />
      <VersionHistoryModal
        open={versionOpen}
        screenId={screen.id}
        onClose={() => setVersionOpen(false)}
        onRestored={(schema) => {
          hydrate(schema)
          markSaved()
          showTip('已恢复到所选版本')
        }}
      />
    </div>
  )
}
