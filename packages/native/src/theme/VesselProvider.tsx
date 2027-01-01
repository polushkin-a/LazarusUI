import { ConfigProvider } from '@unspoken/vessel-ui-core/react'
import type React from 'react'
import { createContext, useContext, useMemo } from 'react'
import type { Insets } from 'react-native'
import { type AppLabels, getTheme, type Palette, type Scheme, type Theme } from '@unspoken/vessel-ui-core'
import { InsetsContext } from './insets'

const ThemeContext = createContext<Theme | undefined>(undefined)

/** The sizes of a VesselProvider, which a Theme carries to the controls. */
type Knobs = Pick<Theme, 'scale' | 'fontScale' | 'radiusScale'>

/** `theme` with the knobs it doesn't set itself taken from `from`: the same object when there are none to take. */
export function withKnobs(theme: Theme, from: Knobs | undefined): Theme {
  const missing = (['scale', 'fontScale', 'radiusScale'] as const).filter(
    (k) => theme[k] === undefined && from?.[k] !== undefined,
  )
  return missing.length ? { ...theme, ...Object.fromEntries(missing.map((k) => [k, from?.[k]])) } : theme
}

export type VesselProviderProps = {
  children?: React.ReactNode
  /** What the notch, the status bar and the home indicator take of the screen's edges: `useSafeAreaInsets()` of
   * react-native-safe-area-context. Drawer, Dialog, Popover, MenuButton and ToastRegion keep clear of it. Default:
   * those of the VesselProvider above, else none. */
  insets?: Insets
  /** Your own words for the texts the components write themselves, in place of English: `{ dialog: { cancel:
   * 'Abbrechen' } }`, see `LABELS`. */
  labels?: AppLabels
  /** The language of dates, numbers and text order (`'de-DE'`). Default: the device's. */
  locale?: string
  /** Multiplies every size of the controls: heights, paddings, gaps, icons, text. `0.875` = compact, `1.125` =
   * comfortable. What you size yourself stays as it is, and so does a grid with its tiles. Default: as for `radiusScale`. */
  scale?: number
  /** Multiplies the text of the controls alone, on top of `scale` and of the system's font size. Default: as for
   * `radiusScale`. */
  fontScale?: number
  /** Multiplies the corner radii of every control: `0` = square corners, `0.5` = subtle. Default: that of the `theme`,
   * else of the VesselProvider above, else 1. */
  radiusScale?: number
} & (
  | {
      /** A ready Theme — `getTheme(...)` or `createTheme(...)` from @unspoken/vessel-ui-core, as the DOM `ThemeScope` takes. */
      theme: Theme
      palette?: never
      scheme?: never
    }
  | { theme?: never; palette: Palette; scheme: Scheme }
)

/** One wrapper for an app: gives every control below it a Theme (pass one as `theme`, or a built-in `palette` + `scheme`),
 * the app's words and language, and the screen's `insets`. Nest another to re-theme a part of the tree. */
export function VesselProvider({
  theme: given,
  palette,
  scheme,
  insets,
  labels,
  locale,
  scale,
  fontScale,
  radiusScale,
  children,
}: VesselProviderProps) {
  const outer = useContext(ThemeContext)
  const theme = useMemo(() => {
    const base = given ?? getTheme(palette as Palette, scheme as Scheme)
    const own = Object.entries({ scale, fontScale, radiusScale }).filter(([, v]) => v !== undefined)
    return withKnobs(own.length ? { ...base, ...Object.fromEntries(own) } : base, outer)
  }, [given, palette, scheme, scale, fontScale, radiusScale, outer])
  const above = useContext(InsetsContext)
  return (
    <ConfigProvider labels={labels} locale={locale}>
      <ThemeContext.Provider value={theme}>
        <InsetsContext.Provider value={insets ?? above}>{children}</InsetsContext.Provider>
      </ThemeContext.Provider>
    </ConfigProvider>
  )
}

/** The Theme of the nearest VesselProvider, or undefined outside one (controls fall back to a default). */
export function useOptionalTheme(): Theme | undefined {
  return useContext(ThemeContext)
}

/** The Theme of the nearest VesselProvider; throws outside one. */
export function useVesselTheme(): Theme {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useVesselTheme must be used within a VesselProvider')
  return theme
}
