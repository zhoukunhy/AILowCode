'use client'

import { useEffect, useRef, useState } from 'react'
import type { DataRow, LayerNode } from '@ai-lowcode/screen-core'
import { useScreenRuntime } from './ScreenRuntimeProvider'
import type { LayerFilter } from './ScreenRuntimeProvider'

export interface UseScreenDataResult {
  data: DataRow[]
  loading: boolean
  error: string | null
  reload: () => void
}

/** 图层取数：静态 / 接口 / Mock 统一走这里，自动响应联动参数与轮询 */
export function useScreenData(layer: LayerNode): UseScreenDataResult {
  const runtime = useScreenRuntime()
  const { scene, dataManager, screen, params, filters, refreshToken } = runtime

  const binding = layer.data
  const source = scene.dataSources.find((item) => item.id === binding?.sourceId)
  const layerParams = params[layer.id]
  const layerFilter = filters[layer.id]

  const paramsKey = JSON.stringify(layerParams ?? {})
  const filterKey = JSON.stringify(layerFilter ?? null)
  const bindingKey = JSON.stringify(binding ?? null)

  const [state, setState] = useState<{ data: DataRow[]; loading: boolean; error: string | null }>({
    data: [],
    loading: false,
    error: null,
  })
  const [manualToken, setManualToken] = useState(0)

  const latest = useRef({ screen, scene, dataManager, binding, source, layerParams, layerFilter })
  latest.current = { screen, scene, dataManager, binding, source, layerParams, layerFilter }

  useEffect(() => {
    if (!binding) {
      setState({ data: [], loading: false, error: null })
      return
    }

    let cancelled = false
    const controller = new AbortController()
    const snapshot = latest.current

    // 流式数据源（WebSocket）：建立订阅，持续接收推送；断线重连由适配器负责
    if (snapshot.dataManager.supportsStream(snapshot.source)) {
      setState((prev) => ({ ...prev, loading: true }))
      let unsubscribe = () => {}
      try {
        unsubscribe = snapshot.dataManager.subscribe(
          snapshot.source,
          snapshot.binding ?? { mode: 'static' },
          {
            screenId: snapshot.screen.id,
            sceneId: snapshot.scene.id,
            layerId: layer.id,
            params: snapshot.layerParams,
            signal: controller.signal,
          },
          {
            onData: (result) => {
              if (cancelled) return
              setState({
                data: applyFilter(result.data as DataRow[], latest.current.layerFilter),
                loading: false,
                error: null,
              })
            },
            onError: (error) => {
              if (cancelled) return
              // 异常降级：保留上一帧数据，仅标记错误
              setState((prev) => ({
                data: prev.data,
                loading: false,
                error: error.message || '数据订阅失败',
              }))
            },
          }
        )
      } catch (error) {
        setState({
          data: [],
          loading: false,
          error: error instanceof Error ? error.message : '数据订阅失败',
        })
      }
      return () => {
        cancelled = true
        controller.abort()
        unsubscribe()
      }
    }

    const load = async () => {
      const current = latest.current
      setState((prev) => ({ ...prev, loading: true }))
      try {
        const result = await current.dataManager.request(current.source, current.binding ?? { mode: 'static' }, {
          screenId: current.screen.id,
          sceneId: current.scene.id,
          layerId: layer.id,
          params: current.layerParams,
          signal: controller.signal,
        })
        if (cancelled) return
        setState({
          data: applyFilter(result.data as DataRow[], current.layerFilter),
          loading: false,
          error: null,
        })
      } catch (error) {
        if (cancelled) return
        // 异常降级：保留上一帧数据，仅标记错误，避免大屏黑屏
        setState((prev) => ({
          data: prev.data,
          loading: false,
          error: error instanceof Error ? error.message : '数据加载失败',
        }))
      }
    }

    void load()

    const interval =
      binding.refreshInterval && binding.refreshInterval > 0
        ? setInterval(() => void load(), binding.refreshInterval)
        : undefined

    return () => {
      cancelled = true
      controller.abort()
      if (interval) clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layer.id, scene.id, bindingKey, paramsKey, filterKey, refreshToken, manualToken])

  return {
    data: state.data,
    loading: state.loading,
    error: state.error,
    reload: () => setManualToken((token) => token + 1),
  }
}

/** 联动过滤：命中则裁剪，未命中保留原数据，避免大屏出现空态 */
function applyFilter(rows: DataRow[], filter?: LayerFilter): DataRow[] {
  if (!filter) return rows
  const matched = rows.filter((row) => String(row[filter.field]) === String(filter.value))
  return matched.length > 0 ? matched : rows
}
