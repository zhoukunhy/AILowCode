'use client'

import { useEffect, useState } from 'react'
import { createId, getWidgetDefinition } from '@ai-lowcode/screen-core'
import type {
  InteractionActionType,
  InteractionEvent,
  LayerNode,
  PropField,
  ScreenScene,
} from '@ai-lowcode/screen-core'
import { useActiveScene, useStudioStore } from '@/store/studioStore'

type InspectorTab = 'props' | 'data' | 'linkage' | 'scene'

const TABS: Array<{ key: InspectorTab; label: string }> = [
  { key: 'props', label: '属性' },
  { key: 'data', label: '数据' },
  { key: 'linkage', label: '联动' },
  { key: 'scene', label: '场景' },
]

export function InspectorPanel() {
  const scene = useActiveScene()
  const screen = useStudioStore((state) => state.screen)
  const selectedLayerId = useStudioStore((state) => state.selectedLayerId)
  const [tab, setTab] = useState<InspectorTab>('props')

  const layer = scene.layers.find((item) => item.id === selectedLayerId)

  return (
    <aside className="flex w-[320px] shrink-0 flex-col border-l border-gray-200 bg-white">
      <div className="flex gap-1 border-b border-gray-200 p-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`tab flex-1 text-xs ${tab === item.key ? 'tab-active' : ''}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-3">
        {tab === 'scene' ? (
          <SceneTab scene={scene} />
        ) : !layer ? (
          <p className="mt-10 text-center text-xs text-gray-400">在画布或图层树中选择一个图层</p>
        ) : tab === 'props' ? (
          <PropsTab layer={layer} />
        ) : tab === 'data' ? (
          <DataTab layer={layer} scene={scene} />
        ) : (
          <LinkageTab layer={layer} scene={scene} allScenes={screen.scenes} />
        )}
      </div>
    </aside>
  )
}

function PropsTab({ layer }: { layer: LayerNode }) {
  const updateLayerMeta = useStudioStore((state) => state.updateLayerMeta)
  const updateLayerRect = useStudioStore((state) => state.updateLayerRect)
  const updateLayerProps = useStudioStore((state) => state.updateLayerProps)
  const duplicateLayer = useStudioStore((state) => state.duplicateLayer)
  const removeLayer = useStudioStore((state) => state.removeLayer)

  const definition = getWidgetDefinition(layer.type)

  return (
    <div className="flex flex-col gap-5">
      <Section title={`${definition?.name ?? layer.type}`}>
        <Row label="图层名称">
          <input
            className="field"
            value={layer.name}
            onChange={(event) => updateLayerMeta(layer.id, { name: event.target.value })}
          />
        </Row>
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="X" value={layer.rect.x} onChange={(x) => updateLayerRect(layer.id, { x })} />
          <NumberField label="Y" value={layer.rect.y} onChange={(y) => updateLayerRect(layer.id, { y })} />
          <NumberField
            label="宽"
            value={layer.rect.width}
            onChange={(width) => updateLayerRect(layer.id, { width })}
          />
          <NumberField
            label="高"
            value={layer.rect.height}
            onChange={(height) => updateLayerRect(layer.id, { height })}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={layer.visible}
              onChange={(event) => updateLayerMeta(layer.id, { visible: event.target.checked })}
              className="h-3.5 w-3.5 accent-blue-500"
            />
            显示图层
          </label>
          <span className="text-gray-400">zIndex {layer.zIndex}</span>
        </div>
      </Section>

      {definition?.propSchema && definition.propSchema.length > 0 ? (
        <Section title="组件属性">
          {definition.propSchema.map((field) => (
            <Row key={field.key} label={field.label}>
              <PropInput
                field={field}
                value={layer.props[field.key]}
                onChange={(value) => updateLayerProps(layer.id, { [field.key]: value })}
              />
            </Row>
          ))}
        </Section>
      ) : null}

      <div className="flex gap-2">
        <button className="btn flex-1" onClick={() => duplicateLayer(layer.id)}>
          复制图层
        </button>
        <button
          className="btn flex-1 text-red-500 hover:text-red-600"
          onClick={() => removeLayer(layer.id)}
        >
          删除图层
        </button>
      </div>
    </div>
  )
}

function DataTab({ layer, scene }: { layer: LayerNode; scene: ScreenScene }) {
  const updateLayerData = useStudioStore((state) => state.updateLayerData)
  const openDataSourceModal = useStudioStore((state) => state.openDataSourceModal)
  const binding = layer.data
  const mapping = binding?.fieldMapping ?? {}

  return (
    <div className="flex flex-col gap-4">
      <Section title="数据源绑定">
        <Row label="数据源">
          <select
            className="field"
            value={binding?.sourceId ?? ''}
            onChange={(event) => {
              const selected = scene.dataSources.find((item) => item.id === event.target.value)
              updateLayerData(layer.id, {
                sourceId: event.target.value || undefined,
                mode: selected ? (selected.type === 'websocket' ? 'stream' : 'query') : 'static',
              })
            }}
          >
            <option value="">不绑定（使用静态数据）</option>
            {scene.dataSources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.name} · {source.type}
              </option>
            ))}
          </select>
        </Row>
        <button className="btn w-full text-xs" onClick={openDataSourceModal}>
          管理数据源（新增 / 编辑 / 测试连接）
        </button>
        <NumberField
          label="刷新间隔(ms)"
          value={binding?.refreshInterval ?? 0}
          onChange={(refreshInterval) => updateLayerData(layer.id, { refreshInterval })}
        />
      </Section>

      <Section title="字段映射">
        <div className="grid grid-cols-3 gap-2">
          <MappingInput
            label="分类"
            value={String(mapping.category ?? '')}
            onChange={(category) =>
              updateLayerData(layer.id, { fieldMapping: { ...mapping, category: category || undefined } })
            }
          />
          <MappingInput
            label="数值"
            value={String(mapping.value ?? '')}
            onChange={(value) =>
              updateLayerData(layer.id, { fieldMapping: { ...mapping, value: value || undefined } })
            }
          />
          <MappingInput
            label="系列"
            value={String(mapping.series ?? '')}
            onChange={(series) =>
              updateLayerData(layer.id, { fieldMapping: { ...mapping, series: series || undefined } })
            }
          />
        </div>
        <p className="text-[11px] leading-5 text-gray-400">
          留空时按 name / value / series 自动识别，接口字段不同再手动指定。
        </p>
      </Section>

      <Section title="静态数据">
        <JsonField
          value={binding?.staticData ?? []}
          onChange={(staticData) => updateLayerData(layer.id, { staticData, mode: 'static' })}
        />
      </Section>
    </div>
  )
}

function LinkageTab({
  layer,
  scene,
  allScenes,
}: {
  layer: LayerNode
  scene: ScreenScene
  allScenes: ScreenScene[]
}) {
  const addInteraction = useStudioStore((state) => state.addInteraction)
  const removeInteraction = useStudioStore((state) => state.removeInteraction)

  const [event, setEvent] = useState<InteractionEvent>('click')
  const [field, setField] = useState('name')
  const [actionType, setActionType] = useState<InteractionActionType>('filter')
  const [targets, setTargets] = useState<string[]>([])
  const [sceneTarget, setSceneTarget] = useState(scene.id)

  const rules = scene.interactions.filter((rule) => rule.from.layerId === layer.id)

  const handleAdd = () => {
    addInteraction({
      id: createId('rule'),
      name: `${layer.name} 的联动`,
      enabled: true,
      from: { layerId: layer.id, event, field: field || undefined },
      action: {
        type: actionType,
        targetLayerIds: actionType === 'switchScene' ? [] : targets,
        sceneId: actionType === 'switchScene' ? sceneTarget : undefined,
      },
    })
    setTargets([])
  }

  return (
    <div className="flex flex-col gap-4">
      <Section title="已有联动">
        {rules.length === 0 ? (
          <p className="text-xs text-gray-400">该图层还没有联动规则</p>
        ) : (
          rules.map((rule) => (
            <div
              key={rule.id}
              className="flex items-center gap-2 rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs"
            >
              <span className="flex-1 text-gray-600">
                {rule.from.event} · {describeAction(rule.action.type)}
                {rule.action.targetLayerIds && rule.action.targetLayerIds.length > 0
                  ? ` → ${rule.action.targetLayerIds.length} 个图层`
                  : ''}
              </span>
              <button
                className="text-gray-400 hover:text-red-500"
                onClick={() => removeInteraction(rule.id)}
              >
                删除
              </button>
            </div>
          ))
        )}
      </Section>

      <Section title="新增联动">
        <Row label="触发事件">
          <select
            className="field"
            value={event}
            onChange={(e) => setEvent(e.target.value as InteractionEvent)}
          >
            <option value="click">click 点击</option>
            <option value="hover">hover 悬停</option>
            <option value="change">change 值变化</option>
          </select>
        </Row>
        <Row label="取值字段">
          <input className="field" value={field} onChange={(e) => setField(e.target.value)} />
        </Row>
        <Row label="联动动作">
          <select
            className="field"
            value={actionType}
            onChange={(e) => setActionType(e.target.value as InteractionActionType)}
          >
            <option value="filter">filter 过滤目标数据</option>
            <option value="highlight">highlight 高亮目标</option>
            <option value="refresh">refresh 刷新目标</option>
            <option value="switchScene">switchScene 切换场景</option>
          </select>
        </Row>

        {actionType === 'switchScene' ? (
          <Row label="目标场景">
            <select className="field" value={sceneTarget} onChange={(e) => setSceneTarget(e.target.value)}>
              {allScenes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Row>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-gray-500">目标图层（不选表示全部）</span>
            <div className="max-h-32 overflow-auto rounded border border-gray-200 p-1">
              {scene.layers
                .filter((item) => item.id !== layer.id)
                .map((item) => (
                  <label key={item.id} className="flex items-center gap-2 px-1 py-1 text-xs text-gray-600">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 accent-blue-500"
                      checked={targets.includes(item.id)}
                      onChange={(e) =>
                        setTargets((prev) =>
                          e.target.checked ? [...prev, item.id] : prev.filter((id) => id !== item.id)
                        )
                      }
                    />
                    {item.name}
                  </label>
                ))}
            </div>
          </div>
        )}

        <button className="btn-primary w-full" onClick={handleAdd}>
          添加联动规则
        </button>
      </Section>
    </div>
  )
}

function SceneTab({ scene }: { scene: ScreenScene }) {
  const updateSceneBackground = useStudioStore((state) => state.updateSceneBackground)
  const image = scene.backgroundImage
  const url = image?.url ?? ''
  const fit = image?.fit ?? 'cover'
  const opacity = image?.opacity ?? 1

  const setImage = (patch: Partial<NonNullable<ScreenScene['backgroundImage']>>) => {
    const next = { url, fit, opacity, ...patch }
    updateSceneBackground({ backgroundImage: next.url ? next : undefined })
  }

  return (
    <div className="flex flex-col gap-5">
      <Section title="场景背景">
        <Row label="底色">
          <div className="flex gap-2">
            <input
              type="color"
              className="h-8 w-10 rounded border border-gray-200 bg-transparent"
              value={scene.background || '#06142b'}
              onChange={(event) => updateSceneBackground({ background: event.target.value })}
            />
            <input
              className="field"
              value={scene.background ?? ''}
              placeholder="留空使用主题底色"
              onChange={(event) =>
                updateSceneBackground({ background: event.target.value || undefined })
              }
            />
          </div>
        </Row>
      </Section>

      <Section title="背景图">
        <Row label="图片地址">
          <input
            className="field"
            value={url}
            placeholder="https://... 或 /bg/scene.jpg"
            onChange={(event) => setImage({ url: event.target.value })}
          />
        </Row>
        <Row label="填充方式">
          <select
            className="field"
            value={fit}
            onChange={(event) => setImage({ fit: event.target.value as 'cover' | 'contain' | 'stretch' })}
          >
            <option value="cover">cover 裁剪铺满</option>
            <option value="contain">contain 完整显示</option>
            <option value="stretch">stretch 拉伸填满</option>
          </select>
        </Row>
        <Row label={`透明度 ${Math.round(opacity * 100)}%`}>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={opacity}
            className="accent-blue-500"
            onChange={(event) => setImage({ opacity: Number(event.target.value) })}
          />
        </Row>
        {url ? (
          <button
            className="btn text-xs"
            onClick={() => updateSceneBackground({ backgroundImage: undefined })}
          >
            清除背景图
          </button>
        ) : null}
        <p className="text-[11px] leading-5 text-gray-400">
          背景图叠加在底色之上、图层之下；相对路径指向 public 目录（如 /bg/energy.jpg）。
        </p>
      </Section>
    </div>
  )
}

function describeAction(type: InteractionActionType): string {
  const map: Record<InteractionActionType, string> = {
    filter: '过滤数据',
    highlight: '高亮',
    switchScene: '切换场景',
    setParams: '写入参数',
    refresh: '刷新',
  }
  return map[type]
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[11px] uppercase tracking-widest text-gray-400">{title}</h3>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-gray-500">{label}</span>
      {children}
    </label>
  )
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <Row label={label}>
      <input
        type="number"
        className="field"
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </Row>
  )
}

function MappingInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-gray-400">{label}</span>
      <input className="field" value={value} placeholder="自动" onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function PropInput({
  field,
  value,
  onChange,
}: {
  field: PropField
  value: unknown
  onChange: (value: unknown) => void
}) {
  if (field.type === 'boolean') {
    return (
      <input
        type="checkbox"
        className="h-4 w-4 accent-blue-500"
        checked={Boolean(value)}
        onChange={(event) => onChange(event.target.checked)}
      />
    )
  }

  if (field.type === 'number') {
    return (
      <input
        type="number"
        className="field"
        value={Number(value ?? 0)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    )
  }

  if (field.type === 'select') {
    return (
      <select className="field" value={String(value ?? '')} onChange={(event) => onChange(event.target.value)}>
        {field.options?.map((option) => (
          <option key={String(option.value)} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    )
  }

  if (field.type === 'color') {
    return (
      <div className="flex gap-2">
        <input
          type="color"
          className="h-8 w-10 rounded border border-gray-200 bg-transparent"
          value={String(value || '#3ddcff')}
          onChange={(event) => onChange(event.target.value)}
        />
        <input
          className="field"
          value={String(value ?? '')}
          placeholder="留空使用主题色"
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    )
  }

  if (field.type === 'json') {
    return <JsonField value={value} onChange={onChange} />
  }

  return <input className="field" value={String(value ?? '')} onChange={(event) => onChange(event.target.value)} />
}

function JsonField({ value, onChange }: { value: unknown; onChange: (value: unknown) => void }) {
  const [text, setText] = useState(() => JSON.stringify(value ?? null, null, 2))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setText(JSON.stringify(value ?? null, null, 2))
  }, [value])

  return (
    <div className="flex flex-col gap-1">
      <textarea
        className="field h-32 resize-y font-mono text-[11px] leading-5"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setError(null)
        }}
      />
      <div className="flex items-center gap-2">
        <button
          className="btn flex-1 text-xs"
          onClick={() => {
            try {
              onChange(JSON.parse(text) as unknown)
              setError(null)
            } catch (parseError) {
              setError(parseError instanceof Error ? parseError.message : 'JSON 解析失败')
            }
          }}
        >
          应用 JSON
        </button>
        {error ? <span className="text-[11px] text-red-500">格式错误</span> : null}
      </div>
    </div>
  )
}
