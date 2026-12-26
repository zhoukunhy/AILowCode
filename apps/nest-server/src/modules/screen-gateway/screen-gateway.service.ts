import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { WebSocketServer, WebSocket } from 'ws'
import type { IncomingMessage, Server as HttpServer } from 'http'
import { MockRequestDto, ProxyRequestDto } from './dto/screen-gateway.dto'

type DataRow = Record<string, unknown>

interface MockConfig {
  seed?: string
  categories?: string[]
  series?: string[]
  min?: number
  max?: number
  precision?: number
}

interface SubscribeMessage extends MockConfig {
  action: 'subscribe'
  channel: string
  interval?: number
  /** false 表示不生成模拟数据，仅接收 publish 推送；默认 true */
  mock?: boolean | MockConfig
}

interface LatestPayload {
  data: unknown
  ts: number
}

const WS_PATH = '/ws/screen-gateway'

/**
 * 大屏数据网关服务
 * - HTTP 代理：服务端转发外部 REST 接口
 * - Mock：生成演示数据
 * - WebSocket：/ws/screen-gateway，JWT 鉴权后按频道订阅推送（模拟数据或 publish 推送）
 */
@Injectable()
export class ScreenGatewayService implements OnModuleDestroy {
  private readonly logger = new Logger(ScreenGatewayService.name)

  private wss?: WebSocketServer
  /** 频道 -> 订阅该频道的客户端集合 */
  private channels = new Map<string, Set<WebSocket>>()
  /** 客户端 -> (频道 -> 定时器) */
  private clientTimers = new Map<WebSocket, Map<string, NodeJS.Timeout>>()
  /** 频道 -> 最近一次 publish 的数据 */
  private latest = new Map<string, LatestPayload>()

  constructor(private readonly jwtService: JwtService) {}

  /** 挂载 WebSocket 服务，由 main.ts 在 HTTP 服务启动后调用 */
  attach(httpServer: HttpServer): void {
    if (this.wss) return
    this.wss = new WebSocketServer({ server: httpServer, path: WS_PATH })
    this.wss.on('connection', (client, req) => this.handleConnection(client, req))
    this.logger.log(`数据网关 WebSocket 已挂载: ${WS_PATH}`)
  }

  async onModuleDestroy() {
    this.clientTimers.forEach((timers) => timers.forEach((timer) => clearInterval(timer)))
    this.clientTimers.clear()
    this.channels.clear()
    this.latest.clear()
    if (this.wss) {
      await new Promise<void>((resolve) => this.wss?.close(() => resolve()))
      this.wss = undefined
    }
  }

  /** HTTP 代理转发 */
  async proxy(dto: ProxyRequestDto) {
    let target: URL
    try {
      target = new URL(dto.url)
    } catch {
      throw new BadRequestException('url 格式不正确')
    }
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      throw new BadRequestException('仅支持 http / https 协议')
    }

    const method = (dto.method ?? 'GET').toUpperCase()
    const params = dto.params ?? {}
    let body: string | undefined
    if (method === 'GET') {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          target.searchParams.set(key, String(value))
        }
      })
    } else {
      body = JSON.stringify(params)
    }

    const controller = new AbortController()
    const timeout = Math.max(1000, Math.min(dto.timeout ?? 10000, 60000))
    const timer = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(target.toString(), {
        method,
        headers: { 'Content-Type': 'application/json', ...dto.headers },
        body,
        signal: controller.signal,
      })
      if (!response.ok) {
        throw new BadGatewayException(`上游接口返回 ${response.status}`)
      }
      const json: unknown = await response.json()
      const data = dto.dataPath ? getByPath(json, dto.dataPath) : json
      return { status: response.status, data, updatedAt: Date.now() }
    } catch (error) {
      if (error instanceof HttpException) throw error
      throw new BadGatewayException(
        error instanceof Error ? `上游请求失败：${error.message}` : '上游请求失败'
      )
    } finally {
      clearTimeout(timer)
    }
  }

  /** 生成 Mock 行数据 */
  mock(dto: MockRequestDto) {
    const rows = generateMockRows(dto.seed ?? 'screen-gateway', dto, 0)
    return { data: rows, total: rows.length, updatedAt: Date.now() }
  }

  /** 向频道订阅端推送数据 */
  publish(channel: string, data: unknown) {
    const ts = Date.now()
    this.latest.set(channel, { data, ts })
    const subscribers = this.channels.get(channel)
    if (subscribers) {
      subscribers.forEach((client) => this.send(client, { type: 'data', channel, data, ts }))
    }
    return { channel, subscribers: subscribers?.size ?? 0, ts }
  }

  /** 当前活跃频道概况 */
  listChannels() {
    return Array.from(this.channels.entries()).map(([channel, clients]) => ({
      channel,
      subscribers: clients.size,
      latestAt: this.latest.get(channel)?.ts ?? null,
    }))
  }

  private handleConnection(client: WebSocket, req: IncomingMessage) {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const token = url.searchParams.get('token') ?? ''
    try {
      this.jwtService.verify(token)
    } catch {
      client.close(4001, 'unauthorized')
      return
    }

    client.on('message', (raw) => this.handleMessage(client, raw.toString()))
    client.on('close', () => this.cleanupClient(client))
    client.on('error', () => this.cleanupClient(client))
  }

  private handleMessage(client: WebSocket, raw: string) {
    let message: Record<string, any>
    try {
      message = JSON.parse(raw) as Record<string, any>
    } catch {
      this.send(client, { type: 'error', message: '消息格式错误，需为 JSON' })
      return
    }

    switch (message.action) {
      case 'subscribe':
        this.subscribe(client, message as SubscribeMessage)
        break
      case 'unsubscribe':
        this.unsubscribe(client, String(message.channel ?? ''))
        break
      case 'ping':
        this.send(client, { type: 'pong', ts: Date.now() })
        break
      default:
        this.send(client, { type: 'error', message: `未知指令：${String(message.action)}` })
    }
  }

  private subscribe(client: WebSocket, message: SubscribeMessage) {
    const channel = String(message.channel ?? '').trim()
    if (!channel) {
      this.send(client, { type: 'error', message: '缺少 channel' })
      return
    }

    this.unsubscribe(client, channel)

    let subscribers = this.channels.get(channel)
    if (!subscribers) {
      subscribers = new Set()
      this.channels.set(channel, subscribers)
    }
    subscribers.add(client)

    let timers = this.clientTimers.get(client)
    if (!timers) {
      timers = new Map()
      this.clientTimers.set(client, timers)
    }

    const interval = Math.max(500, Math.min(Number(message.interval) || 2000, 60000))
    const useMock = message.mock !== false
    const mockConfig: MockConfig = typeof message.mock === 'object' ? message.mock : message
    let tick = 0

    const emit = () => {
      if (client.readyState !== WebSocket.OPEN) return
      if (useMock) {
        tick += 1
        const data = generateMockRows(channel, mockConfig, tick)
        this.send(client, { type: 'data', channel, data, ts: Date.now() })
        return
      }
      const latest = this.latest.get(channel)
      if (latest) {
        this.send(client, { type: 'data', channel, data: latest.data, ts: latest.ts })
      }
    }

    const timer = setInterval(emit, interval)
    timers.set(channel, timer)
    this.send(client, { type: 'subscribed', channel, interval })

    // 非模拟模式仅在已有推送数据时立即回放，模拟模式立即推一帧
    if (useMock || this.latest.has(channel)) {
      emit()
    }
  }

  private unsubscribe(client: WebSocket, channel: string) {
    const timers = this.clientTimers.get(client)
    const timer = timers?.get(channel)
    if (timer) {
      clearInterval(timer)
      timers?.delete(channel)
    }
    const subscribers = this.channels.get(channel)
    if (subscribers) {
      subscribers.delete(client)
      if (subscribers.size === 0) {
        this.channels.delete(channel)
      }
    }
  }

  private cleanupClient(client: WebSocket) {
    const timers = this.clientTimers.get(client)
    if (timers) {
      timers.forEach((timer) => clearInterval(timer))
      this.clientTimers.delete(client)
    }
    this.channels.forEach((subscribers, channel) => {
      subscribers.delete(client)
      if (subscribers.size === 0) {
        this.channels.delete(channel)
      }
    })
  }

  private send(client: WebSocket, payload: Record<string, unknown>) {
    if (client.readyState !== WebSocket.OPEN) return
    client.send(JSON.stringify(payload))
  }
}

/** 生成演示行数据：分类 × 系列，数值随 seed + tick 变化 */
function generateMockRows(seed: string, config: MockConfig, tick: number): DataRow[] {
  const categories = config.categories?.length
    ? config.categories
    : ['杭州', '宁波', '温州', '绍兴', '嘉兴', '金华']
  const seriesNames = config.series?.length ? config.series : ['']
  const min = config.min ?? 20
  const max = config.max ?? 100
  const precision = config.precision ?? 0
  const random = createRandom(hashCode(`${seed}:${tick}`))

  const rows: DataRow[] = []
  categories.forEach((name) => {
    seriesNames.forEach((series) => {
      const raw = min + random() * (max - min)
      rows.push({
        name,
        category: name,
        series,
        value: Number(raw.toFixed(precision)),
      })
    })
  })
  return rows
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
