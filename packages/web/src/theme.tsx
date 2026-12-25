'use client'
import { ConfigProvider } from '@vessel-ui/core/react'
import { type ReactNode, type Ref, useEffect } from 'react'
import { useIsoLayoutEffect } from './a11y'
import { type AppLabels, type Theme, themeCssVars } from '@vessel-ui/core'
import { FONTS_URL } from '@vessel-ui/core/internal'
import { type CSSVars, cx, type StyleProps, rootProps } from './system'
import './theme.css'

/** `<VesselGlobalStyle fonts />` loads the two UI fonts (Onest, Geist Mono) from Google Fonts — render it once near
 * the root. Off by default: no request to a third party unless you ask for it. Without it the font stacks fall back
 * to system fonts; self-host the families or set `--vsl-font-ui` / `--vsl-font-mono` to your own. Every other global
 * style (easings, keyframes, reduced motion) ships with the components' CSS. */
export function VesselGlobalStyle({ fonts = false }: { fonts?: boolean }) {
  useEffect(() => {
    if (!fonts || document.getElementById('vessel-ui-fonts')) return
    const link = document.createElement('link')
    link.id = 'vessel-ui-fonts'
    link.rel = 'stylesheet'
    link.href = FONTS_URL
    document.head.appendChild(link)
  }, [fonts])
  return null
}

/** The global knobs (see `system.ts`): one number each scales every component in the subtree. */
export interface DesignKnobs {
  /** Multiplies every size — heights, paddings, gaps, icons, text. `0.875` = compact, `1.125` = comfortable. */
  scale?: number
  /** Multiplies only text sizes. */
  fontScale?: number
  /** Multiplies only corner radii. `0` = square corners, `0.5` = subtle, `1` = as designed. */
  radiusScale?: number
  /** UI font stack (labels, buttons, prose). */
  fontFamily?: string
  /** Mono font stack (numbers, codes, read-outs). */
  monoFamily?: string
}

/** Knobs → the CSS custom properties components read. */
export function knobVars(k: DesignKnobs): Record<string, string> {
  const v: Record<string, string> = {}
  if (k.scale !== undefined) v['--vsl-scale'] = String(k.scale)
  if (k.fontScale !== undefined) v['--vsl-font-scale'] = String(k.fontScale)
  if (k.radiusScale !== undefined) v['--vsl-radius-scale'] = String(k.radiusScale)
  if (k.fontFamily) v['--vsl-font-ui'] = k.fontFamily
  if (k.monoFamily) v['--vsl-font-mono'] = k.monoFamily
  return v
}

/** Put a Theme's colours (and optional knobs) on <html> as CSS custom properties (`--vsl-bg`, `--vsl-primary`, …) —
 * the DOM components and the grid chrome all read them. Also sets `data-theme` for any scheme-keyed CSS of your own. */
export function useThemeVars(theme: Theme, scheme?: 'dark' | 'light', knobs: DesignKnobs = {}) {
  const { scale, fontScale, radiusScale, fontFamily, monoFamily } = knobs
  // A layout effect: the vars are on <html> before the first paint (no unthemed flash) and before layout reads.
  useIsoLayoutEffect(() => {
    const root = document.documentElement
    const vars = { ...themeCssVars(theme), ...knobVars({ scale, fontScale, radiusScale, fontFamily, monoFamily }) }
    for (const [name, v] of Object.entries(vars)) root.style.setProperty(name, v)
    const before = root.dataset.theme
    if (scheme) root.dataset.theme = scheme
    // Take back exactly what was set: a knob that's dropped (or an unmount) doesn't linger on <html>.
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name)
      if (scheme) {
        if (before === undefined) delete root.dataset.theme
        else root.dataset.theme = before
      }
    }
  }, [theme, scheme, scale, fontScale, radiusScale, fontFamily, monoFamily])
}

export interface ThemeScopeProps extends StyleProps, DesignKnobs {
  theme: Theme
  children?: ReactNode
  /** Paint the scope with `--vsl-bg` / `--vsl-on` (default true). `false` = only provide the variables. */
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
  }
  const { className, style, rest } = rootProps('vsl-theme-scope', props, vars)
  const El = Tag as 'div'
  return (
    <El data-paint={paint || undefined} {...rest} className={className} style={style}>
      {children}
    </El>
  )
}

export interface VesselProviderProps extends ThemeScopeProps {
  /** Your own words for the texts the components write themselves, in place of English: `{ dialog: { cancel: 'Abbrechen' }
   * }`, see `LABELS`. Some are functions, so give them in a client component. */
  labels?: AppLabels
  /** The language of dates, numbers and text order (`'de-DE'`). Default: the browser's. */
  locale?: string
  /** Load Onest and Geist Mono from Google Fonts (default false: no third-party request unless asked). */
  fonts?: boolean
}

/** One wrapper for an app: its fonts, a themed scope, its words and its language. Nest more `<ThemeScope>`s to re-theme
 * parts of the tree, or a `<ConfigProvider>` to give a part another language. */
export function VesselProvider({ fonts = false, labels, locale, className, ...props }: VesselProviderProps) {
  return (
    <ConfigProvider labels={labels} locale={locale}>
      <VesselGlobalStyle fonts={fonts} />
      <ThemeScope {...props} className={cx('vsl-provider', className)} />
    </ConfigProvider>
  )
}
