'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenRuntime } from '../runtime/ScreenRuntimeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { WidgetPanel } from './WidgetPanel'
import { DataErrorBadge } from './DataStatus'
import { extractGeoPoints } from './mapUtils'
import { loadAMap } from './amapLoader'
import type { AMapMapInstance, AMapMarkerInstance, AMapNamespace } from './amapLoader'
import type { WidgetProps } from './types'

const MAP_STYLES: Record<string, string> = {
  dark: 'amap://styles/dark',
  normal: 'amap://styles/normal',
  light: 'amap://styles/whitesmoke',
  satellite: 'amap://styles/satellite',
}

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * 高德地图组件：基于高德 JS API 2.0，按 Key 动态加载脚本。
 * 未配置 Key 时展示配置引导，不发起网络请求；支持深色底图与数据点位标注。
 */
export function AMapWidget({ layer, editing }: WidgetProps) {
  const theme = useScreenTheme()
  const runtime = useScreenRuntime()
  const { data, error } = useScreenData(layer)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<AMapMapInstance | null>(null)
  const amapRef = useRef<AMapNamespace | null>(null)
  const markersRef = useRef<AMapMarkerInstance[]>([])

  const [status, setStatus] = useState<LoadStatus>('idle')
  const [message, setMessage] = useState('')
  const [mapReady, setMapReady] = useState(0)

  const props = layer.props
  const title = typeof props.title === 'string' ? props.title : undefined
  const showPanel = props.showPanel !== false
  const apiKey = String(props.apiKey ?? '').trim()
  const securityJsCode = String(props.securityJsCode ?? '').trim()
  const centerLng = Number(props.centerLng ?? 120.1551)
  const centerLat = Number(props.centerLat ?? 30.2741)
  const zoom = Number(props.zoom ?? 11)
  const mapStyle = String(props.mapStyle ?? 'dark')
  const showMarkers = props.showMarkers !== false

  const points = useMemo(
    () =>
      extractGeoPoints(data, {
        lngField: String(props.lngField ?? 'lng'),
        latField: String(props.latField ?? 'lat'),
        nameField: String(props.nameField ?? 'name'),
        valueField: String(props.valueField ?? 'value'),
      }),
    [data, props.lngField, props.latField, props.nameField, props.valueField]
  )

  const handlerRef = useRef({ runtime, layer, editing })
  handlerRef.current = { runtime, layer, editing }

  // 初始化地图：Key / 中心点 / 缩放 / 底图样式变化时重建
  useEffect(() => {
    const element = containerRef.current
    if (!element || !apiKey) {
      setStatus('idle')
      setMessage('')
      return
    }

    let disposed = false
    setStatus('loading')
    setMessage('')

    loadAMap(apiKey, securityJsCode || undefined)
      .then((AMap) => {
        if (disposed) return
        const map = new AMap.Map(element, {
          zoom,
          center: [centerLng, centerLat],
          mapStyle: MAP_STYLES[mapStyle] ?? MAP_STYLES.dark,
          viewMode: '2D',
          resizeEnable: true,
        })
        mapRef.current = map
        amapRef.current = AMap
        setStatus('ready')
        setMapReady((tick) => tick + 1)
      })
      .catch((loadError) => {
        if (disposed) return
        setStatus('error')
        setMessage(loadError instanceof Error ? loadError.message : '高德地图加载失败')
      })

    return () => {
      disposed = true
      markersRef.current.forEach((marker) => marker.setMap(null))
      markersRef.current = []
      mapRef.current?.destroy()
      mapRef.current = null
      amapRef.current = null
    }
  }, [apiKey, securityJsCode, centerLng, centerLat, zoom, mapStyle])

  // 数据点位：地图就绪或数据变化时重绘标注
  useEffect(() => {
    const AMap = amapRef.current
    const map = mapRef.current
    if (!AMap || !map) return

    markersRef.current.forEach((marker) => marker.setMap(null))
    markersRef.current = []
    if (!showMarkers) return

    const markers = points.map((point) => {
      const marker = new AMap.Marker({
        position: [point.lng, point.lat],
        title: point.value ? `${point.name} · ${point.value}` : point.name,
        label: { content: point.name, direction: 'top' },
      })
      marker.on?.('click', () => {
        const current = handlerRef.current
        if (current.editing) return
        current.runtime.emitInteraction(current.layer, 'click', {
          name: point.name,
          value: point.value,
          data: point.row,
        })
      })
      marker.setMap(map)
      return marker
    })
    markersRef.current = markers
  }, [points, showMarkers, mapReady])

  return (
    <WidgetPanel title={title} panel={showPanel} contentStyle={{ overflow: 'hidden' }}>
      {apiKey ? (
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            textAlign: 'center',
          }}
        >
          <span style={{ fontSize: 14, color: theme.text.secondary }}>高德地图</span>
          <span style={{ marginTop: 6, fontSize: 12, lineHeight: 1.7, color: theme.text.muted }}>
            请在属性面板填写高德开放平台 Web 端（JS API）Key
            <br />
            可选配置安全密钥 securityJsCode
          </span>
        </div>
      )}
      {status === 'loading' ? <MapOverlay text="高德地图加载中…" /> : null}
      {status === 'error' ? <MapOverlay text={message || '高德地图加载失败'} tone="warn" /> : null}
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </WidgetPanel>
  )
}

function MapOverlay({ text, tone = 'muted' }: { text: string; tone?: 'muted' | 'warn' }) {
  const theme = useScreenTheme()
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        textAlign: 'center',
        fontSize: 12,
        lineHeight: 1.6,
        color: tone === 'warn' ? theme.brand.accent : theme.text.muted,
        background: tone === 'warn' ? 'rgba(4, 14, 34, 0.55)' : 'transparent',
        pointerEvents: 'none',
      }}
    >
      {text}
    </div>
  )
}
