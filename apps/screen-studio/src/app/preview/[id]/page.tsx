'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ScreenStage,
  ScreenThemeProvider,
  ScreenViewport,
  isFullscreen,
  isFullscreenSupported,
  toggleFullscreen,
  useSceneCarousel,
} from '@ai-lowcode/screen-kit'
import type { ScreenSchema } from '@ai-lowcode/screen-core'
import { getScreen } from '@/lib/repository'
import { useAuthStore } from '@/store/authStore'

const PILL_CLASS =
  'rounded-md bg-white/90 px-3 py-1.5 text-gray-700 shadow-sm backdrop-blur transition hover:bg-white'

export default function PreviewPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id

  const hydrateAuth = useAuthStore((state) => state.hydrate)
  const [screen, setScreen] = useState<ScreenSchema | null>(null)
  const [sceneId, setSceneId] = useState('')
  const [fullscreen, setFullscreen] = useState(false)

  // 恢复登录态并同步数据网关配置（http viaGateway / websocket 网关订阅）
  useEffect(() => {
    hydrateAuth()
  }, [hydrateAuth])

  useEffect(() => {
    if (!id) return
    const found = getScreen(id)
    if (found) {
      setScreen(found)
      setSceneId(found.defaultSceneId)
    }
  }, [id])

  useEffect(() => {
    const handler = () => setFullscreen(isFullscreen())
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const sceneIds = useMemo(() => screen?.scenes.map((scene) => scene.id) ?? [], [screen])
  const carousel = useSceneCarousel({
    sceneIds,
    activeSceneId: sceneId,
    onChange: setSceneId,
    enabled: screen?.carousel?.enabled === true,
    interval: screen?.carousel?.interval ?? 10000,
  })

  if (!screen) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-gray-400">
        正在加载大屏…
      </div>
    )
  }

  const carouselAvailable = screen.carousel?.enabled === true && screen.scenes.length > 1

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      <ScreenThemeProvider theme={screen.theme} style={{ width: '100%', height: '100%' }}>
        <ScreenViewport viewport={screen.viewport}>
          <ScreenStage screen={screen} sceneId={sceneId} onSceneChange={setSceneId} />
        </ScreenViewport>
      </ScreenThemeProvider>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 text-xs">
        <div className="pointer-events-auto flex items-center gap-3">
          <Link href="/" className={PILL_CLASS}>
            返回模板库
          </Link>
          <span className="rounded-md bg-white/80 px-3 py-1.5 text-gray-700 shadow-sm backdrop-blur">
            {screen.name}
          </span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {isFullscreenSupported() ? (
            <button type="button" onClick={() => void toggleFullscreen()} className={PILL_CLASS}>
              {fullscreen ? '退出全屏' : '全屏'}
            </button>
          ) : null}
          <Link href={`/studio/${screen.id}`} className={PILL_CLASS}>
            进入编辑
          </Link>
          <Link href={`/export/${screen.id}`} className={PILL_CLASS}>
            导出代码
          </Link>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-6 flex justify-center">
        <div className="flex items-center gap-2" {...carousel.hoverProps}>
          {carouselAvailable ? (
            <button
              type="button"
              onClick={carousel.togglePause}
              className={`rounded-md px-3 py-1.5 text-xs shadow-sm backdrop-blur transition ${
                carousel.manualPaused
                  ? 'bg-amber-400 text-amber-950'
                  : 'bg-white/85 text-gray-600 hover:bg-white hover:text-gray-900'
              }`}
            >
              {carousel.manualPaused ? '继续轮播' : '暂停轮播'}
            </button>
          ) : null}

          {screen.scenes.map((scene) => {
            const active = scene.id === sceneId
            return (
              <button
                key={scene.id}
                onClick={() => setSceneId(scene.id)}
                className={`rounded-md px-4 py-1.5 text-xs shadow-sm backdrop-blur transition ${
                  active
                    ? 'bg-blue-500 text-white'
                    : 'bg-white/85 text-gray-600 hover:bg-white hover:text-gray-900'
                }`}
              >
                {scene.name}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
