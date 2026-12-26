'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { DEFAULT_SERVER_URL } from '@/lib/api'

/** 登录 / 注册入口：连接 nest-server 鉴权，登录后可云端保存草稿、查看版本、走数据网关 */
export function AuthMenu() {
  const hydrate = useAuthStore((state) => state.hydrate)
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)
  const serverUrl = useAuthStore((state) => state.serverUrl)
  const setServerUrl = useAuthStore((state) => state.setServerUrl)
  const login = useAuthStore((state) => state.login)
  const register = useAuthStore((state) => state.register)
  const logout = useAuthStore((state) => state.logout)

  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [server, setServer] = useState(DEFAULT_SERVER_URL)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    hydrate()
  }, [hydrate])

  const openModal = () => {
    setServer(serverUrl || DEFAULT_SERVER_URL)
    setError('')
    setOpen(true)
  }

  const handleSubmit = async () => {
    if (!server.trim()) {
      setError('请填写后端服务地址')
      return
    }
    if (!username.trim() || !password) {
      setError('请填写用户名和密码')
      return
    }
    if (mode === 'register' && !email.trim()) {
      setError('注册需要填写邮箱')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      setServerUrl(server)
      if (mode === 'register') {
        await register(username.trim(), password, email.trim())
      } else {
        await login(username.trim(), password)
      }
      setOpen(false)
      setPassword('')
      setEmail('')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '操作失败')
    } finally {
      setSubmitting(false)
    }
  }

  if (token && user) {
    return (
      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xs text-gray-500">
        <span className="rounded-full bg-blue-50 px-2 py-1 text-blue-600">{user.username}</span>
        <button className="text-gray-400 hover:text-gray-700" onClick={logout}>
          退出
        </button>
      </div>
    )
  }

  return (
    <>
      <button className="btn shrink-0 whitespace-nowrap" onClick={openModal}>
        登录 / 注册
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
          <div className="panel w-full max-w-[380px] p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-800">连接后端服务</h3>
              <button className="text-xs text-gray-400 hover:text-gray-700" onClick={() => setOpen(false)}>
                关闭
              </button>
            </div>

            <div className="mt-3 flex gap-1 rounded-md border border-gray-200 p-1">
              <button
                className={`tab flex-1 text-xs ${mode === 'login' ? 'tab-active' : ''}`}
                onClick={() => setMode('login')}
              >
                登录
              </button>
              <button
                className={`tab flex-1 text-xs ${mode === 'register' ? 'tab-active' : ''}`}
                onClick={() => setMode('register')}
              >
                注册
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-gray-500">服务地址（nest-server）</span>
                <input
                  className="field"
                  value={server}
                  placeholder={DEFAULT_SERVER_URL}
                  onChange={(event) => setServer(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-gray-500">用户名</span>
                <input
                  className="field"
                  value={username}
                  autoComplete="username"
                  onChange={(event) => setUsername(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-gray-500">密码</span>
                <input
                  className="field"
                  type="password"
                  value={password}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              {mode === 'register' ? (
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-gray-500">邮箱</span>
                  <input
                    className="field"
                    type="email"
                    value={email}
                    autoComplete="email"
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
              ) : null}

              {error ? <p className="text-xs text-red-500">{error}</p> : null}

              <button
                className="btn-primary w-full"
                disabled={submitting}
                onClick={() => void handleSubmit()}
              >
                {submitting ? '处理中…' : mode === 'login' ? '登录' : '注册并登录'}
              </button>
              <p className="text-[11px] leading-5 text-gray-400">
                登录后可把草稿保存到后端并查看版本历史；HTTP 数据源可经后端网关转发，WebSocket 数据源可订阅网关频道。
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
