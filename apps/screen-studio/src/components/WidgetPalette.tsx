'use client'

import { useState } from 'react'
import { listWidgets, widgetCategories } from '@ai-lowcode/screen-core'
import { useStudioStore } from '@/store/studioStore'

export function WidgetPalette() {
  const addLayer = useStudioStore((state) => state.addLayer)
  const [category, setCategory] = useState('all')
  const widgets = listWidgets(category)

  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex flex-wrap gap-1">
        {widgetCategories.map((item) => (
          <button
            key={item.key}
            onClick={() => setCategory(item.key)}
            className={`tab text-xs ${category === item.key ? 'tab-active' : ''}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {widgets.map((widget) => (
          <button
            key={widget.type}
            onClick={() => addLayer(widget.type)}
            title={widget.description}
            className="flex flex-col items-start gap-1 rounded-md border border-gray-200 bg-white p-2 text-left transition hover:border-blue-400 hover:bg-blue-50/50"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded bg-blue-50 text-[11px] font-medium text-blue-600">
              {widget.icon}
            </span>
            <span className="text-xs text-gray-700">{widget.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
