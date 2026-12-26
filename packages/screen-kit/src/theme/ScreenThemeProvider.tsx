'use client'

import { createContext, useContext, useMemo } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { getTheme, themeToCssVars } from '@ai-lowcode/screen-core'
import type { ScreenTheme } from '@ai-lowcode/screen-core'

const ScreenThemeContext = createContext<ScreenTheme>(getTheme())

export interface ScreenThemeProviderProps {
  theme?: ScreenTheme | string
  className?: string
  style?: CSSProperties
  children: ReactNode
}

/** 统一视觉规范的注入点：主题令牌 -> CSS 变量，组件只消费变量 */
export function ScreenThemeProvider({ theme, className, style, children }: ScreenThemeProviderProps) {
  const resolved = useMemo(() => (typeof theme === 'string' ? getTheme(theme) : theme ?? getTheme()), [theme])
  const themeStyle = useMemo(() => themeToCssVars(resolved) as unknown as CSSProperties, [resolved])

  return (
    <ScreenThemeContext.Provider value={resolved}>
      <div
        className={className}
        style={{
          ...themeStyle,
          fontFamily: resolved.font.family,
          color: resolved.text.primary,
          ...style,
        }}
      >
        {children}
      </div>
    </ScreenThemeContext.Provider>
  )
}

export function useScreenTheme(): ScreenTheme {
  return useContext(ScreenThemeContext)
}
