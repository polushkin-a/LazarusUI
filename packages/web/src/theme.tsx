import { type ReactNode, type Ref, useEffect } from 'react'
import { createGlobalStyle } from 'styled-components'
import { FONTS_URL, LAZARUS_CSS, type Theme, themeCssVars } from '@lazarus-ui/core'
import { type CSSVars, cx, type StyleProps, rootProps } from './system'

const GlobalCss = createGlobalStyle`
  ${LAZARUS_CSS}
  /* A resize pad grows a little under the pointer (canon). */
  .lz-chandle { transition: transform 0.36s var(--sp-fast, ease); }
  .lz-chandle:hover { transform: scale(1.12); }
`

/** Fonts, spring easings and keyframes for every component. Render once near the root. `fonts={false}` skips the
 * Google Fonts stylesheet (self-host the fonts, or set `--font-ui` / `--font-mono` to your own families). */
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

/** The global knobs (see `system.ts`): one number each scales every component in the subtree. */
export interface DesignKnobs {
  /** Multiplies every size — heights, paddings, gaps, icons, text. `0.875` = compact, `1.125` = comfortable. */
  scale?: number
  /** Multiplies only text sizes. */
  fontScale?: number
  /** Multiplies only corner radii. `0` = square corners, `0.5` = subtle, `1` = canon. */
  radiusScale?: number
  /** UI font stack (labels, buttons, prose). */
  fontFamily?: string
  /** Mono font stack (numbers, codes, read-outs). */
  monoFamily?: string
}

/** Knobs → the CSS custom properties components read. */
export function knobVars(k: DesignKnobs): Record<string, string> {
  const v: Record<string, string> = {}
  if (k.scale !== undefined) v['--lz-scale'] = String(k.scale)
  if (k.fontScale !== undefined) v['--lz-font-scale'] = String(k.fontScale)
  if (k.radiusScale !== undefined) v['--lz-radius-scale'] = String(k.radiusScale)
  if (k.fontFamily) v['--font-ui'] = k.fontFamily
  if (k.monoFamily) v['--font-mono'] = k.monoFamily
  return v
}

/** Put a Theme's colours (and optional knobs) on <html> as CSS custom properties (`--bg`, `--primary`, …) — the DOM
 * components and the grid chrome all read them. Also sets `data-theme` for any scheme-keyed CSS of your own. */
export function useThemeVars(theme: Theme, scheme?: 'dark' | 'light', knobs: DesignKnobs = {}) {
  const k = JSON.stringify(knobs)
  useEffect(() => {
    const root = document.documentElement
    const vars = { ...themeCssVars(theme), ...knobVars(JSON.parse(k)) }
    for (const [name, v] of Object.entries(vars)) root.style.setProperty(name, v)
    if (scheme) root.dataset.theme = scheme
  }, [theme, scheme, k])
}

export interface ThemeScopeProps extends StyleProps, DesignKnobs {
  theme: Theme
  children?: ReactNode
  /** Paint the scope with `--bg` / `--on` (default true). `false` = only provide the variables. */
  paint?: boolean
  /** Render as another element (`section`, `main`, …). */
  as?: 'div' | 'section' | 'main' | 'article' | 'aside' | 'span'
  ref?: Ref<HTMLDivElement>
}

/** Scope a Theme (and knobs) to a subtree instead of <html> — e.g. a dark and a light preview side by side, or a
 * compact sidebar inside a comfortable page. */
export function ThemeScope({
  theme,
  children,
  paint = true,
  as: Tag = 'div',
  scale,
  fontScale,
  radiusScale,
  fontFamily,
  monoFamily,
  ...props
}: ThemeScopeProps) {
  const vars: CSSVars = {
    ...themeCssVars(theme),
    ...knobVars({ scale, fontScale, radiusScale, fontFamily, monoFamily }),
    ...(paint ? { background: 'var(--bg)', color: 'var(--on)' } : null),
  }
  const { className, style, rest } = rootProps('lz-ThemeScope', props, vars)
  const El = Tag as 'div'
  return (
    <El {...rest} className={className} style={style}>
      {children}
    </El>
  )
}

export interface LazarusProviderProps extends ThemeScopeProps {
  /** Load the Google Fonts stylesheet (default true). */
  fonts?: boolean
}

/** One wrapper for an app: global styles + a themed scope. Nest more `<ThemeScope>`s to re-theme parts of the tree. */
export function LazarusProvider({ fonts = true, className, ...props }: LazarusProviderProps) {
  return (
    <>
      <LazarusGlobalStyle fonts={fonts} />
      <ThemeScope {...props} className={cx('lz-Provider', className)} />
    </>
  )
}
