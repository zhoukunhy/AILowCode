import type { ScreenSchema } from '@ai-lowcode/screen-core'
import { normalizeScreen, screenTemplates } from '@ai-lowcode/screen-core'
import {
  createRemoteScreen,
  listRemoteVersions,
  restoreRemoteVersion,
  updateRemoteScreen,
} from '@/lib/api'
import type { RemoteScreenDetail, RemoteScreenVersion } from '@/lib/api'

const STORAGE_KEY = 'screen-studio:screens:v1'
const REMOTE_MAP_KEY = 'screen-studio:remote-map:v1'

export interface ScreenRecord {
  schema: ScreenSchema
  source: 'builtin' | 'local'
  updatedAt?: string
}

function readLocalMap(): Record<string, ScreenSchema> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ScreenSchema>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeLocalMap(map: Record<string, ScreenSchema>): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
}

function readRemoteMap(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(REMOTE_MAP_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, string>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeRemoteMap(map: Record<string, string>): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(REMOTE_MAP_KEY, JSON.stringify(map))
}

/** 内置模板 + 本地草稿合并：本地草稿按 id 覆盖内置模板，实现「基于模板创建」 */
export function listScreens(): ScreenRecord[] {
  const localMap = readLocalMap()
  const builtinRecords: ScreenRecord[] = screenTemplates.map((template) => {
    const local = localMap[template.schema.id]
    return {
      schema: normalizeScreen(local ?? template.schema),
      source: local ? 'local' : 'builtin',
      updatedAt: local?.updatedAt,
    }
  })

  const builtinIds = new Set(builtinRecords.map((record) => record.schema.id))
  const extraLocalRecords: ScreenRecord[] = Object.values(localMap)
    .filter((schema) => !builtinIds.has(schema.id))
    .map((schema) => ({ schema: normalizeScreen(schema), source: 'local', updatedAt: schema.updatedAt }))

  return [...builtinRecords, ...extraLocalRecords]
}

export function getScreen(id: string): ScreenSchema | undefined {
  const record = listScreens().find((item) => item.schema.id === id)
  return record?.schema
}

export function saveScreen(schema: ScreenSchema): void {
  const map = readLocalMap()
  map[schema.id] = { ...schema, updatedAt: new Date().toISOString() }
  writeLocalMap(map)
}

/** 还原成内置模板（清除本地草稿） */
export function resetScreen(id: string): void {
  const map = readLocalMap()
  delete map[id]
  writeLocalMap(map)
}

export function isLocalScreen(id: string): boolean {
  return Boolean(readLocalMap()[id])
}

/** 本地 schema.id -> 后端大屏 uuid 的映射（后端按用户隔离，本地 id 仅在前端使用） */
export function getRemoteScreenId(localId: string): string | undefined {
  return readRemoteMap()[localId]
}

export function clearRemoteMap(): void {
  writeRemoteMap({})
}

/**
 * 保存草稿到后端：首次创建云端草稿（v1），之后更新（版本号 +1 并生成快照）
 * 远端记录已不存在时自动重新创建
 */
export async function pushScreenToRemote(
  schema: ScreenSchema,
  note?: string
): Promise<RemoteScreenDetail> {
  const remoteId = getRemoteScreenId(schema.id)
  if (remoteId) {
    try {
      return await updateRemoteScreen(remoteId, schema, note)
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('不存在')) {
        throw error
      }
      const map = readRemoteMap()
      delete map[schema.id]
      writeRemoteMap(map)
    }
  }

  const created = await createRemoteScreen(schema, note)
  const map = readRemoteMap()
  map[schema.id] = created.id
  writeRemoteMap(map)
  return created
}

/** 拉取云端版本历史；未同步过返回空数组 */
export async function fetchRemoteVersions(localId: string): Promise<RemoteScreenVersion[]> {
  const remoteId = getRemoteScreenId(localId)
  if (!remoteId) return []
  return listRemoteVersions(remoteId)
}

/** 恢复云端指定版本：后端覆盖草稿并生成恢复快照，本地同步写入草稿 */
export async function restoreRemoteVersionFor(
  localId: string,
  versionId: string
): Promise<RemoteScreenDetail> {
  const remoteId = getRemoteScreenId(localId)
  if (!remoteId) {
    throw new Error('当前草稿尚未同步到云端')
  }
  const detail = await restoreRemoteVersion(remoteId, versionId)
  if (detail.schema) {
    saveScreen(detail.schema)
  }
  return detail
}
