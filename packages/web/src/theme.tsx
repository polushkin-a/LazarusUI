import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { createGlobalStyle } from 'styled-components'
import { FONTS_URL, LAZARUS_CSS, type Theme, themeCssVars } from '@lazarus-ui/core'

const GlobalCss = createGlobalStyle`
  ${LAZARUS_CSS}
  /* A resize pad grows a little under the pointer (canon). */
  .lz-chandle { transition: transform 0.36s var(--sp-fast, ease); }
  .lz-chandle:hover { transform: scale(1.12); }
`

/** Fonts, spring easings and keyframes for every component. Render once near the root. */
export function LazarusGlobalStyle({ fonts = true }: { fonts?: boolean }) {
  useEffect(() => {
    if (!fonts || document.getElementById('lazarus-ui-fonts')) return
    const link = document.createElement('link')
    link.id = 'lazarus-ui-fonts'
    link.rel = 'stylesheet'
    link.href = FONTS_URL
    document.head.appendChild(link)
  }, [fonts])
  return <GlobalCss />
}

/** Put a Theme's colours on <html> as CSS custom properties (`--bg`, `--primary`, …) — the DOM components and the
 * grid chrome all read them. Also sets `data-theme` for any scheme-keyed CSS of your own. */
export function useThemeVars(theme: Theme, scheme?: 'dark' | 'light') {
  useEffect(() => {
    const root = document.documentElement
    for (const [k, v] of Object.entries(themeCssVars(theme))) root.style.setProperty(k, v)
    if (scheme) root.dataset.theme = scheme
  }, [theme, scheme])
}

/** Scope a Theme to a subtree instead of <html> — e.g. a dark and a light preview side by side. */
export function ThemeScope({
  theme,
  children,
  style,
  className,
}: {
  theme: Theme
  children: ReactNode
  style?: CSSProperties
  className?: string
}) {
  return (
    <div
      className={className}
      style={{ ...(themeCssVars(theme) as CSSProperties), background: 'var(--bg)', color: 'var(--on)', ...style }}
    >
      {children}
    </div>
  )
}
