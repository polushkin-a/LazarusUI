import type React from 'react'
import { createContext, useContext, useMemo } from 'react'
import type { Insets } from 'react-native'
import { getTheme, type Palette, type Scheme, type Theme } from '@vessel-ui/core'
import { InsetsContext } from './insets'

const ThemeContext = createContext<Theme | undefined>(undefined)

export type ThemeProviderProps = {
  children: React.ReactNode
  /** What the notch, the status bar and the home indicator take of the screen's edges: `useSafeAreaInsets()` of
   * react-native-safe-area-context. Drawer, Dialog, Popover, MenuButton and ToastRegion keep clear of it. Default:
   * those of the ThemeProvider above, else none. */
  insets?: Insets
} & (
  | {
      /** A ready Theme — `getTheme(...)` or `createTheme(...)` from @vessel-ui/core, as the DOM `ThemeScope` takes. */
      theme: Theme
      palette?: never
      scheme?: never
    }
  | { theme?: never; palette: Palette; scheme: Scheme }
)

/** Gives every control below it a Theme: pass one (`theme`), or a built-in `palette` + `scheme`. The one around the app
 * also takes the screen's `insets`. */
export function ThemeProvider({ theme: given, palette, scheme, insets, children }: ThemeProviderProps) {
  const theme = useMemo(() => given ?? getTheme(palette as Palette, scheme as Scheme), [given, palette, scheme])
  const above = useContext(InsetsContext)
  return (
    <ThemeContext.Provider value={theme}>
      <InsetsContext.Provider value={insets ?? above}>{children}</InsetsContext.Provider>
    </ThemeContext.Provider>
  )
}

/** The Theme of the nearest ThemeProvider, or undefined outside one (controls fall back to a default). */
export function useOptionalTheme(): Theme | undefined {
  return useContext(ThemeContext)
}

/** The Theme of the nearest ThemeProvider; throws outside one. */
export function useVesselTheme(): Theme {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useVesselTheme must be used within a ThemeProvider')
  return theme
}
