import type { ScreenSchema, ScreenTemplate } from '../types/screen'
import { DEFAULT_VIEWPORT } from '../engine/schema'
import { layer, scene, source, titleLayer } from './helpers'

const kpiSources = [
  source('cc-kpi-1', '今日事件总量', 'static', {
    data: [{ name: '今日事件总量', value: 1286, compare: 12.4 }],
  }),
  source('cc-kpi-2', '在办工单', 'static', { data: [{ name: '在办工单', value: 342, compare: -6.8 }] }),
  source('cc-kpi-3', '平均响应时长', 'static', {
    data: [{ name: '平均响应时长', value: 4.6, compare: -11.2 }],
  }),
  source('cc-kpi-4', '在线感知设备', 'static', {
    data: [{ name: '在线感知设备', value: 8764, compare: 3.1 }],
  }),
]

const districtSource = source('cc-ds-district', '各区事件分布', 'mock', {
  categories: ['上城区', '拱墅区', '西湖区', '滨江区', '萧山区', '余杭区'],
  min: 40,
  max: 160,
})

const trendSource = source('cc-ds-trend', '24小时趋势', 'static', {
  data: [
    { name: '00时', value: 32 },
    { name: '02时', value: 24 },
    { name: '04时', value: 18 },
    { name: '06时', value: 41 },
    { name: '08时', value: 96 },
    { name: '10时', value: 128 },
    { name: '12时', value: 142 },
    { name: '14时', value: 118 },
    { name: '16时', value: 134 },
    { name: '18时', value: 152 },
    { name: '20时', value: 108 },
    { name: '22时', value: 64 },
  ],
})

const typeSource = source('cc-ds-type', '事件类型占比', 'static', {
  data: [
    { name: '交通拥堵', value: 328 },
    { name: '环境卫生', value: 264 },
    { name: '市政设施', value: 196 },
    { name: '安全隐患', value: 148 },
    { name: '其他', value: 96 },
  ],
})

const eventSource = source('cc-ds-events', '实时事件流转', 'static', {
  data: [
    { time: '14:32', name: '文晖路口积水告警', level: 'Ⅱ级', status: '处置中' },
    { time: '14:18', name: '环城北路井盖位移', level: 'Ⅲ级', status: '已派单' },
    { time: '13:56', name: '钱江新城消防通道占用', level: 'Ⅱ级', status: '处置中' },
    { time: '13:41', name: '文三路广告牌倾斜', level: 'Ⅲ级', status: '已完成' },
    { time: '13:20', name: '南山路积水监测超阈', level: 'Ⅱ级', status: '已完成' },
    { time: '12:58', name: '火车东站客流预警', level: 'Ⅰ级', status: '处置中' },
  ],
})

const radarSource = source('cc-ds-radar', '治理能力评估', 'static', {
  data: [
    { name: '感知覆盖', value: 86, series: '本区' },
    { name: '响应时效', value: 78, series: '本区' },
    { name: '处置闭环', value: 92, series: '本区' },
    { name: '协同联动', value: 74, series: '本区' },
    { name: '资源保障', value: 81, series: '本区' },
    { name: '感知覆盖', value: 72, series: '全市平均' },
    { name: '响应时效', value: 69, series: '全市平均' },
    { name: '处置闭环', value: 80, series: '全市平均' },
    { name: '协同联动', value: 66, series: '全市平均' },
    { name: '资源保障', value: 71, series: '全市平均' },
  ],
})

const geo3dSource = source('cc-ds-geo3d', '重点区域三维数据', 'static', {
  data: [
    { name: '上城', value: 92 },
    { name: '拱墅', value: 74 },
    { name: '西湖', value: 61 },
    { name: '滨江', value: 83 },
    { name: '萧山', value: 55 },
    { name: '余杭', value: 68 },
  ],
})

const scene1 = scene({
  id: 'cc-scene-overview',
  name: '总体态势',
  description: '一屏总览城市运行核心指标、事件结构与三维态势',
  dataSources: [
    ...kpiSources,
    districtSource,
    trendSource,
    typeSource,
    eventSource,
    radarSource,
    geo3dSource,
  ],
  layers: [
    titleLayer('cc-s1-title', '城市运行指挥中心 · 总体态势', 'CITY OPERATION COMMAND CENTER'),
    layer('cc-s1-kpi1', 'indicator.metric', '事件总量', [44, 104, 440, 110], {
      label: '今日事件总量',
      unit: '件',
    }, { data: { mode: 'query', sourceId: 'cc-kpi-1' } }),
    layer('cc-s1-kpi2', 'indicator.metric', '在办工单', [508, 104, 440, 110], {
      label: '在办工单',
      unit: '件',
    }, { data: { mode: 'query', sourceId: 'cc-kpi-2' } }),
    layer('cc-s1-kpi3', 'indicator.metric', '平均响应', [972, 104, 440, 110], {
      label: '平均响应时长',
      unit: '分钟',
      precision: 1,
    }, { data: { mode: 'query', sourceId: 'cc-kpi-3' } }),
    layer('cc-s1-kpi4', 'indicator.metric', '在线设备', [1436, 104, 440, 110], {
      label: '在线感知设备',
      unit: '台',
    }, { data: { mode: 'query', sourceId: 'cc-kpi-4' } }),
    layer('cc-s1-line', 'chart.line', '24小时趋势', [40, 240, 460, 300], {
      title: '24小时事件趋势',
      unit: '件',
      showLegend: false,
    }, { data: { mode: 'query', sourceId: 'cc-ds-trend' } }),
    layer('cc-s1-3d', 'scene3d', '重点区域三维态势', [520, 240, 880, 300], {
      title: '重点区域三维态势',
    }, { data: { mode: 'query', sourceId: 'cc-ds-geo3d' } }),
    layer('cc-s1-pie', 'chart.pie', '事件类型占比', [1420, 240, 460, 300], {
      title: '事件类型占比',
      legendPosition: 'right',
    }, { data: { mode: 'query', sourceId: 'cc-ds-type' } }),
    layer('cc-s1-table', 'table.scroll', '实时事件流转', [40, 560, 460, 480], {
      title: '实时事件流转',
      columns: [
        { key: 'time', label: '时间' },
        { key: 'name', label: '事件' },
        { key: 'level', label: '等级' },
        { key: 'status', label: '状态' },
      ],
      maxRows: 10,
    }, { data: { mode: 'query', sourceId: 'cc-ds-events' } }),
    layer('cc-s1-bar', 'chart.bar', '各区事件分布', [520, 560, 880, 480], {
      title: '各区事件分布（点击联动右侧面板）',
      unit: '件',
      barWidth: 26,
      showLabel: true,
    }, { data: { mode: 'query', sourceId: 'cc-ds-district' } }),
    layer('cc-s1-gauge', 'chart.gauge', '整体处置率', [1420, 560, 460, 230], {
      title: '整体处置率',
      unit: '%',
      max: 100,
    }, { data: { mode: 'static', staticData: [{ name: '处置率', value: 92.4 }] } }),
    layer('cc-s1-radar', 'chart.radar', '治理能力评估', [1420, 810, 460, 230], {
      title: '治理能力评估',
    }, { data: { mode: 'query', sourceId: 'cc-ds-radar' } }),
  ],
  interactions: [
    {
      id: 'cc-rule-district',
      name: '区域点击联动类型占比与事件列表',
      enabled: true,
      from: { layerId: 'cc-s1-bar', event: 'click', field: 'name' },
      action: { type: 'filter', targetLayerIds: ['cc-s1-pie', 'cc-s1-table'] },
    },
  ],
})

const scene2 = scene({
  id: 'cc-scene-region',
  name: '区域分析',
  description: '区域维度的事件排名、趋势对比与治理指标',
  dataSources: [districtSource, trendSource, radarSource, eventSource],
  layers: [
    titleLayer('cc-s2-title', '城市运行指挥中心 · 区域分析', 'REGION ANALYSIS'),
    layer('cc-s2-rank', 'chart.bar', '区域排名', [40, 120, 600, 360], {
      title: '重点区域事件排名',
      unit: '件',
      horizontal: true,
      showLabel: true,
    }, { data: { mode: 'query', sourceId: 'cc-ds-district' } }),
    layer('cc-s2-trend', 'chart.line', '区域趋势', [660, 120, 600, 360], {
      title: '区域事件趋势对比',
      unit: '件',
    }, { data: { mode: 'query', sourceId: 'cc-ds-trend' } }),
    layer('cc-s2-radar', 'chart.radar', '指标对比', [1280, 120, 600, 360], {
      title: '治理指标对比',
    }, { data: { mode: 'query', sourceId: 'cc-ds-radar' } }),
    layer('cc-s2-table', 'table.scroll', '区域明细', [40, 500, 880, 540], {
      title: '区域事件明细',
      columns: [
        { key: 'time', label: '时间' },
        { key: 'name', label: '事件' },
        { key: 'level', label: '等级' },
        { key: 'status', label: '状态' },
      ],
      maxRows: 12,
    }, { data: { mode: 'query', sourceId: 'cc-ds-events' } }),
    layer('cc-s2-compare', 'chart.bar', '同比变化', [940, 500, 520, 540], {
      title: '事件量同比变化',
      unit: '%',
      showLabel: true,
    }, {
      data: {
        mode: 'static',
        staticData: [
          { name: '上城区', value: 12 },
          { name: '拱墅区', value: -4 },
          { name: '西湖区', value: 8 },
          { name: '滨江区', value: 15 },
          { name: '萧山区', value: -9 },
          { name: '余杭区', value: 6 },
        ],
      },
    }),
    layer('cc-s2-gauge', 'chart.gauge', '响应达标率', [1480, 500, 400, 540], {
      title: '响应达标率',
      unit: '%',
      max: 100,
    }, { data: { mode: 'static', staticData: [{ name: '达标率', value: 88.6 }] } }),
  ],
  interactions: [
    {
      id: 'cc-rule-rank',
      name: '排名点击联动趋势',
      enabled: true,
      from: { layerId: 'cc-s2-rank', event: 'click', field: 'name' },
      action: { type: 'filter', targetLayerIds: ['cc-s2-trend'] },
    },
  ],
})

const scene3 = scene({
  id: 'cc-scene-handle',
  name: '事件处置',
  description: '工单流转、处置时长与资源调度',
  dataSources: [eventSource, trendSource, typeSource, ...kpiSources],
  layers: [
    titleLayer('cc-s3-title', '城市运行指挥中心 · 事件处置', 'EVENT DISPOSAL'),
    layer('cc-s3-kpi1', 'indicator.metric', '待处置', [44, 104, 440, 110], {
      label: '待处置工单',
      unit: '件',
    }, { data: { mode: 'query', sourceId: 'cc-kpi-1' } }),
    layer('cc-s3-kpi2', 'indicator.metric', '处置中', [508, 104, 440, 110], {
      label: '处置中工单',
      unit: '件',
    }, { data: { mode: 'query', sourceId: 'cc-kpi-2' } }),
    layer('cc-s3-kpi3', 'indicator.metric', '平均时长', [972, 104, 440, 110], {
      label: '平均处置时长',
      unit: '小时',
      precision: 1,
    }, { data: { mode: 'query', sourceId: 'cc-kpi-3' } }),
    layer('cc-s3-kpi4', 'indicator.metric', '设备在线', [1436, 104, 440, 110], {
      label: '在线感知设备',
      unit: '台',
    }, { data: { mode: 'query', sourceId: 'cc-kpi-4' } }),
    layer('cc-s3-table', 'table.scroll', '处置工单', [40, 240, 940, 800], {
      title: '处置工单流转',
      columns: [
        { key: 'time', label: '时间' },
        { key: 'name', label: '事件' },
        { key: 'level', label: '等级' },
        { key: 'status', label: '状态' },
      ],
      maxRows: 14,
      rowHeight: 40,
    }, { data: { mode: 'query', sourceId: 'cc-ds-events' } }),
    layer('cc-s3-line', 'chart.line', '处置时长趋势', [1000, 240, 880, 300], {
      title: '处置时长趋势',
      unit: '分钟',
    }, { data: { mode: 'query', sourceId: 'cc-ds-trend' } }),
    layer('cc-s3-pie', 'chart.pie', '处置结构', [1000, 560, 420, 480], {
      title: '处置结构',
      donut: true,
      legendPosition: 'bottom',
    }, { data: { mode: 'query', sourceId: 'cc-ds-type' } }),
    layer('cc-s3-gauge', 'chart.gauge', '闭环率', [1440, 560, 440, 230], {
      title: '事件闭环率',
      unit: '%',
      max: 100,
    }, { data: { mode: 'static', staticData: [{ name: '闭环率', value: 95.2 }] } }),
    layer('cc-s3-3d', 'scene3d', '资源调度三维', [1440, 810, 440, 230], {
      title: '资源调度分布',
      preset: 'grid',
    }, { data: { mode: 'query', sourceId: 'cc-ds-events' } }),
  ],
})

const schema: ScreenSchema = {
  schemaVersion: '1.0.0',
  id: 'tpl-command-center',
  name: '城市运行指挥中心',
  description: '面向城市治理的一屏统览模板，覆盖总体态势、区域分析与事件处置三个场景。',
  scenario: '指挥中心',
  tags: ['城市治理', '一屏统览', '联动下钻', '三维态势'],
  theme: 'tech-blue',
  viewport: { ...DEFAULT_VIEWPORT },
  scenes: [scene1, scene2, scene3],
  defaultSceneId: scene1.id,
  carousel: { enabled: true, interval: 12000 },
  author: 'CanvasCode Screen',
  version: '1.0.0',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

export const commandCenterTemplate: ScreenTemplate = {
  id: 'tpl-command-center',
  name: '城市运行指挥中心',
  scenario: '指挥中心',
  description: '一屏统览城市运行指标，内置区域下钻联动与三维态势，适合政务 / 城管指挥场景。',
  tags: ['指挥中心', '城市治理', '联动下钻'],
  cover: ['#0b2a5b', '#3ddcff'],
  schema,
}
