import type { ScreenSchema } from '../types/screen'
import { findScene } from '../engine/schema'

export interface GeneratedFile {
  path: string
  content: string
}

export interface CodegenOptions {
  projectName?: string
}

const EXPORT_VERSIONS = {
  echarts: '^5.5.0',
  three: '^0.169.0',
}

/**
 * 「自研代码版」交付物：把 schema 生成一个可独立运行的 Vite + React 工程。
 * 工程直接复用 screen-core / screen-kit，开发者在这个骨架上写业务代码，
 * 与「低代码平台版」共用同一套视觉规范、组件与数据层。
 */
export function generateStandaloneProject(
  screen: ScreenSchema,
  options: CodegenOptions = {}
): GeneratedFile[] {
  const projectName = options.projectName ?? `${screen.id}-delivery`

  const packageJson = {
    name: projectName,
    private: true,
    version: '0.1.0',
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
      preview: 'vite preview',
    },
    dependencies: {
      '@ai-lowcode/screen-core': 'workspace:*',
      '@ai-lowcode/screen-kit': 'workspace:*',
      echarts: EXPORT_VERSIONS.echarts,
      react: '^18.3.0',
      'react-dom': '^18.3.0',
      three: EXPORT_VERSIONS.three,
    },
    devDependencies: {
      '@types/react': '^18.2.0',
      '@types/react-dom': '^18.2.0',
      '@vitejs/plugin-react': '^4.3.0',
      typescript: '^5.3.0',
      vite: '^5.4.0',
    },
  }

  return [
    { path: 'package.json', content: `${JSON.stringify(packageJson, null, 2)}\n` },
    {
      path: 'vite.config.ts',
      content: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5180, host: true },
})
`,
    },
    {
      path: 'index.html',
      content: `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(screen.name)}</title>
    <style>
      html, body, #root { height: 100%; margin: 0; background: #040e22; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    },
    {
      path: 'src/main.tsx',
      content: `import { createRoot } from 'react-dom/client'
import App from './App'
import screen from './screen.json'
import type { ScreenSchema } from '@ai-lowcode/screen-core'

const root = createRoot(document.getElementById('root') as HTMLElement)
root.render(<App screen={screen as unknown as ScreenSchema} />)
`,
    },
    {
      path: 'src/App.tsx',
      content: generateAppTsx(screen),
    },
    { path: 'src/screen.json', content: generateScreenJson(screen) },
    { path: 'tsconfig.json', content: generateTsconfig() },
    { path: 'README.md', content: generateReadme(screen) },
  ]
}

function generateTsconfig(): string {
  return `{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "resolveJsonModule": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
`
}

function generateAppTsx(screen: ScreenSchema): string {
  const initial = screen.scenes[0]?.id ?? ''
  const carouselEnabled = screen.carousel?.enabled === true
  const carouselInterval = screen.carousel?.interval ?? 10000
  return `import { useState } from 'react'
import { getTheme } from '@ai-lowcode/screen-core'
import type { ScreenSchema } from '@ai-lowcode/screen-core'
import {
  ScreenStage,
  ScreenThemeProvider,
  ScreenViewport,
  toggleFullscreen,
  useSceneCarousel,
} from '@ai-lowcode/screen-kit'

interface AppProps {
  screen: ScreenSchema
}

export default function App({ screen }: AppProps) {
  const [sceneId, setSceneId] = useState('${escapeJsString(initial)}')
  const theme = getTheme(screen.theme)
  const carousel = useSceneCarousel({
    sceneIds: screen.scenes.map((scene) => scene.id),
    activeSceneId: sceneId,
    onChange: setSceneId,
    enabled: ${carouselEnabled},
    interval: ${carouselInterval},
  })

  return (
    <ScreenThemeProvider theme={theme}>
      <div style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
        <ScreenViewport viewport={screen.viewport}>
          <ScreenStage screen={screen} sceneId={sceneId} />
        </ScreenViewport>
        <div
          {...carousel.hoverProps}
          style={{ position: 'absolute', left: 24, bottom: 24, display: 'flex', gap: 8 }}
        >
          {screen.scenes.map((scene) => (
            <button
              key={scene.id}
              onClick={() => setSceneId(scene.id)}
              style={{
                padding: '6px 16px',
                borderRadius: 6,
                cursor: 'pointer',
                color: scene.id === sceneId ? theme.text.primary : theme.text.secondary,
                background: scene.id === sceneId ? theme.brand.primary : 'rgba(255,255,255,0.08)',
                border: '1px solid ' + theme.panel.border,
              }}
            >
              {scene.name}
            </button>
          ))}
          <button
            onClick={carousel.togglePause}
            style={{
              padding: '6px 16px',
              borderRadius: 6,
              cursor: 'pointer',
              color: theme.text.secondary,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid ' + theme.panel.border,
            }}
          >
            {carousel.manualPaused ? '继续轮播' : '暂停轮播'}
          </button>
          <button
            onClick={() => void toggleFullscreen()}
            style={{
              padding: '6px 16px',
              borderRadius: 6,
              cursor: 'pointer',
              color: theme.text.secondary,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid ' + theme.panel.border,
            }}
          >
            全屏
          </button>
        </div>
      </div>
    </ScreenThemeProvider>
  )
}
`
}

/** 单场景 TSX：代码版接手时的入口文件，图层逐条可见、可改 */
export function generateSceneTsx(screen: ScreenSchema, sceneId?: string): string {
  const scene = findScene(screen, sceneId)
  return `import { getTheme } from '@ai-lowcode/screen-core'
import type { ScreenScene, ScreenSchema } from '@ai-lowcode/screen-core'
import { ScreenStage, ScreenThemeProvider, ScreenViewport } from '@ai-lowcode/screen-kit'

const scene: ScreenScene = {
  id: '${escapeJsString(scene.id)}',
  name: '${escapeJsString(scene.name)}',
  description: '${escapeJsString(scene.description ?? '')}',
  dataSources: ${indent(JSON.stringify(scene.dataSources, null, 2), 2)},
  interactions: ${indent(JSON.stringify(scene.interactions, null, 2), 2)},
  layers: ${indent(JSON.stringify(scene.layers, null, 2), 2)},
}

const screen: ScreenSchema = {
  schemaVersion: '${escapeJsString(screen.schemaVersion)}',
  id: '${escapeJsString(screen.id)}',
  name: '${escapeJsString(screen.name)}',
  scenario: '${escapeJsString(screen.scenario)}',
  theme: '${escapeJsString(screen.theme)}',
  viewport: ${indent(JSON.stringify(screen.viewport, null, 2), 2)},
  scenes: [scene],
  defaultSceneId: scene.id,
}

const theme = getTheme(screen.theme)

export default function ScreenPage() {
  return (
    <ScreenThemeProvider theme={theme}>
      <ScreenViewport viewport={screen.viewport}>
        <ScreenStage screen={screen} sceneId={scene.id} />
      </ScreenViewport>
    </ScreenThemeProvider>
  )
}
`
}

export function generateScreenJson(screen: ScreenSchema): string {
  return `${JSON.stringify(screen, null, 2)}\n`
}

/** 转义为单引号字符串字面量内容，避免名称中的引号 / 反斜杠 / 换行破坏生成代码 */
function escapeJsString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function generateReadme(screen: ScreenSchema): string {
  const totalLayers = screen.scenes.reduce((sum, scene) => sum + scene.layers.length, 0)
  return `# ${screen.name}

由 CanvasCode 大屏可视化工作台导出的「自研代码版」工程。

- 场景数：${screen.scenes.length}
- 图层数：${totalLayers}
- 主题：${screen.theme}
- 设计稿：${screen.viewport.designWidth} x ${screen.viewport.designHeight}（${screen.viewport.scaleMode}）

## 启动

\`\`\`bash
pnpm install
pnpm dev
\`\`\`

## 目录

- \`src/screen.json\`：完整屏 schema，与低代码平台版共用
- \`src/App.tsx\`：运行时入口，含多场景切换

## 两条路线的协作方式

1. 设计 / 配置在低代码平台版完成，导出本工程；
2. 开发在本工程中替换组件实现、接入真实数据源、补充业务逻辑；
3. 视觉规范、组件、数据层仍由 \`@ai-lowcode/screen-core\` / \`@ai-lowcode/screen-kit\` 统一维护，避免重复开发。
`
}

function indent(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces)
  return text
    .split('\n')
    .map((line, index) => (index === 0 ? line : pad + line))
    .join('\n')
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
