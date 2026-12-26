/**
 * 内置演示用区域 GeoJSON（非精确行政边界，仅用于组件默认预览）。
 * 生产环境请通过 geojsonUrl 或内联 geojson 替换为合规地图数据。
 */
export const DEMO_GEOJSON = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: '西湖区' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [120.02, 30.22],
            [120.1, 30.2],
            [120.13, 30.29],
            [120.05, 30.33],
            [120.02, 30.22],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: '拱墅区' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [120.1, 30.28],
            [120.2, 30.3],
            [120.22, 30.38],
            [120.12, 30.36],
            [120.1, 30.28],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: '上城区' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [120.16, 30.2],
            [120.28, 30.18],
            [120.3, 30.28],
            [120.2, 30.3],
            [120.16, 30.2],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: '滨江区' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [120.14, 30.12],
            [120.26, 30.1],
            [120.28, 30.18],
            [120.16, 30.2],
            [120.14, 30.12],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: '余杭区' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [120.0, 30.32],
            [120.12, 30.36],
            [120.1, 30.44],
            [119.98, 30.4],
            [120.0, 30.32],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: '萧山区' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [120.26, 30.1],
            [120.4, 30.08],
            [120.42, 30.22],
            [120.28, 30.18],
            [120.26, 30.1],
          ],
        ],
      },
    },
  ],
}
