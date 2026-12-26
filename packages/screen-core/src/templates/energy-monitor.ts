import type { ScreenSchema, ScreenTemplate } from '../types/screen'
import { DEFAULT_VIEWPORT } from '../engine/schema'
import { layer, scene, source, titleLayer } from './helpers'

const kpiSources = [
  source('en-kpi-1', '今日用电量', 'static', { data: [{ name: '今日用电量', value: 128640, compare: -5.2 }] }),
  source('en-kpi-2', '今日用水量', 'static', { data: [{ name: '今日用水量', value: 3268, compare: 2.6 }] }),
  source('en-kpi-3', '碳排放量', 'static', { data: [{ name: '碳排放量', value: 72.4, compare: -8.1 }] }),
  source('en-kpi-4', '综合节能率', 'static', { data: [{ name: '综合节能率', value: 12.8, compare: 1.4 }] }),
]

const loadSource = source('en-ds-load', '24小时负荷曲线', 'static', {
  data: [
    { name: '00时', value: 4200 },
    { name: '03时', value: 3600 },
    { name: '06时', value: 5100 },
    { name: '09时', value: 9400 },
    { name: '12时', value: 10200 },
    { name: '15时', value: 9800 },
    { name: '18时', value: 11200 },
    { name: '21时', value: 7600 },
  ],
})

const buildingSource = source('en-ds-building', '各楼栋能耗', 'mock', {
  categories: ['A座研发楼', 'B座办公楼', 'C座实验楼', 'D座宿舍', 'E座厂房'],
  min: 1200,
  max: 4800,
})

const structureSource = source('en-ds-structure', '能源结构', 'static', {
  data: [
    { name: '市电', value: 62 },
    { name: '光伏', value: 21 },
    { name: '储能', value: 11 },
    { name: '燃气', value: 6 },
  ],
})

const alarmSource = source('en-ds-alarm', '设备告警', 'static', {
  data: [
    { time: '15:02', name: 'C座空调主机高压告警', level: '严重', status: '处理中' },
    { time: '14:47', name: 'A座光伏逆变器离线', level: '一般', status: '已派单' },
    { time: '14:05', name: 'B座配电柜温度超阈', level: '严重', status: '处理中' },
    { time: '13:36', name: 'D座水表读数异常', level: '提示', status: '已恢复' },
    { time: '12:58', name: 'E座空压机负载过高', level: '一般', status: '已恢复' },
  ],
})

const radarSource = source('en-ds-radar', '用能质量', 'static', {
  data: [
    { name: '供电稳定', value: 94, series: '本月' },
    { name: '能效水平', value: 82, series: '本月' },
    { name: '设备健康', value: 88, series: '本月' },
    { name: '清洁能源占比', value: 68, series: '本月' },
    { name: '峰谷优化', value: 76, series: '本月' },
    { name: '供电稳定', value: 88, series: '上月' },
    { name: '能效水平', value: 74, series: '上月' },
    { name: '设备健康', value: 83, series: '上月' },
    { name: '清洁能源占比', value: 57, series: '上月' },
    { name: '峰谷优化', value: 69, series: '上月' },
  ],
})

const device3dSource = source('en-ds-device3d', '机房三维数据', 'static', {
  data: [
    { name: 'A区', value: 88 },
    { name: 'B区', value: 71 },
    { name: 'C区', value: 94 },
    { name: 'D区', value: 62 },
    { name: 'E区', value: 79 },
  ],
})

const scene1 = scene({
  id: 'en-scene-overview',
  name: '能耗总览',
  description: '能耗指标、负荷曲线、能源结构与设备告警一屏统览',
  dataSources: [...kpiSources, loadSource, buildingSource, structureSource, alarmSource, radarSource],
  layers: [
    titleLayer('en-s1-title', '园区能源监测中心 · 能耗总览', 'ENERGY MONITORING'),
    layer('en-s1-kpi1', 'indicator.metric', '今日用电量', [44, 104, 440, 110], {
      label: '今日用电量',
      unit: 'kWh',
    }, { data: { mode: 'query', sourceId: 'en-kpi-1' } }),
    layer('en-s1-kpi2', 'indicator.metric', '今日用水量', [508, 104, 440, 110], {
      label: '今日用水量',
      unit: 't',
    }, { data: { mode: 'query', sourceId: 'en-kpi-2' } }),
    layer('en-s1-kpi3', 'indicator.metric', '碳排放量', [972, 104, 440, 110], {
      label: '碳排放量',
      unit: 'tCO₂',
      precision: 1,
    }, { data: { mode: 'query', sourceId: 'en-kpi-3' } }),
    layer('en-s1-kpi4', 'indicator.metric', '综合节能率', [1436, 104, 440, 110], {
      label: '综合节能率',
      unit: '%',
      precision: 1,
    }, { data: { mode: 'query', sourceId: 'en-kpi-4' } }),
    layer('en-s1-line', 'chart.line', '负荷曲线', [40, 240, 600, 300], {
      title: '24小时负荷曲线',
      unit: 'kW',
      showLegend: false,
    }, { data: { mode: 'query', sourceId: 'en-ds-load' } }),
    layer('en-s1-bar', 'chart.bar', '楼栋能耗', [660, 240, 600, 300], {
      title: '各楼栋能耗排名（点击联动告警列表）',
      unit: 'kWh',
      horizontal: true,
      showLabel: true,
    }, { data: { mode: 'query', sourceId: 'en-ds-building' } }),
    layer('en-s1-pie', 'chart.pie', '能源结构', [1280, 240, 600, 300], {
      title: '能源结构',
      donut: true,
      legendPosition: 'right',
    }, { data: { mode: 'query', sourceId: 'en-ds-structure' } }),
    layer('en-s1-area', 'chart.line', '近7日趋势', [40, 560, 880, 480], {
      title: '近7日能耗趋势',
      unit: 'kWh',
    }, {
      data: {
        mode: 'static',
        staticData: [
          { name: '周一', value: 102400, series: '用电' },
          { name: '周二', value: 108600, series: '用电' },
          { name: '周三', value: 98600, series: '用电' },
          { name: '周四', value: 112800, series: '用电' },
          { name: '周五', value: 118400, series: '用电' },
          { name: '周六', value: 86400, series: '用电' },
          { name: '周日', value: 79200, series: '用电' },
          { name: '周一', value: 2860, series: '用水' },
          { name: '周二', value: 3020, series: '用水' },
          { name: '周三', value: 2760, series: '用水' },
          { name: '周四', value: 3160, series: '用水' },
          { name: '周五', value: 3280, series: '用水' },
          { name: '周六', value: 2420, series: '用水' },
          { name: '周日', value: 2180, series: '用水' },
        ],
      },
    }),
    layer('en-s1-table', 'alert.list', '设备告警', [940, 560, 460, 480], {
      title: '设备告警',
      columns: [
        { key: 'time', label: '时间' },
        { key: 'name', label: '告警' },
        { key: 'level', label: '级别' },
        { key: 'status', label: '状态' },
      ],
      levelField: 'level',
      maxRows: 10,
    }, { data: { mode: 'query', sourceId: 'en-ds-alarm' } }),
    layer('en-s1-gauge', 'chart.gauge', '综合能效', [1420, 560, 460, 230], {
      title: '综合能效比',
      unit: '',
      max: 5,
      precision: 2,
    }, { data: { mode: 'static', staticData: [{ name: '能效比', value: 3.86 }] } }),
    layer('en-s1-radar', 'chart.radar', '用能质量', [1420, 810, 460, 230], {
      title: '用能质量对比',
    }, { data: { mode: 'query', sourceId: 'en-ds-radar' } }),
  ],
  interactions: [
    {
      id: 'en-rule-building',
      name: '楼栋点击联动告警',
      enabled: true,
      from: { layerId: 'en-s1-bar', event: 'click', field: 'name' },
      action: { type: 'filter', targetLayerIds: ['en-s1-table'] },
    },
  ],
})

const scene2 = scene({
  id: 'en-scene-device',
  name: '设备运行',
  description: '机房三维态势与设备负载监控',
  dataSources: [device3dSource, loadSource, alarmSource, structureSource, ...kpiSources],
  layers: [
    titleLayer('en-s2-title', '园区能源监测中心 · 设备运行', 'DEVICE OPERATION'),
    layer('en-s2-kpi1', 'indicator.metric', '在线设备', [44, 104, 440, 110], {
      label: '在线设备',
      unit: '台',
    }, { data: { mode: 'static', staticData: [{ name: '在线设备', value: 1428, compare: 1.8 }] } }),
    layer('en-s2-kpi2', 'indicator.metric', '告警设备', [508, 104, 440, 110], {
      label: '告警设备',
      unit: '台',
    }, { data: { mode: 'static', staticData: [{ name: '告警设备', value: 26, compare: -12.5 }] } }),
    layer('en-s2-kpi3', 'indicator.metric', '设备健康度', [972, 104, 440, 110], {
      label: '设备健康度',
      unit: '%',
    }, { data: { mode: 'static', staticData: [{ name: '设备健康度', value: 93.4, compare: 0.6 }] } }),
    layer('en-s2-kpi4', 'indicator.metric', '平均负载', [1436, 104, 440, 110], {
      label: '平均负载',
      unit: '%',
    }, { data: { mode: 'static', staticData: [{ name: '平均负载', value: 68.2, compare: 4.3 }] } }),
    layer('en-s2-3d', 'scene3d', '机房三维', [40, 240, 880, 420], {
      title: '机房机柜负载三维',
    }, { data: { mode: 'query', sourceId: 'en-ds-device3d' } }),
    layer('en-s2-line', 'chart.line', '设备负载', [940, 240, 940, 420], {
      title: '设备负载曲线',
      unit: 'kW',
    }, { data: { mode: 'query', sourceId: 'en-ds-load' } }),
    layer('en-s2-table', 'table.scroll', '设备清单', [40, 680, 1200, 360], {
      title: '设备运行清单',
      columns: [
        { key: 'time', label: '时间' },
        { key: 'name', label: '设备事件' },
        { key: 'level', label: '级别' },
        { key: 'status', label: '状态' },
      ],
      maxRows: 8,
    }, { data: { mode: 'query', sourceId: 'en-ds-alarm' } }),
    layer('en-s2-pie', 'chart.pie', '设备状态', [1260, 680, 620, 360], {
      title: '设备状态分布',
      donut: true,
    }, { data: { mode: 'query', sourceId: 'en-ds-structure' } }),
  ],
})

const schema: ScreenSchema = {
  schemaVersion: '1.0.0',
  id: 'tpl-energy-monitor',
  name: '园区能源监测中心',
  description: '面向双碳与能耗管理的能源监测模板，覆盖能耗总览与设备运行两个场景。',
  scenario: '能源',
  tags: ['能耗监测', '双碳', '设备运维', '三维机房'],
  theme: 'emerald-energy',
  viewport: { ...DEFAULT_VIEWPORT },
  scenes: [scene1, scene2],
  defaultSceneId: scene1.id,
  carousel: { enabled: true, interval: 12000 },
  author: 'CanvasCode Screen',
  version: '1.0.0',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

export const energyMonitorTemplate: ScreenTemplate = {
  id: 'tpl-energy-monitor',
  name: '园区能源监测中心',
  scenario: '能源',
  description: '能耗指标、负荷曲线与设备三维态势，适合园区 / 工厂能源管理场景。',
  tags: ['能源', '设备运维', '三维机房'],
  cover: ['#073b33', '#7cf7c1'],
  schema,
}
