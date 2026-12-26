'use client'

import { useEffect, useState } from 'react'
import type { ScreenSchema } from '@ai-lowcode/screen-core'
import { fetchRemoteVersions, restoreRemoteVersionFor } from '@/lib/repository'
import type { RemoteScreenVersion } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

export interface VersionHistoryModalProps {
  open: boolean
  screenId: string
  onClose: () => void
  onRestored: (schema: ScreenSchema) => void
}

/** 云端版本历史：列出保存快照，支持恢复到指定版本 */
export function VersionHistoryModal({ open, screenId, onClose, onRestored }: VersionHistoryModalProps) {
  const token = useAuthStore((state) => state.token)
  const [versions, setVersions] = useState<RemoteScreenVersion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [restoringId, setRestoringId] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (!token) {
      setVersions([])
      setError('')
      return
    }
    let cancelled = false
    setLoading(true)
    setError('')
    fetchRemoteVersions(screenId)
      .then((list) => {
        if (!cancelled) setVersions(list)
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : '版本历史加载失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, screenId, token])

  if (!open) return null

  const handleRestore = async (version: RemoteScreenVersion) => {
    if (!window.confirm(`确定恢复到 v${version.version}？当前草稿会被覆盖，并生成一条恢复记录。`)) {
      return
    }
    setRestoringId(version.id)
    setError('')
    try {
      const detail = await restoreRemoteVersionFor(screenId, version.id)
      onRestored(detail.schema)
      onClose()
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : '版本恢复失败')
    } finally {
      setRestoringId(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
      <div className="panel flex max-h-[70vh] w-full max-w-[560px] flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-800">版本历史</h3>
            <p className="mt-0.5 text-[11px] text-gray-400">
              每次「保存草稿」同步云端都会生成一个版本快照，可随时恢复
            </p>
          </div>
          <button className="text-xs text-gray-400 hover:text-gray-700" onClick={onClose}>
            关闭
          </button>
        </header>

        <div className="flex-1 overflow-auto p-4">
          {!token ? (
            <p className="text-xs text-gray-500">请先在右上角登录后端服务，再查看云端版本历史。</p>
          ) : loading ? (
            <p className="text-xs text-gray-400">正在加载版本历史…</p>
          ) : error ? (
            <p className="text-xs text-red-500">{error}</p>
          ) : versions.length === 0 ? (
            <p className="text-xs leading-5 text-gray-500">
              当前草稿尚未同步到云端。点击顶部「保存草稿」会自动创建云端草稿并生成 v1 版本。
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="flex items-center gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2"
                >
                  <span className="shrink-0 rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                    v{version.version}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs text-gray-700">{version.note || '保存版本'}</div>
                    <div className="mt-0.5 text-[11px] text-gray-400">
                      {formatTime(version.createdAt)}
                    </div>
                  </div>
                  <button
                    className="btn shrink-0 text-xs"
                    disabled={restoringId !== null}
                    onClick={() => void handleRestore(version)}
                  >
                    {restoringId === version.id ? '恢复中…' : '恢复此版本'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function formatTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('zh-CN', { hour12: false })
}
