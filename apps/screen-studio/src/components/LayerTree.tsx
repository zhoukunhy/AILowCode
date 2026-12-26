'use client'

import { useStudioStore, useActiveScene } from '@/store/studioStore'

export function LayerTree() {
  const scene = useActiveScene()
  const selectedLayerId = useStudioStore((state) => state.selectedLayerId)
  const selectLayer = useStudioStore((state) => state.selectLayer)
  const removeLayer = useStudioStore((state) => state.removeLayer)
  const updateLayerMeta = useStudioStore((state) => state.updateLayerMeta)
  const moveLayerZ = useStudioStore((state) => state.moveLayerZ)

  const layers = [...scene.layers].sort((a, b) => b.zIndex - a.zIndex)

  return (
    <div className="flex flex-col gap-1 p-3">
      {layers.length === 0 ? (
        <p className="p-4 text-center text-xs text-gray-400">当前场景还没有图层，从上方组件库添加</p>
      ) : null}

      {layers.map((layer) => {
        const active = layer.id === selectedLayerId
        return (
          <div
            key={layer.id}
            onClick={() => selectLayer(layer.id)}
            className={`group flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition ${
              active
                ? 'border-blue-300 bg-blue-50 text-blue-700'
                : 'border-transparent text-gray-700 hover:border-gray-200 hover:bg-gray-50'
            }`}
          >
            <span className="w-8 shrink-0 truncate text-[10px] text-gray-400">{layer.type.split('.')[1] ?? layer.type}</span>
            <span className="flex-1 truncate">{layer.name}</span>

            <button
              onClick={(event) => {
                event.stopPropagation()
                updateLayerMeta(layer.id, { visible: !layer.visible })
              }}
              className={`shrink-0 text-[10px] ${layer.visible ? 'text-blue-600' : 'text-gray-400'}`}
              title="显示 / 隐藏"
            >
              {layer.visible ? '显示' : '隐藏'}
            </button>

            <div className="hidden shrink-0 gap-1 group-hover:flex">
              <button
                onClick={(event) => {
                  event.stopPropagation()
                  moveLayerZ(layer.id, 1)
                }}
                className="text-[10px] text-gray-400 hover:text-gray-700"
                title="上移一层"
              >
                ↑
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation()
                  moveLayerZ(layer.id, -1)
                }}
                className="text-[10px] text-gray-400 hover:text-gray-700"
                title="下移一层"
              >
                ↓
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation()
                  removeLayer(layer.id)
                }}
                className="text-[10px] text-gray-400 hover:text-red-500"
                title="删除"
              >
                ✕
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
