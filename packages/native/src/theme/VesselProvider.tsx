import { ConfigProvider } from '@vessel-ui/core/react'
import type React from 'react'
import { createContext, useContext, useMemo } from 'react'
import type { Insets } from 'react-native'
import { type AppLabels, getTheme, type Palette, type Scheme, type Theme } from '@vessel-ui/core'
import { InsetsContext } from './insets'

const ThemeContext = createContext<Theme | undefined>(undefined)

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
  /** Multiplies the corner radii of every control: `0` = square corners, `0.5` = subtle. Default: that of the `theme`,
   * else of the VesselProvider above, else 1. */
  radiusScale?: number
} & (
  | {
      /** A ready Theme — `getTheme(...)` or `createTheme(...)` from @vessel-ui/core, as the DOM `ThemeScope` takes. */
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
  radiusScale,
  children,
}: VesselProviderProps) {
  const outer = useContext(ThemeContext)?.radiusScale
  const theme = useMemo(() => {
    const base = given ?? getTheme(palette as Palette, scheme as Scheme)
    const corners = radiusScale ?? base.radiusScale ?? outer
    return corners === base.radiusScale ? base : { ...base, radiusScale: corners }
  }, [given, palette, scheme, radiusScale, outer])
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
