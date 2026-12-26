import { configureScreenGateway } from '@ai-lowcode/screen-core'
import type { ScreenSchema } from '@ai-lowcode/screen-core'

const SERVER_KEY = 'screen-studio:server:v1'
const TOKEN_KEY = 'screen-studio:token:v1'
const USER_KEY = 'screen-studio:user:v1'

export const DEFAULT_SERVER_URL =
  process.env.NEXT_PUBLIC_SCREEN_SERVER_URL || 'http://localhost:3002'

export interface AuthUser {
  id: number
  username: string
  email?: string
  role?: string
  avatar?: string
}

export interface LoginResult {
  access_token: string
  user: AuthUser
}

export interface ApiEnvelope<T> {
  code: number
  msg: string
  data: T
}

export interface RemoteScreenSummary {
  id: string
  schemaId?: string
  name: string
  description?: string
  scenario: string
  version: number
  ownerId: number
  createdAt: string
  updatedAt: string
}

export interface RemoteScreenDetail extends RemoteScreenSummary {
  schema: ScreenSchema
}

export interface RemoteScreenVersion {
  id: string
  screenId: string
  version: number
  note?: string
  createdBy?: number
  createdAt: string
}

export interface RemoteScreenVersionDetail extends RemoteScreenVersion {
  schema: ScreenSchema
}

function readStorage(key: string): string {
  if (typeof window === 'undefined') return ''
  return window.localStorage.getItem(key) ?? ''
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(key, value)
}

export function getServerUrl(): string {
  return (readStorage(SERVER_KEY) || DEFAULT_SERVER_URL).replace(/\/$/, '')
}

export function setServerUrl(url: string): void {
  writeStorage(SERVER_KEY, url.trim().replace(/\/$/, ''))
}

export function getToken(): string {
  return readStorage(TOKEN_KEY)
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = readStorage(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

export function saveAuth(result: LoginResult): void {
  writeStorage(TOKEN_KEY, result.access_token)
  writeStorage(USER_KEY, JSON.stringify(result.user))
}

export function clearAuth(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
}

/** 把当前登录态同步给 screen-core 数据网关（http viaGateway / websocket 网关订阅） */
export function syncGateway(): void {
  configureScreenGateway({ baseUrl: getServerUrl(), token: getToken() || undefined })
}

/** 统一请求：拼接服务地址、附带 JWT、解包 { code, msg, data } */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string> | undefined) ?? {}),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`${getServerUrl()}${path}`, { ...init, headers })
  } catch {
    throw new Error('无法连接后端服务，请检查服务地址与启动状态')
  }

  const json = (await response.json().catch(() => null)) as ApiEnvelope<T> | null
  if (!response.ok || !json || json.code !== 200) {
    throw new Error(json?.msg || `请求失败：${response.status}`)
  }
  return json.data
}

export function login(username: string, password: string): Promise<LoginResult> {
  return apiFetch<LoginResult>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function register(username: string, password: string, email: string): Promise<AuthUser> {
  return apiFetch<AuthUser>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password, email }),
  })
}

export function listRemoteScreens(): Promise<RemoteScreenSummary[]> {
  return apiFetch<RemoteScreenSummary[]>('/api/screens')
}

export function createRemoteScreen(
  schema: ScreenSchema,
  note?: string
): Promise<RemoteScreenDetail> {
  return apiFetch<RemoteScreenDetail>('/api/screens', {
    method: 'POST',
    body: JSON.stringify({ schema, note }),
  })
}

export function updateRemoteScreen(
  id: string,
  schema: ScreenSchema,
  note?: string
): Promise<RemoteScreenDetail> {
  return apiFetch<RemoteScreenDetail>(`/api/screens/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ schema, note }),
  })
}

export function listRemoteVersions(screenId: string): Promise<RemoteScreenVersion[]> {
  return apiFetch<RemoteScreenVersion[]>(`/api/screens/${screenId}/versions`)
}

export function getRemoteVersion(
  screenId: string,
  versionId: string
): Promise<RemoteScreenVersionDetail> {
  return apiFetch<RemoteScreenVersionDetail>(`/api/screens/${screenId}/versions/${versionId}`)
}

export function restoreRemoteVersion(
  screenId: string,
  versionId: string
): Promise<RemoteScreenDetail> {
  return apiFetch<RemoteScreenDetail>(`/api/screens/${screenId}/versions/${versionId}/restore`, {
    method: 'POST',
    body: JSON.stringify({}),
  })
}
