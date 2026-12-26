import type { ScreenSchema, ScreenTemplate } from '../types/screen'
import { DEFAULT_VIEWPORT } from '../engine/schema'
import { layer, scene, source, titleLayer } from './helpers'

const kpiSources = [
  source('pk-kpi-1', '入驻企业', 'static', { data: [{ name: '入驻企业', value: 386, compare: 4.2 }] }),
  source('pk-kpi-2', '今日客流', 'static', { data: [{ name: '今日客流', value: 12480, compare: 8.6 }] }),
  source('pk-kpi-3', '车位占用率', 'static', { data: [{ name: '车位占用率', value: 76.4, compare: 3.2 }] }),
  source('pk-kpi-4', '今日告警', 'static', { data: [{ name: '今日告警', value: 18, compare: -22.4 }] }),
]

const industrySource = source('pk-ds-industry', '产业类型', 'static', {
  data: [
    { name: '数字科技', value: 126 },
    { name: '智能制造', value: 94 },
    { name: '生命健康', value: 68 },
    { name: '现代服务', value: 56 },
    { name: '其他', value: 42 },
  ],
})

const flowSource = source('pk-ds-flow', '客流趋势', 'static', {
  data: [
    { name: '08时', value: 620, series: '入园' },
    { name: '10时', value: 1420, series: '入园' },
    { name: '12时', value: 1860, series: '入园' },
    { name: '14时', value: 1620, series: '入园' },
    { name: '16时', value: 1980, series: '入园' },
    { name: '18时', value: 1240, series: '入园' },
    { name: '08时', value: 180, series: '离园' },
    { name: '10时', value: 460, series: '离园' },
    { name: '12时', value: 980, series: '离园' },
    { name: '14时', value: 1260, series: '离园' },
    { name: '16时', value: 1520, series: '离园' },
    { name: '18时', value: 2280, series: '离园' },
  ],
})

const companySource = source('pk-ds-company', '企业动态', 'static', {
  data: [
    { time: '15:10', name: '星链科技完成B轮融资', value: 3200, status: '已公示' },
    { time: '14:26', name: '智造云谷新增入驻12家', value: 12, status: '已签约' },
    { time: '13:48', name: '生命健康园企业扩租', value: 860, status: '审核中' },
    { time: '12:32', name: '数字港企业迁出预警', value: 2, status: '跟进中' },
    { time: '11:20', name: '园区重点企业走访完成', value: 46, status: '已完成' },
  ],
})

const park3dSource = source('pk-ds-park3d', '园区三维数据', 'static', {
  data: [
    { name: 'A栋', value: 82 },
    { name: 'B栋', value: 68 },
    { name: 'C栋', value: 91 },
    { name: 'D栋', value: 57 },
    { name: 'E栋', value: 74 },
    { name: 'F栋', value: 63 },
  ],
})

const securitySource = source('pk-ds-security', '安防事件', 'static', {
  data: [
    { time: '15:32', name: '东门访客异常聚集', level: '高', status: '处置中' },
    { time: '15:06', name: 'B2 车库烟感告警', level: '高', status: '已核实' },
    { time: '14:44', name: 'C栋消防门长时间开启', level: '中', status: '已处置' },
    { time: '14:12', name: '西侧周界翻越预警', level: '高', status: '处置中' },
    { time: '13:38', name: '访客车牌识别失败', level: '低', status: '已处置' },
    { time: '13:02', name: 'A栋电梯困人告警', level: '高', status: '已处置' },
  ],
})

const scene1 = scene({
  id: 'pk-scene-overview',
  name: '园区概览',
  description: '园区经营、客流与楼栋三维态势',
  dataSources: [...kpiSources, industrySource, flowSource, companySource, park3dSource],
  layers: [
    titleLayer('pk-s1-title', '智慧园区运营中心 · 园区概览', 'SMART PARK OPERATION'),
    layer('pk-s1-kpi1', 'indicator.metric', '入驻企业', [44, 104, 440, 110], {
      label: '入驻企业',
      unit: '家',
    }, { data: { mode: 'query', sourceId: 'pk-kpi-1' } }),
    layer('pk-s1-kpi2', 'indicator.metric', '今日客流', [508, 104, 440, 110], {
      label: '今日客流',
      unit: '人次',
    }, { data: { mode: 'query', sourceId: 'pk-kpi-2' } }),
    layer('pk-s1-kpi3', 'indicator.metric', '车位占用率', [972, 104, 440, 110], {
      label: '车位占用率',
      unit: '%',
      precision: 1,
    }, { data: { mode: 'query', sourceId: 'pk-kpi-3' } }),
    layer('pk-s1-kpi4', 'indicator.metric', '今日告警', [1436, 104, 440, 110], {
      label: '今日告警',
      unit: '条',
    }, { data: { mode: 'query', sourceId: 'pk-kpi-4' } }),
    layer('pk-s1-pie', 'chart.pie', '产业类型', [40, 240, 600, 320], {
      title: '产业类型分布',
      donut: true,
    }, { data: { mode: 'query', sourceId: 'pk-ds-industry' } }),
    layer('pk-s1-line', 'chart.line', '客流趋势', [660, 240, 600, 320], {
      title: '今日客流趋势',
      unit: '人次',
    }, { data: { mode: 'query', sourceId: 'pk-ds-flow' } }),
    layer('pk-s1-bar', 'chart.bar', '企业分布', [1280, 240, 600, 320], {
      title: '各楼栋企业分布（点击联动企业动态）',
      unit: '家',
      showLabel: true,
    }, { data: { mode: 'query', sourceId: 'pk-ds-park3d' } }),
    layer('pk-s1-table', 'table.scroll', '企业动态', [40, 580, 600, 460], {
      title: '企业动态',
      columns: [
        { key: 'time', label: '时间' },
        { key: 'name', label: '动态' },
        { key: 'status', label: '状态' },
      ],
      maxRows: 10,
    }, { data: { mode: 'query', sourceId: 'pk-ds-company' } }),
    layer('pk-s1-3d', 'scene3d', '园区三维', [660, 580, 600, 460], {
      title: '园区楼栋三维态势',
    }, { data: { mode: 'query', sourceId: 'pk-ds-park3d' } }),
    layer('pk-s1-gauge', 'chart.gauge', '车位使用率', [1280, 580, 600, 220], {
      title: '车位使用率',
      unit: '%',
      max: 100,
    }, { data: { mode: 'static', staticData: [{ name: '使用率', value: 76.4 }] } }),
    layer('pk-s1-radar', 'chart.radar', '运营指数', [1280, 820, 600, 220], {
      title: '园区运营指数',
    }, {
      data: {
        mode: 'static',
        staticData: [
          { name: '招商活力', value: 88, series: '本季度' },
          { name: '服务满意', value: 92, series: '本季度' },
          { name: '能耗效率', value: 76, series: '本季度' },
          { name: '安全指数', value: 84, series: '本季度' },
          { name: '绿色发展', value: 69, series: '本季度' },
          { name: '招商活力', value: 79, series: '上季度' },
          { name: '服务满意', value: 85, series: '上季度' },
          { name: '能耗效率', value: 71, series: '上季度' },
          { name: '安全指数', value: 80, series: '上季度' },
          { name: '绿色发展', value: 61, series: '上季度' },
        ],
      },
    }),
  ],
  interactions: [
    {
      id: 'pk-rule-building',
      name: '楼栋点击联动企业动态',
      enabled: true,
      from: { layerId: 'pk-s1-bar', event: 'click', field: 'name' },
      action: { type: 'filter', targetLayerIds: ['pk-s1-table'] },
    },
  ],
})

const scene2 = scene({
  id: 'pk-scene-security',
  name: '安防态势',
  description: '安防事件、区域告警与点位三维',
  dataSources: [securitySource, flowSource, park3dSource, kpiSources[3]],
  layers: [
    titleLayer('pk-s2-title', '智慧园区运营中心 · 安防态势', 'SECURITY SITUATION'),
    layer('pk-s2-kpi1', 'indicator.metric', '今日告警', [44, 104, 440, 110], {
      label: '今日告警',
      unit: '条',
    }, { data: { mode: 'query', sourceId: 'pk-kpi-4' } }),
    layer('pk-s2-kpi2', 'indicator.metric', '处置完成', [508, 104, 440, 110], {
      label: '已完成处置',
      unit: '条',
    }, { data: { mode: 'static', staticData: [{ name: '已完成处置', value: 14, compare: 16.7 }] } }),
    layer('pk-s2-kpi3', 'indicator.metric', '平均响应', [972, 104, 440, 110], {
      label: '平均响应时长',
      unit: '分钟',
      precision: 1,
    }, { data: { mode: 'static', staticData: [{ name: '平均响应时长', value: 3.2, compare: -8.4 }] } }),
    layer('pk-s2-kpi4', 'indicator.metric', '在线点位', [1436, 104, 440, 110], {
      label: '在线安防点位',
      unit: '个',
    }, { data: { mode: 'static', staticData: [{ name: '在线安防点位', value: 526, compare: 0.8 }] } }),
    layer('pk-s2-3d', 'scene3d', '安防点位三维', [40, 240, 880, 420], {
      title: '安防点位三维分布',
      preset: 'grid',
    }, { data: { mode: 'query', sourceId: 'pk-ds-park3d' } }),
    layer('pk-s2-line', 'chart.line', '告警趋势', [940, 240, 940, 420], {
      title: '告警与客流趋势',
      unit: '条',
    }, { data: { mode: 'query', sourceId: 'pk-ds-flow' } }),
    layer('pk-s2-table', 'table.scroll', '安防事件', [40, 680, 1200, 360], {
      title: '安防事件列表',
      columns: [
        { key: 'time', label: '时间' },
        { key: 'name', label: '事件' },
        { key: 'level', label: '等级' },
        { key: 'status', label: '状态' },
      ],
      maxRows: 8,
    }, { data: { mode: 'query', sourceId: 'pk-ds-security' } }),
    layer('pk-s2-pie', 'chart.pie', '事件等级', [1260, 680, 620, 360], {
      title: '事件等级分布',
      donut: true,
    }, {
      data: {
        mode: 'static',
        staticData: [
          { name: '高', value: 12 },
          { name: '中', value: 26 },
          { name: '低', value: 38 },
        ],
      },
    }),
  ],
})

const schema: ScreenSchema = {
  schemaVersion: '1.0.0',
  id: 'tpl-park-ops',
  name: '智慧园区运营中心',
  scenario: '园区',
  tags: ['园区运营', '安防', '客流分析', '三维楼栋'],
  theme: 'deep-purple',
  description: '智慧园区综合运营模板，覆盖园区概览与安防态势两个场景。',
  viewport: { ...DEFAULT_VIEWPORT },
  scenes: [scene1, scene2],
  defaultSceneId: scene1.id,
  carousel: { enabled: true, interval: 12000 },
  author: 'CanvasCode Screen',
  version: '1.0.0',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

export const parkOpsTemplate: ScreenTemplate = {
  id: 'tpl-park-ops',
  name: '智慧园区运营中心',
  scenario: '园区',
  description: '园区经营、客流与安防态势，含三维楼栋展示与点击联动。',
  tags: ['园区', '安防', '运营分析'],
  cover: ['#2b1a55', '#c4a6ff'],
  schema,
}
