'use client'

import { create } from 'zustand'
import {
  clearAuth,
  getServerUrl,
  getStoredUser,
  getToken,
  login as apiLogin,
  register as apiRegister,
  saveAuth,
  setServerUrl as persistServerUrl,
  syncGateway,
} from '@/lib/api'
import type { AuthUser } from '@/lib/api'
import { clearRemoteMap } from '@/lib/repository'

interface AuthState {
  serverUrl: string
  token: string
  user: AuthUser | null
  hydrated: boolean
  hydrate: () => void
  setServerUrl: (url: string) => void
  login: (username: string, password: string) => Promise<void>
  register: (username: string, password: string, email: string) => Promise<void>
  logout: () => void
}

/** 登录态：token / 用户信息持久化在 localStorage，并同步给数据网关配置 */
export const useAuthStore = create<AuthState>((set, get) => ({
  serverUrl: '',
  token: '',
  user: null,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return
    set({
      serverUrl: getServerUrl(),
      token: getToken(),
      user: getStoredUser(),
      hydrated: true,
    })
    syncGateway()
  },

  setServerUrl: (url) => {
    persistServerUrl(url)
    set({ serverUrl: getServerUrl() })
    syncGateway()
  },

  login: async (username, password) => {
    const result = await apiLogin(username, password)
    saveAuth(result)
    set({ token: result.access_token, user: result.user })
    syncGateway()
  },

  register: async (username, password, email) => {
    await apiRegister(username, password, email)
    const result = await apiLogin(username, password)
    saveAuth(result)
    set({ token: result.access_token, user: result.user })
    syncGateway()
  },

  logout: () => {
    clearAuth()
    clearRemoteMap()
    set({ token: '', user: null })
    syncGateway()
  },
}))
