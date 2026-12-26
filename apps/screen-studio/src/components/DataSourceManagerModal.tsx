'use client'

import { useState } from 'react'
import { DataSourceManager, createId } from '@ai-lowcode/screen-core'
import type { DataSourceConfig, DataSourceType, LayerDataBinding } from '@ai-lowcode/screen-core'
import { useActiveScene, useStudioStore } from '@/store/studioStore'
import { syncGateway } from '@/lib/api'

const TYPE_OPTIONS: Array<{ value: DataSourceType; label: string; desc: string }> = [
  { value: 'static', label: '静态数据', desc: '直接把配置里的数组作为数据源，适合演示与固定内容' },
  { value: 'mock', label: 'Mock 模拟', desc: '按分类 / 系列生成稳定的演示数据' },
  { value: 'http', label: 'HTTP 接口', desc: 'REST 拉取，开启网关转发后由 nest-server 代发请求' },
  {
    value: 'websocket',
    label: 'WebSocket 实时',
    desc: '长连接推送，可直连 ws 地址或经 nest-server 网关订阅频道',
  },
]

const TYPE_LABEL: Record<string, string> = {
  static: '静态数据',
  mock: 'Mock 模拟',
  http: 'HTTP 接口',
  websocket: 'WebSocket 实时',
}

const DEFAULT_CONFIGS: Record<DataSourceType, Record<string, unknown>> = {
  static: { data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }] },
  mock: {
    categories: ['杭州', '宁波', '温州', '绍兴', '嘉兴', '金华'],
    series: [''],
    min: 20,
    max: 100,
    precision: 0,
  },
  http: { url: '', method: 'GET', dataPath: '', viaGateway: false, params: {}, headers: {} },
  websocket: {
    channel: 'demo-channel',
    url: '',
    viaGateway: true,
    interval: 2000,
    mock: true,
    dataPath: '',
  },
}

interface TestResult {
  ok: boolean
  message: string
  preview?: string
}

/** 场景级数据源管理：增删改 + 按类型配置 + 测试连接预览 */
export function DataSourceManagerModal() {
  const open = useStudioStore((state) => state.dataSourceModalOpen)
  const close = useStudioStore((state) => state.closeDataSourceModal)
  const addDataSource = useStudioStore((state) => state.addDataSource)
  const updateDataSource = useStudioStore((state) => state.updateDataSource)
  const removeDataSource = useStudioStore((state) => state.removeDataSource)
  const scene = useActiveScene()

  const [newType, setNewType] = useState<DataSourceType>('http')
  const [draft, setDraft] = useState<DataSourceConfig | null>(null)
  const [staticText, setStaticText] = useState('[]')
  const [paramsText, setParamsText] = useState('{}')
  const [headersText, setHeadersText] = useState('{}')
  const [error, setError] = useState('')
  const [savedTip, setSavedTip] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestResult | null>(null)

  if (!open) return null

  const applyDraft = (source: DataSourceConfig) => {
    setDraft(source)
    setStaticText(JSON.stringify(source.config.data ?? [], null, 2))
    setParamsText(JSON.stringify(source.config.params ?? {}, null, 2))
    setHeadersText(JSON.stringify(source.config.headers ?? {}, null, 2))
    setError('')
    setTestResult(null)
    setSavedTip('')
  }

  const startCreate = (type: DataSourceType) => {
    const label = TYPE_LABEL[type] ?? type
    applyDraft({
      id: createId('ds'),
      name: `${label} ${scene.dataSources.length + 1}`,
      type,
      enabled: true,
      config: { ...DEFAULT_CONFIGS[type] },
    })
  }

  const startEdit = (source: DataSourceConfig) => {
    applyDraft({ ...source, config: { ...source.config } })
  }

  const updateConfig = (key: string, value: unknown) => {
    setDraft((prev) => (prev ? { ...prev, config: { ...prev.config, [key]: value } } : prev))
  }

  const changeType = (type: DataSourceType) => {
    setDraft((prev) =>
      prev
        ? { ...prev, type, config: { ...DEFAULT_CONFIGS[type] } }
        : prev
    )
    const config = DEFAULT_CONFIGS[type]
    setStaticText(JSON.stringify(config.data ?? [], null, 2))
    setParamsText(JSON.stringify(config.params ?? {}, null, 2))
    setHeadersText(JSON.stringify(config.headers ?? {}, null, 2))
    setError('')
    setTestResult(null)
  }

  const parseJson = (text: string, fallback: unknown, label: string): unknown => {
    try {
      return JSON.parse(text.trim() || JSON.stringify(fallback))
    } catch {
      throw new Error(`${label} 不是合法的 JSON`)
    }
  }

  const buildDraft = (): DataSourceConfig => {
    if (!draft) throw new Error('请先选择或新增数据源')
    if (!draft.name.trim()) throw new Error('请填写数据源名称')
    const config = { ...draft.config }

    if (draft.type === 'static') {
      const parsed = parseJson(staticText, [], '静态数据')
      if (!Array.isArray(parsed)) throw new Error('静态数据需为 JSON 数组')
      config.data = parsed
    }
    if (draft.type === 'http') {
      if (!config.url) throw new Error('请填写接口 url')
      config.params = parseJson(paramsText, {}, '请求参数')
      config.headers = parseJson(headersText, {}, '请求头')
    }
    if (draft.type === 'websocket') {
      if (!config.url && !config.channel) throw new Error('请填写直连 url 或网关频道 channel')
    }

    return { ...draft, name: draft.name.trim(), config }
  }

  const handleSave = () => {
    try {
      const source = buildDraft()
      const exists = scene.dataSources.some((item) => item.id === source.id)
      if (exists) {
        updateDataSource(source.id, source)
      } else {
        addDataSource(source)
      }
      setDraft(source)
      setError('')
      setSavedTip('已保存到当前场景')
      window.setTimeout(() => setSavedTip(''), 2000)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存失败')
    }
  }

  const handleDelete = (sourceId: string) => {
    removeDataSource(sourceId)
    if (draft?.id === sourceId) {
      setDraft(null)
      setError('')
      setTestResult(null)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setError('')
    setTestResult(null)
    try {
      const source = buildDraft()
      syncGateway()
      const manager = new DataSourceManager()
      const binding: LayerDataBinding = { mode: 'query', sourceId: source.id }
      const ctx = { screenId: 'studio', sceneId: scene.id, params: {} }

      if (manager.supportsStream(source)) {
        await new Promise<void>((resolve, reject) => {
          let unsubscribe: () => void = () => {}
          const timer = window.setTimeout(() => {
            unsubscribe()
            reject(new Error('等待推送超时（5s），请检查频道、网关地址与登录状态'))
          }, 5000)
          unsubscribe = manager.subscribe(source, binding, ctx, {
            onData: (result) => {
              window.clearTimeout(timer)
              unsubscribe()
              setTestResult({
                ok: true,
                message: `连接成功，收到 ${result.data.length} 条推送数据`,
                preview: JSON.stringify(result.data.slice(0, 5), null, 2),
              })
              resolve()
            },
            onError: (subscribeError) => {
              window.clearTimeout(timer)
              unsubscribe()
              reject(subscribeError)
            },
          })
        })
      } else {
        const result = await manager.request(source, binding, ctx)
        setTestResult({
          ok: true,
          message: `连接成功，返回 ${result.data.length} 条数据`,
          preview: JSON.stringify(result.data.slice(0, 5), null, 2),
        })
      }
    } catch (testError) {
      setTestResult({
        ok: false,
        message: testError instanceof Error ? testError.message : '测试失败',
      })
    } finally {
      setTesting(false)
    }
  }

  const config = draft?.config ?? {}

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
      <div className="panel flex h-[620px] w-full max-w-[920px] flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-800">数据源管理</h3>
            <p className="mt-0.5 text-[11px] text-gray-400">
              当前场景：{scene.name} · 数据源为场景级共享，图层在「数据」页签按 sourceId 绑定
            </p>
          </div>
          <button className="text-xs text-gray-400 hover:text-gray-700" onClick={close}>
            关闭
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          <aside className="flex w-64 shrink-0 flex-col border-r border-gray-200">
            <div className="flex flex-col gap-2 border-b border-gray-200 p-3">
              <select
                className="field text-xs"
                value={newType}
                onChange={(event) => setNewType(event.target.value as DataSourceType)}
              >
                {TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button className="btn-primary text-xs" onClick={() => startCreate(newType)}>
                + 新增数据源
              </button>
            </div>

            <div className="flex-1 overflow-auto">
              {scene.dataSources.length === 0 ? (
                <p className="p-3 text-xs text-gray-400">当前场景还没有数据源</p>
              ) : (
                scene.dataSources.map((source) => (
                  <div
                    key={source.id}
                    className={`flex items-center gap-2 border-b border-gray-100 px-3 py-2 ${
                      draft?.id === source.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <button className="min-w-0 flex-1 text-left" onClick={() => startEdit(source)}>
                      <div className="truncate text-xs text-gray-700">{source.name}</div>
                      <div className="text-[10px] text-gray-400">
                        {TYPE_LABEL[source.type] ?? source.type}
                        {source.enabled === false ? ' · 已停用' : ''}
                      </div>
                    </button>
                    <button
                      className="shrink-0 text-[11px] text-gray-400 hover:text-red-500"
                      onClick={() => handleDelete(source.id)}
                    >
                      删除
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            {!draft ? (
              <div className="flex flex-1 items-center justify-center text-xs text-gray-400">
                选择左侧数据源进行编辑，或点击「新增数据源」
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-auto p-4">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="数据源名称">
                      <input
                        className="field"
                        value={draft.name}
                        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                      />
                    </Field>
                    <Field label="类型">
                      <select
                        className="field"
                        value={draft.type}
                        onChange={(event) => changeType(event.target.value as DataSourceType)}
                      >
                        {TYPE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <p className="mt-2 text-[11px] text-gray-400">
                    {TYPE_OPTIONS.find((option) => option.value === draft.type)?.desc}
                  </p>

                  <div className="mt-4 flex flex-col gap-3">
                    {draft.type === 'static' ? (
                      <Field label="静态数据（JSON 数组）">
                        <textarea
                          className="field h-44 resize-y font-mono text-[11px] leading-5"
                          value={staticText}
                          onChange={(event) => setStaticText(event.target.value)}
                        />
                      </Field>
                    ) : null}

                    {draft.type === 'mock' ? (
                      <>
                        <Field label="分类（逗号分隔）">
                          <input
                            className="field"
                            value={toListText(config.categories)}
                            placeholder="杭州, 宁波, 温州"
                            onChange={(event) => updateConfig('categories', fromListText(event.target.value))}
                          />
                        </Field>
                        <Field label="系列（逗号分隔，留空为单系列）">
                          <input
                            className="field"
                            value={toListText(config.series)}
                            placeholder="线上, 线下"
                            onChange={(event) => updateConfig('series', fromListText(event.target.value))}
                          />
                        </Field>
                        <div className="grid grid-cols-3 gap-3">
                          <Field label="最小值">
                            <NumberInput
                              value={Number(config.min ?? 20)}
                              onChange={(value) => updateConfig('min', value)}
                            />
                          </Field>
                          <Field label="最大值">
                            <NumberInput
                              value={Number(config.max ?? 100)}
                              onChange={(value) => updateConfig('max', value)}
                            />
                          </Field>
                          <Field label="小数位">
                            <NumberInput
                              value={Number(config.precision ?? 0)}
                              onChange={(value) => updateConfig('precision', value)}
                            />
                          </Field>
                        </div>
                      </>
                    ) : null}

                    {draft.type === 'http' ? (
                      <>
                        <Field label="接口地址 url">
                          <input
                            className="field"
                            value={String(config.url ?? '')}
                            placeholder="https://api.example.com/data"
                            onChange={(event) => updateConfig('url', event.target.value)}
                          />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="请求方法">
                            <select
                              className="field"
                              value={String(config.method ?? 'GET')}
                              onChange={(event) => updateConfig('method', event.target.value)}
                            >
                              <option value="GET">GET</option>
                              <option value="POST">POST</option>
                            </select>
                          </Field>
                          <Field label="响应取值路径 dataPath">
                            <input
                              className="field"
                              value={String(config.dataPath ?? '')}
                              placeholder="data.list"
                              onChange={(event) => updateConfig('dataPath', event.target.value)}
                            />
                          </Field>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-gray-600">
                          <input
                            type="checkbox"
                            className="h-3.5 w-3.5 accent-blue-500"
                            checked={Boolean(config.viaGateway)}
                            onChange={(event) => updateConfig('viaGateway', event.target.checked)}
                          />
                          经后端数据网关转发（/api/screen-gateway/proxy，需登录）
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="请求参数 params（JSON）">
                            <textarea
                              className="field h-24 resize-y font-mono text-[11px] leading-5"
                              value={paramsText}
                              onChange={(event) => setParamsText(event.target.value)}
                            />
                          </Field>
                          <Field label="请求头 headers（JSON）">
                            <textarea
                              className="field h-24 resize-y font-mono text-[11px] leading-5"
                              value={headersText}
                              onChange={(event) => setHeadersText(event.target.value)}
                            />
                          </Field>
                        </div>
                      </>
                    ) : null}

                    {draft.type === 'websocket' ? (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="网关频道 channel">
                            <input
                              className="field"
                              value={String(config.channel ?? '')}
                              placeholder="demo-channel"
                              onChange={(event) => updateConfig('channel', event.target.value)}
                            />
                          </Field>
                          <Field label="直连地址 url（留空走网关）">
                            <input
                              className="field"
                              value={String(config.url ?? '')}
                              placeholder="ws://localhost:8080/stream"
                              onChange={(event) => updateConfig('url', event.target.value)}
                            />
                          </Field>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="推送间隔 interval(ms)">
                            <NumberInput
                              value={Number(config.interval ?? 2000)}
                              onChange={(value) => updateConfig('interval', value)}
                            />
                          </Field>
                          <Field label="消息取值路径 dataPath">
                            <input
                              className="field"
                              value={String(config.dataPath ?? '')}
                              placeholder="data.list"
                              onChange={(event) => updateConfig('dataPath', event.target.value)}
                            />
                          </Field>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-gray-600">
                          <input
                            type="checkbox"
                            className="h-3.5 w-3.5 accent-blue-500"
                            checked={Boolean(config.viaGateway)}
                            onChange={(event) => updateConfig('viaGateway', event.target.checked)}
                          />
                          经网关 /ws/screen-gateway 订阅（需登录）
                        </label>
                        <label className="flex items-center gap-2 text-xs text-gray-600">
                          <input
                            type="checkbox"
                            className="h-3.5 w-3.5 accent-blue-500"
                            checked={config.mock !== false}
                            onChange={(event) => updateConfig('mock', event.target.checked)}
                          />
                          服务端模拟数据推送（关闭后仅接收 publish 推送）
                        </label>
                      </>
                    ) : null}

                    <label className="flex items-center gap-2 text-xs text-gray-600">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-blue-500"
                        checked={draft.enabled !== false}
                        onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })}
                      />
                      启用该数据源
                    </label>
                  </div>
                </div>

                <footer className="border-t border-gray-200 p-3">
                  {error ? <p className="mb-2 text-xs text-red-500">{error}</p> : null}
                  {testResult ? (
                    <div
                      className={`mb-2 rounded border p-2 text-[11px] ${
                        testResult.ok
                          ? 'border-green-200 bg-green-50 text-green-700'
                          : 'border-red-200 bg-red-50 text-red-600'
                      }`}
                    >
                      <div>{testResult.message}</div>
                      {testResult.preview ? (
                        <pre className="mt-1 max-h-24 overflow-auto whitespace-pre-wrap font-mono text-[10px] text-gray-600">
                          {testResult.preview}
                        </pre>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex items-center gap-2">
                    <button className="btn text-xs" disabled={testing} onClick={() => void handleTest()}>
                      {testing ? '测试中…' : '测试连接'}
                    </button>
                    <button className="btn-primary text-xs" onClick={handleSave}>
                      保存数据源
                    </button>
                    {savedTip ? <span className="text-xs text-blue-600">{savedTip}</span> : null}
                  </div>
                </footer>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-gray-500">{label}</span>
      {children}
    </label>
  )
}

function NumberInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <input
      type="number"
      className="field"
      value={Number.isFinite(value) ? value : 0}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  )
}

function toListText(value: unknown): string {
  return Array.isArray(value) ? value.map((item) => String(item)).join(', ') : ''
}

function fromListText(text: string): string[] {
  return text
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}
