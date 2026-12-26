import type {
  DataRow,
  DataRequestContext,
  DataResult,
  DataSourceAdapter,
  DataStreamHandlers,
  NormalizeOptions,
  SeriesData,
} from '../types/datasource'
import type { DataSourceConfig, DataTransform, LayerDataBinding } from '../types/screen'

/** 静态数据源：直接把配置里的 data 返回，适合演示与快速交付 */
export const staticAdapter: DataSourceAdapter = {
  type: 'static',
  label: '静态数据',
  async request(source, binding) {
    const data = binding.staticData ?? source.config.data ?? source.config.rows ?? []
    return { data: toRows(data), total: Array.isArray(data) ? data.length : undefined, updatedAt: Date.now() }
  },
}

/** Mock 数据源：按 seed 生成稳定的随机序列，保证多屏复用同一份演示数据 */
export const mockAdapter: DataSourceAdapter = {
  type: 'mock',
  label: 'Mock 模拟',
  async request(source) {
    const config = source.config as {
      categories?: string[]
      series?: string[]
      min?: number
      max?: number
      precision?: number
    }
    const categories = config.categories ?? ['杭州', '宁波', '温州', '绍兴', '嘉兴', '金华']
    const seriesNames = config.series ?? ['']
    const min = config.min ?? 20
    const max = config.max ?? 100
    const precision = config.precision ?? 0
    const random = createRandom(hashCode(source.id + categories.join(',')))

    const rows: DataRow[] = []
    categories.forEach((name) => {
      seriesNames.forEach((seriesName) => {
        const raw = min + random() * (max - min)
        rows.push({
          name,
          category: name,
          series: seriesName,
          value: Number(raw.toFixed(precision)),
        })
      })
    })

    return { data: rows, total: rows.length, updatedAt: Date.now() }
  },
}

/** 后端数据网关配置：指向 nest-server，token 为登录后的 JWT */
export interface ScreenGatewayConfig {
  /** nest-server 地址，如 http://localhost:3002 */
  baseUrl: string
  token?: string
}

let screenGatewayConfig: ScreenGatewayConfig = { baseUrl: '' }

/** 配置后端数据网关：http 数据源 viaGateway 转发、websocket 数据源网关订阅均依赖该配置 */
export function configureScreenGateway(config: ScreenGatewayConfig): void {
  screenGatewayConfig = { ...config }
}

export function getScreenGatewayConfig(): ScreenGatewayConfig {
  return screenGatewayConfig
}

interface HttpSourceConfig {
  url?: string
  method?: string
  headers?: Record<string, string>
  dataPath?: string
  params?: Record<string, unknown>
  /** 通过 nest-server 数据网关转发，需先 configureScreenGateway 且已登录 */
  viaGateway?: boolean
}

/** HTTP 数据源：标准 REST 拉取，接口约定 config.url / method / headers / dataPath / params */
export const httpAdapter: DataSourceAdapter = {
  type: 'http',
  label: 'HTTP 接口',
  async request(source, binding, ctx) {
    const config = source.config as HttpSourceConfig
    if (!config.url) {
      throw new Error(`数据源 ${source.name} 未配置 url`)
    }

    const method = (config.method ?? 'GET').toUpperCase()
    const params = { ...config.params, ...binding.params, ...ctx.params }

    // 开启 viaGateway 且已配置网关与登录态时，由服务端代发请求
    if (config.viaGateway && screenGatewayConfig.baseUrl && screenGatewayConfig.token) {
      return requestHttpViaGateway(source.name, config, method, params, ctx.signal)
    }

    const url = new URL(config.url, globalThis.location?.origin ?? 'http://localhost')

    let body: string | undefined
    if (method === 'GET') {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, String(value))
        }
      })
    } else {
      body = JSON.stringify(params)
    }

    const response = await fetch(url.toString(), {
      method,
      headers: { 'Content-Type': 'application/json', ...config.headers },
      body,
      signal: ctx.signal,
    })

    if (!response.ok) {
      throw new Error(`接口 ${source.name} 请求失败：${response.status}`)
    }

    const json: unknown = await response.json()
    const data = config.dataPath ? getByPath(json, config.dataPath) : json
    return { data: toRows(data), total: Array.isArray(data) ? data.length : undefined, updatedAt: Date.now() }
  },
}

/** 通过 nest-server 数据网关转发 HTTP 请求 */
async function requestHttpViaGateway(
  sourceName: string,
  config: HttpSourceConfig,
  method: string,
  params: Record<string, unknown>,
  signal?: AbortSignal
): Promise<DataResult> {
  const baseUrl = screenGatewayConfig.baseUrl.replace(/\/$/, '')
  const response = await fetch(`${baseUrl}/api/screen-gateway/proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${screenGatewayConfig.token ?? ''}`,
    },
    body: JSON.stringify({
      url: config.url,
      method,
      headers: config.headers,
      params,
      dataPath: config.dataPath,
    }),
    signal,
  })

  const json = (await response.json().catch(() => null)) as {
    code?: number
    msg?: string
    data?: { data?: unknown }
  } | null
  if (!response.ok || !json || json.code !== 200) {
    throw new Error(`接口 ${sourceName} 网关请求失败：${json?.msg ?? response.status}`)
  }

  const data = json.data?.data
  return { data: toRows(data), total: Array.isArray(data) ? data.length : undefined, updatedAt: Date.now() }
}

interface WebSocketSourceConfig {
  /** 直连地址 ws:// 或 wss://；留空时走网关 */
  url?: string
  /** 网关频道名，subscribe 时作为订阅消息的 channel */
  channel?: string
  /** 强制走 nest-server 网关（即使配置了 url） */
  viaGateway?: boolean
  /** 订阅推送间隔（ms），默认取 binding.refreshInterval，兜底 2000 */
  interval?: number
  /** 网关模拟数据配置：false 表示只接收 publish 推送 */
  mock?: boolean | Record<string, unknown>
  /** 自定义订阅消息：对象会与默认订阅消息合并，字符串直接发送 */
  subscribeMessage?: string | Record<string, unknown>
  /** 消息体取值路径，如 data.list */
  dataPath?: string
  params?: Record<string, unknown>
  /** 断线重连，默认开启 */
  reconnect?: boolean
  /** 重连间隔（ms），默认 3000 */
  reconnectDelay?: number
}

/** WebSocket 数据源：直连 ws 地址或经 nest-server 网关 /ws/screen-gateway 订阅频道 */
export const websocketAdapter: DataSourceAdapter = {
  type: 'websocket',
  label: 'WebSocket 实时',
  subscribe(source, binding, ctx, handlers) {
    const config = source.config as WebSocketSourceConfig
    const gateway = screenGatewayConfig
    const reconnect = config.reconnect !== false
    const reconnectDelay = Math.max(500, config.reconnectDelay ?? 3000)
    const interval = config.interval ?? binding.refreshInterval ?? 2000
    const params = { ...config.params, ...binding.params, ...ctx.params }
    const useGateway = Boolean(gateway.baseUrl && (config.viaGateway || !config.url))

    let socket: WebSocket | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let disposed = false

    const resolveUrl = (): string => {
      if (!useGateway) {
        if (!config.url) {
          throw new Error(`数据源 ${source.name} 未配置 url，且未配置数据网关地址`)
        }
        return config.url
      }
      const base = gateway.baseUrl.replace(/^http/, 'ws').replace(/\/$/, '')
      const token = gateway.token ? `?token=${encodeURIComponent(gateway.token)}` : ''
      return `${base}/ws/screen-gateway${token}`
    }

    const buildSubscribeMessage = (): string | null => {
      if (typeof config.subscribeMessage === 'string') return config.subscribeMessage
      if (config.subscribeMessage && typeof config.subscribeMessage === 'object') {
        return JSON.stringify({
          action: 'subscribe',
          channel: config.channel,
          interval,
          ...config.subscribeMessage,
        })
      }
      if (!config.channel) return null
      const message: Record<string, unknown> = {
        action: 'subscribe',
        channel: config.channel,
        interval,
      }
      if (config.mock !== undefined) message.mock = config.mock
      if (Object.keys(params).length > 0) message.params = params
      return JSON.stringify(message)
    }

    const handleMessage = (raw: unknown) => {
      try {
        const parsed: unknown = JSON.parse(String(raw))
        const record = parsed as Record<string, unknown>
        let payload: unknown = parsed

        // 网关协议：仅 { type: 'data' } 为数据帧；subscribed / pong 等控制帧忽略，error 帧上报
        if (useGateway && record && typeof record.type === 'string') {
          if (record.type !== 'data') {
            if (record.type === 'error') {
              handlers.onError?.(new Error(String(record.message ?? 'WebSocket 服务返回错误')))
            }
            return
          }
          payload = record.data
        }

        const data = config.dataPath ? getByPath(payload, config.dataPath) : payload
        const rows = toRows(data)
        handlers.onData({
          data: rows,
          total: Array.isArray(data) ? data.length : undefined,
          updatedAt: Date.now(),
        })
      } catch (error) {
        handlers.onError?.(error instanceof Error ? error : new Error('WebSocket 消息解析失败'))
      }
    }

    const scheduleReconnect = () => {
      if (disposed || !reconnect) return
      handlers.onStatus?.('reconnecting')
      timer = setTimeout(() => connect(), reconnectDelay)
    }

    const connect = () => {
      if (disposed) return
      handlers.onStatus?.('connecting')
      try {
        socket = new WebSocket(resolveUrl())
      } catch (error) {
        handlers.onError?.(error instanceof Error ? error : new Error('WebSocket 地址无效'))
        scheduleReconnect()
        return
      }

      socket.onopen = () => {
        if (disposed) return
        handlers.onStatus?.('connected')
        const subscribeMessage = buildSubscribeMessage()
        if (subscribeMessage) socket?.send(subscribeMessage)
      }
      socket.onmessage = (event) => {
        if (disposed) return
        handleMessage(event.data)
      }
      socket.onerror = () => {
        if (disposed) return
        handlers.onError?.(new Error(`数据源 ${source.name} WebSocket 连接异常`))
      }
      socket.onclose = (event) => {
        if (disposed) return
        handlers.onStatus?.('closed')
        // 4001 为网关鉴权失败，重连也不会成功，直接报错
        if (event.code === 4001) {
          handlers.onError?.(new Error('WebSocket 鉴权失败，请先登录'))
          return
        }
        scheduleReconnect()
      }
    }

    connect()

    return () => {
      disposed = true
      if (timer) clearTimeout(timer)
      if (socket) {
        socket.onopen = null
        socket.onmessage = null
        socket.onerror = null
        socket.onclose = null
        socket.close()
        socket = null
      }
      handlers.onStatus?.('closed')
    }
  },
}

/** 数据源管理器：注册适配器 + 统一出口，业务可扩展 sql 等适配器 */
export class DataSourceManager {
  private adapters = new Map<string, DataSourceAdapter>()

  constructor(
    adapters: DataSourceAdapter[] = [staticAdapter, mockAdapter, httpAdapter, websocketAdapter]
  ) {
    adapters.forEach((adapter) => this.register(adapter))
  }

  register(adapter: DataSourceAdapter): void {
    this.adapters.set(adapter.type, adapter)
  }

  list(): DataSourceAdapter[] {
    return Array.from(this.adapters.values())
  }

  has(type: string): boolean {
    return this.adapters.has(type)
  }

  /** 数据源是否支持流式订阅（如 WebSocket） */
  supportsStream(source: DataSourceConfig | undefined): boolean {
    if (!source) return false
    return Boolean(this.adapters.get(source.type)?.subscribe)
  }

  async request(
    source: DataSourceConfig | undefined,
    binding: LayerDataBinding,
    ctx: DataRequestContext
  ): Promise<DataResult> {
    if (!source) {
      return { data: toRows(binding.staticData ?? []), updatedAt: Date.now() }
    }
    const adapter = this.adapters.get(source.type) ?? staticAdapter
    if (!adapter.request) {
      throw new Error(`数据源 ${source.name} 仅支持流式订阅，无法一次性拉取`)
    }
    const result = await adapter.request(source, binding, ctx)
    return {
      ...result,
      data: applyTransforms(toRows(result.data), binding.transforms),
    }
  }

  /** 订阅流式数据源，返回取消订阅函数 */
  subscribe(
    source: DataSourceConfig | undefined,
    binding: LayerDataBinding,
    ctx: DataRequestContext,
    handlers: DataStreamHandlers
  ): () => void {
    if (!source) return () => {}
    const adapter = this.adapters.get(source.type)
    if (!adapter?.subscribe) {
      throw new Error(`数据源 ${source.name} 不支持流式订阅`)
    }
    return adapter.subscribe(source, binding, ctx, {
      onData: (result) =>
        handlers.onData({
          ...result,
          data: applyTransforms(toRows(result.data), binding.transforms),
        }),
      onError: handlers.onError,
      onStatus: handlers.onStatus,
    })
  }
}

/** 数据加工：排序 / 截断 / 过滤，作为配置化数据能力 */
export function applyTransforms(rows: DataRow[], transforms?: DataTransform[]): DataRow[] {
  if (!transforms || transforms.length === 0) return rows
  let result = [...rows]

  transforms.forEach((transform) => {
    switch (transform.type) {
      case 'sort': {
        const field = transform.field ?? 'value'
        const factor = transform.order === 'desc' ? -1 : 1
        result.sort((a, b) => factor * (toNumber(a[field]) - toNumber(b[field])))
        break
      }
      case 'limit': {
        result = result.slice(0, Number(transform.value ?? 10))
        break
      }
      case 'filter': {
        const field = transform.field
        if (!field) break
        result = result.filter((row) => compare(row[field], transform.value, transform.operator ?? 'eq'))
        break
      }
      default:
        break
    }
  })

  return result
}

/** 把任意数据源结果归一化为图表消费的 categories + series 结构 */
export function normalizeSeries(rows: DataRow[], options: NormalizeOptions = {}): SeriesData {
  const mapping = options.fieldMapping ?? {}
  const categoryField = mapping.category ?? findField(rows, ['name', 'category', 'label', 'x'])
  const valueField = mapping.value ?? findField(rows, ['value', 'count', 'num', 'y'])
  const seriesField = mapping.series ?? findField(rows, ['series', 'type', 'group'])

  const categories: string[] = []
  const seriesMap = new Map<string, number[]>()

  rows.forEach((row) => {
    const category = String(row[categoryField] ?? '')
    if (!categories.includes(category)) {
      categories.push(category)
    }
    const seriesName = seriesField ? String(row[seriesField] ?? options.seriesName ?? '') : options.seriesName ?? ''
    const bucket = seriesMap.get(seriesName) ?? new Array(categories.length).fill(0)
    bucket[categories.indexOf(category)] = toNumber(row[valueField])
    seriesMap.set(seriesName, bucket)
  })

  // 补齐因分类后出现导致的长度不足
  seriesMap.forEach((bucket, key) => {
    while (bucket.length < categories.length) bucket.push(0)
    seriesMap.set(key, bucket)
  })

  const series = Array.from(seriesMap.entries()).map(([name, data]) => ({ name, data }))
  return {
    categories,
    series: series.length > 0 ? series : [{ name: options.seriesName ?? '', data: [] }],
    rows,
  }
}

/** 兼容数组 / {list: []} / {data: {list: []}} 等常见接口结构 */
export function toRows(input: unknown): DataRow[] {
  if (Array.isArray(input)) return input as DataRow[]
  if (input && typeof input === 'object') {
    const record = input as Record<string, unknown>
    for (const key of ['list', 'rows', 'records', 'items', 'data']) {
      if (Array.isArray(record[key])) return record[key] as DataRow[]
    }
  }
  return []
}

function findField(rows: DataRow[], candidates: string[]): string {
  const first = rows[0] ?? {}
  const keys = Object.keys(first)
  const hit = candidates.find((candidate) => keys.includes(candidate))
  return hit ?? candidates[0]
}

function toNumber(value: unknown): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

function compare(left: unknown, right: unknown, operator: NonNullable<DataTransform['operator']>): boolean {
  switch (operator) {
    case 'neq':
      return left !== right
    case 'gt':
      return toNumber(left) > toNumber(right)
    case 'gte':
      return toNumber(left) >= toNumber(right)
    case 'lt':
      return toNumber(left) < toNumber(right)
    case 'lte':
      return toNumber(left) <= toNumber(right)
    case 'contains':
      return String(left).includes(String(right))
    case 'eq':
    default:
      return left === right || String(left) === String(right)
  }
}

function getByPath(input: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[key]
    return undefined
  }, input)
}

function hashCode(str: string): number {
  let hash = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function createRandom(seed: number): () => number {
  let state = seed || 1
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
