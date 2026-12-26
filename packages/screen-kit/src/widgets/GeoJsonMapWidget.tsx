'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenRuntime } from '../runtime/ScreenRuntimeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { WidgetPanel } from './WidgetPanel'
import { DataErrorBadge } from './DataStatus'
import { DEMO_GEOJSON } from './demoGeoJson'
import { extractGeoPoints, hexToRgba } from './mapUtils'
import type { WidgetProps } from './types'

interface ChartInstance {
  setOption: (option: unknown, notMerge?: boolean) => void
  resize: () => void
  dispose: () => void
  on: (
    event: string,
    handler: (params: { name?: string; value?: unknown; data?: unknown }) => void
  ) => void
}

interface EChartsLike {
  registerMap: (name: string, geoJson: unknown) => void
  init: (el: HTMLElement, theme?: string | null, opts?: Record<string, unknown>) => ChartInstance
}

interface GeoFeatureCollection {
  type: string
  features: unknown[]
}

/**
 * GeoJSON 区域地图：ECharts geo + effectScatter 点位。
 * 支持内联 GeoJSON / URL 加载，未配置时回退内置演示区域，保证拖入即有画面。
 */
export function GeoJsonMapWidget({ layer, editing }: WidgetProps) {
  const theme = useScreenTheme()
  const runtime = useScreenRuntime()
  const { data, error } = useScreenData(layer)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const instanceRef = useRef<ChartInstance | null>(null)
  const [geoData, setGeoData] = useState<GeoFeatureCollection | null>(null)
  const [geoError, setGeoError] = useState('')

  const props = layer.props
  const title = typeof props.title === 'string' ? props.title : undefined
  const showPanel = props.showPanel !== false
  const geojsonUrl = String(props.geojsonUrl ?? '').trim()
  const inlineGeo = props.geojson
  const roam = props.roam !== false
  const showLabel = props.showLabel !== false
  const showPoints = props.showPoints !== false
  const areaColor = String(props.areaColor ?? '')
  const borderColor = String(props.borderColor ?? '')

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

  const inlineKey = useMemo(() => {
    if (inlineGeo === undefined || inlineGeo === null) return ''
    try {
      return JSON.stringify(inlineGeo)
    } catch {
      return ''
    }
  }, [inlineGeo])

  // GeoJSON 解析：内联优先，其次 URL 拉取，最后回退内置演示区域
  useEffect(() => {
    let cancelled = false
    setGeoError('')

    const useFallback = (message = '') => {
      if (cancelled) return
      setGeoData(DEMO_GEOJSON as unknown as GeoFeatureCollection)
      if (message) setGeoError(message)
    }

    if (inlineKey) {
      try {
        const parsed: unknown = typeof inlineGeo === 'string' ? JSON.parse(inlineGeo) : inlineGeo
        const collection = parsed as GeoFeatureCollection | null
        if (collection && typeof collection === 'object' && Array.isArray(collection.features)) {
          setGeoData(collection)
        } else {
          useFallback('内联 GeoJSON 缺少 features，已回退演示区域')
        }
      } catch {
        useFallback('内联 GeoJSON 解析失败，已回退演示区域')
      }
      return () => {
        cancelled = true
      }
    }

    if (!geojsonUrl) {
      useFallback()
      return () => {
        cancelled = true
      }
    }

    setGeoData(null)
    fetch(geojsonUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<GeoFeatureCollection>
      })
      .then((json) => {
        if (cancelled) return
        if (json && Array.isArray(json.features)) {
          setGeoData(json)
        } else {
          useFallback('GeoJSON 缺少 features，已回退演示区域')
        }
      })
      .catch((loadError) => {
        useFallback(
          `GeoJSON 加载失败：${loadError instanceof Error ? loadError.message : '未知错误'}，已回退演示区域`
        )
      })

    return () => {
      cancelled = true
    }
  }, [inlineKey, inlineGeo, geojsonUrl])

  const mapName = `geo-map-${layer.id}`

  const option = useMemo(() => {
    if (!geoData) return null
    const accent = theme.panel.accent
    const area = areaColor || hexToRgba(theme.chart.palette[0], 0.22)
    const border = borderColor || accent

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.chart.tooltipBackground,
        borderColor: theme.panel.border,
        borderWidth: 1,
        textStyle: { color: theme.text.primary, fontSize: 12 },
      },
      geo: {
        map: mapName,
        roam,
        zoom: 1.15,
        selectedMode: false,
        label: { show: showLabel, color: theme.text.secondary, fontSize: 11 },
        itemStyle: { areaColor: area, borderColor: border, borderWidth: 1 },
        emphasis: {
          label: { show: true, color: theme.text.primary, fontWeight: 600 },
          itemStyle: {
            areaColor: hexToRgba(theme.brand.accent, 0.45),
            borderColor: accent,
            borderWidth: 1.5,
          },
        },
      },
      series: showPoints
        ? [
            {
              name: '点位',
              type: 'effectScatter',
              coordinateSystem: 'geo',
              data: points.map((point) => ({
                name: point.name,
                value: [point.lng, point.lat, point.value],
                raw: point.row,
              })),
              symbolSize: (value: unknown) => {
                const num = Array.isArray(value) ? Number(value[2]) || 0 : 0
                return 8 + Math.min(10, Math.sqrt(Math.abs(num)) * 1.2)
              },
              showEffectOn: 'render',
              rippleEffect: { brushType: 'stroke', scale: 3 },
              itemStyle: {
                color: theme.brand.accent,
                shadowBlur: 10,
                shadowColor: theme.brand.accent,
              },
              label: { show: false },
              emphasis: { scale: 1.2 },
            },
          ]
        : [],
    }
  }, [
    geoData,
    mapName,
    points,
    roam,
    showLabel,
    showPoints,
    areaColor,
    borderColor,
    theme,
  ])

  const optionRef = useRef(option)
  optionRef.current = option
  const handlerRef = useRef({ runtime, layer, editing, points })
  handlerRef.current = { runtime, layer, editing, points }

  useEffect(() => {
    const element = containerRef.current
    if (!element || !geoData) return

    let disposed = false
    let instance: ChartInstance | null = null
    let observer: ResizeObserver | null = null

    void (async () => {
      const echarts = (await import('echarts')) as unknown as EChartsLike
      if (disposed) return

      echarts.registerMap(mapName, geoData)
      instance = echarts.init(element, undefined, { renderer: 'canvas' })
      instanceRef.current = instance
      if (optionRef.current) {
        instance.setOption(optionRef.current, true)
      }

      instance.on('click', (params) => {
        const current = handlerRef.current
        if (current.editing) return
        const matched = current.points.find((point) => point.name === params.name)
        const rawValue = Array.isArray(params.value) ? params.value[2] : params.value
        current.runtime.emitInteraction(current.layer, 'click', {
          name: params.name,
          value: matched?.value ?? rawValue,
          data: matched?.row ?? params.data,
        })
      })

      observer = new ResizeObserver(() => instance?.resize())
      observer.observe(element)
    })()

    return () => {
      disposed = true
      observer?.disconnect()
      instance?.dispose()
      instanceRef.current = null
    }
  }, [geoData, mapName])

  useEffect(() => {
    if (option) instanceRef.current?.setOption(option, true)
  }, [option])

  return (
    <WidgetPanel title={title} panel={showPanel} contentStyle={{ overflow: 'hidden' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {!geoData ? <MapNotice text="地图加载中…" /> : null}
      {geoError ? <MapNotice text={geoError} tone="warn" /> : null}
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </WidgetPanel>
  )
}

function MapNotice({ text, tone = 'muted' }: { text: string; tone?: 'muted' | 'warn' }) {
  const theme = useScreenTheme()
  return (
    <div
      style={{
        position: 'absolute',
        left: 10,
        bottom: 8,
        right: 10,
        fontSize: 11,
        lineHeight: 1.5,
        color: tone === 'warn' ? theme.brand.accent : theme.text.muted,
        pointerEvents: 'none',
      }}
    >
      {text}
    </div>
  )
}
