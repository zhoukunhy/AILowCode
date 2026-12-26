import type { DataRow } from '@ai-lowcode/screen-core'

export interface GeoPointFields {
  lngField?: string
  latField?: string
  nameField?: string
  valueField?: string
}

export interface GeoPoint {
  name: string
  value: number
  lng: number
  lat: number
  row: DataRow
}

/** 从数据行提取经纬度点位，兼容 lng/lat 与 longitude/latitude 字段 */
export function extractGeoPoints(rows: DataRow[], fields: GeoPointFields = {}): GeoPoint[] {
  const lngField = fields.lngField || 'lng'
  const latField = fields.latField || 'lat'
  const nameField = fields.nameField || 'name'
  const valueField = fields.valueField || 'value'

  const points: GeoPoint[] = []
  rows.forEach((row) => {
    const lng = toFiniteNumber(pick(row, lngField, ['longitude', 'lng', 'lon']))
    const lat = toFiniteNumber(pick(row, latField, ['latitude', 'lat']))
    if (lng === null || lat === null) return

    points.push({
      name: String(row[nameField] ?? row.name ?? `${lng.toFixed(3)}, ${lat.toFixed(3)}`),
      value: toFiniteNumber(pick(row, valueField, ['value'])) ?? 0,
      lng,
      lat,
      row,
    })
  })
  return points
}

function pick(row: DataRow, field: string, fallbacks: string[]): unknown {
  const direct = row[field]
  if (direct !== undefined && direct !== null && direct !== '') return direct
  for (const key of fallbacks) {
    const value = row[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return undefined
}

function toFiniteNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

/** hex 颜色转 rgba，用于地图区域半透明填充 */
export function hexToRgba(hex: string, alpha: number): string {
  const value = hex.trim()
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)
  if (!match) return value
  let raw = match[1]
  if (raw.length === 3) {
    raw = raw
      .split('')
      .map((char) => char + char)
      .join('')
  }
  const r = parseInt(raw.slice(0, 2), 16)
  const g = parseInt(raw.slice(2, 4), 16)
  const b = parseInt(raw.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
