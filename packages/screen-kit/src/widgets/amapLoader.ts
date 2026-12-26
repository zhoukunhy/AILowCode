/** 高德地图 JS API 2.0 按需加载器：仅在配置 Key 后动态注入脚本，不进入首屏包 */

export interface AMapMarkerInstance {
  setMap: (map: AMapMapInstance | null) => void
  on?: (event: string, handler: () => void) => void
}

export interface AMapMapInstance {
  destroy: () => void
}

export interface AMapNamespace {
  Map: new (
    container: HTMLElement | string,
    options: Record<string, unknown>
  ) => AMapMapInstance
  Marker: new (options: Record<string, unknown>) => AMapMarkerInstance
}

interface AMapWindow extends Window {
  AMap?: AMapNamespace
  _AMapSecurityConfig?: { securityJsCode?: string }
}

let amapPromise: Promise<AMapNamespace> | null = null

/** 加载高德 JS API：同一页面只加载一次，失败后允许重试 */
export function loadAMap(apiKey: string, securityJsCode?: string): Promise<AMapNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('高德地图仅支持在浏览器环境加载'))
  }
  const win = window as AMapWindow
  if (win.AMap) return Promise.resolve(win.AMap)
  if (amapPromise) return amapPromise

  if (securityJsCode) {
    win._AMapSecurityConfig = { securityJsCode }
  }

  amapPromise = new Promise<AMapNamespace>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(apiKey)}`
    script.async = true
    script.onload = () => {
      if (win.AMap) {
        resolve(win.AMap)
      } else {
        amapPromise = null
        reject(new Error('高德地图脚本已加载但未初始化'))
      }
    }
    script.onerror = () => {
      amapPromise = null
      script.remove()
      reject(new Error('高德地图脚本加载失败，请检查网络与 Key'))
    }
    document.head.appendChild(script)
  })
  return amapPromise
}
