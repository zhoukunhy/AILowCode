'use client'

import { useEffect, useRef, useState } from 'react'
import { useScreenTheme } from '../theme/ScreenThemeProvider'
import { useScreenData } from '../runtime/useScreenData'
import { WidgetPanel } from './WidgetPanel'
import { DataErrorBadge } from './DataStatus'
import type { WidgetProps } from './types'

interface Disposable {
  dispose: () => void
}

/**
 * 三维场景：three.js 基础能力封装（相机 / 灯光 / 数据驱动几何体 / GLTF 模型）。
 * 后续业务的三维模型、GIS、点位标注都在这个适配层内扩展，不污染大屏框架。
 */
export function ThreeSceneWidget({ layer }: WidgetProps) {
  const theme = useScreenTheme()
  const { data, error } = useScreenData(layer)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [modelState, setModelState] = useState<{
    status: 'idle' | 'loading' | 'ready' | 'error'
    message: string
  }>({ status: 'idle', message: '' })

  const props = layer.props
  const title = typeof props.title === 'string' ? props.title : undefined
  const showPanel = props.showPanel !== false
  const preset = String(props.preset ?? 'bar3d')
  const autoRotate = props.autoRotate !== false
  const rotateSpeed = Number(props.rotateSpeed ?? 0.35)
  const cameraHeight = Number(props.cameraHeight ?? 320)
  const cameraDistance = Number(props.cameraDistance ?? 620)
  const showGrid = props.showGrid !== false
  const modelUrl = String(props.modelUrl ?? '').trim()
  const modelScale = Number(props.modelScale ?? 0)
  const playAnimation = props.playAnimation !== false

  const fingerprint = data.map((row) => `${String(row.name)}:${String(row.value)}`).join('|')

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    let disposed = false
    let frame = 0
    let teardown: (() => void) | undefined

    void (async () => {
      const THREE = await import('three')
      if (disposed) return

      const width = element.clientWidth || 480
      const height = element.clientHeight || 320

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 6000)
      camera.position.set(0, cameraHeight, cameraDistance)
      camera.lookAt(0, preset === 'gltf' ? 80 : 40, 0)

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(width, height)
      element.appendChild(renderer.domElement)

      scene.add(new THREE.AmbientLight(0xffffff, 0.9))
      const directional = new THREE.DirectionalLight(0xffffff, 1.1)
      directional.position.set(220, 420, 260)
      scene.add(directional)

      const disposables: Disposable[] = []

      if (showGrid) {
        const grid = new THREE.GridHelper(620, 20, new THREE.Color(theme.chart.splitLine), new THREE.Color(theme.chart.splitLine))
        const materials = Array.isArray(grid.material) ? grid.material : [grid.material]
        materials.forEach((material) => disposables.push(material))
        disposables.push(grid.geometry)
        scene.add(grid)
      }

      const group = new THREE.Group()
      scene.add(group)

      const values = data.map((row) => Number(row.value) || 0)
      const maxValue = Math.max(1, ...values)

      let mixer: { update: (delta: number) => void; stopAllAction?: () => void } | undefined
      let disposeModel: (() => void) | undefined

      if (preset === 'gltf') {
        if (!modelUrl) {
          setModelState({ status: 'idle', message: '请配置 GLTF / GLB 模型地址' })
        } else {
          setModelState({ status: 'loading', message: '' })
          try {
            const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
            if (disposed) return
            const gltf = await new GLTFLoader().loadAsync(modelUrl)
            if (disposed) {
              disposeObject3D(gltf.scene)
              return
            }

            const model = gltf.scene
            const box = new THREE.Box3().setFromObject(model)
            const size = box.getSize(new THREE.Vector3())
            const center = box.getCenter(new THREE.Vector3())
            const maxDim = Math.max(size.x, size.y, size.z) || 1
            // modelScale 为 0 时按最长边自适应缩放到 300 场景单位
            const scale = modelScale > 0 ? modelScale : 300 / maxDim
            model.scale.setScalar(scale)
            // 模型水平居中，底部贴合地面网格
            model.position.set(
              -center.x * scale,
              -center.y * scale + (size.y * scale) / 2,
              -center.z * scale
            )
            group.add(model)
            disposeModel = () => disposeObject3D(model)

            if (playAnimation && gltf.animations.length > 0) {
              const nextMixer = new THREE.AnimationMixer(model)
              nextMixer.clipAction(gltf.animations[0]).play()
              mixer = nextMixer
            }
            setModelState({ status: 'ready', message: '' })
          } catch (loadError) {
            if (disposed) return
            setModelState({
              status: 'error',
              message: loadError instanceof Error ? loadError.message : '模型加载失败',
            })
          }
        }
      } else {
        setModelState({ status: 'idle', message: '' })
        if (preset === 'grid') {
          const geometry = new THREE.PlaneGeometry(560, 560, 24, 24)
          const position = geometry.attributes.position
          for (let i = 0; i < position.count; i += 1) {
            const value = values.length > 0 ? values[i % values.length] : 0
            position.setZ(i, (value / maxValue) * 70 * (i % 2 === 0 ? 1 : 0.55))
          }
          geometry.computeVertexNormals()
          const material = new THREE.MeshBasicMaterial({
            color: new THREE.Color(theme.brand.secondary),
            wireframe: true,
            transparent: true,
            opacity: 0.65,
          })
          const mesh = new THREE.Mesh(geometry, material)
          mesh.rotation.x = -Math.PI / 2
          disposables.push(geometry, material)
          group.add(mesh)
        } else {
          const spacing = 82
          values.forEach((value, index) => {
            const barHeight = 24 + (value / maxValue) * 220
            const geometry = new THREE.BoxGeometry(48, barHeight, 48)
            const color = new THREE.Color(theme.chart.palette[index % theme.chart.palette.length])
            const material = new THREE.MeshStandardMaterial({
              color,
              emissive: color.clone().multiplyScalar(0.4),
              metalness: 0.4,
              roughness: 0.32,
              transparent: true,
              opacity: 0.92,
            })
            const bar = new THREE.Mesh(geometry, material)
            bar.position.set((index - (values.length - 1) / 2) * spacing, barHeight / 2, 0)
            disposables.push(geometry, material)
            group.add(bar)
          })
        }
      }

      let lastTime = performance.now()
      const animate = () => {
        if (disposed) return
        const now = performance.now()
        const delta = Math.min((now - lastTime) / 1000, 0.1)
        lastTime = now
        if (autoRotate) {
          group.rotation.y += rotateSpeed * 0.004
        }
        mixer?.update(delta)
        renderer.render(scene, camera)
        frame = requestAnimationFrame(animate)
      }
      animate()

      const observer = new ResizeObserver(() => {
        const nextWidth = element.clientWidth
        const nextHeight = element.clientHeight
        if (!nextWidth || !nextHeight) return
        camera.aspect = nextWidth / nextHeight
        camera.updateProjectionMatrix()
        renderer.setSize(nextWidth, nextHeight)
      })
      observer.observe(element)

      teardown = () => {
        observer.disconnect()
        mixer?.stopAllAction?.()
        disposeModel?.()
        disposables.forEach((item) => item.dispose())
        renderer.dispose()
        renderer.domElement.remove()
      }
    })()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      teardown?.()
    }
  }, [
    fingerprint,
    preset,
    autoRotate,
    rotateSpeed,
    cameraHeight,
    cameraDistance,
    showGrid,
    modelUrl,
    modelScale,
    playAnimation,
    theme,
    data,
  ])

  const modelHint =
    preset === 'gltf' && modelState.status !== 'ready'
      ? modelState.message || (modelState.status === 'loading' ? '模型加载中…' : '')
      : ''

  return (
    <WidgetPanel title={title} panel={showPanel} contentStyle={{ overflow: 'hidden' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {modelHint ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
            textAlign: 'center',
            fontSize: 12,
            lineHeight: 1.6,
            color: modelState.status === 'error' ? theme.brand.accent : theme.text.muted,
            pointerEvents: 'none',
          }}
        >
          {modelHint}
        </div>
      ) : null}
      <DataErrorBadge error={error} hasData={data.length > 0} />
    </WidgetPanel>
  )
}

interface DisposableLike {
  dispose?: () => void
}

interface Object3DLike {
  traverse: (callback: (object: unknown) => void) => void
}

/** 释放 GLTF 模型占用的几何体、材质与贴图，避免切换场景后显存泄漏 */
function disposeObject3D(root: Object3DLike): void {
  root.traverse((object) => {
    const node = object as {
      geometry?: DisposableLike
      material?: DisposableLike | DisposableLike[]
    }
    node.geometry?.dispose?.()
    const materials = Array.isArray(node.material)
      ? node.material
      : node.material
        ? [node.material]
        : []
    materials.forEach((material) => {
      const textures = material as DisposableLike & Record<string, unknown>
      ;['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap'].forEach(
        (key) => {
          const texture = textures[key] as DisposableLike | undefined
          texture?.dispose?.()
        }
      )
      material.dispose?.()
    })
  })
}
