import type React from 'react'
import { createContext, useContext, useMemo } from 'react'
import { ThemeProvider as StyledThemeProvider } from 'styled-components/native'
import { getTheme, type Palette, type Scheme, type Theme } from '@lazarus-ui/core'

const ThemeContext = createContext<Theme | undefined>(undefined)

export type ThemeProviderProps = { children: React.ReactNode } & (
  | {
      /** A ready Theme — `getTheme(...)` or `createTheme(...)` from @lazarus-ui/core, as the DOM `ThemeScope` takes. */
      theme: Theme
      palette?: never
      scheme?: never
    }
  | { theme?: never; palette: Palette; scheme: Scheme }
)

/** Gives every control below it a Theme: pass one (`theme`), or a built-in `palette` + `scheme`. */
export function ThemeProvider({ theme: given, palette, scheme, children }: ThemeProviderProps) {
  const theme = useMemo(() => given ?? getTheme(palette as Palette, scheme as Scheme), [given, palette, scheme])
  return (
    <ThemeContext.Provider value={theme}>
      <StyledThemeProvider theme={theme}>{children}</StyledThemeProvider>
    </ThemeContext.Provider>
  )
}

/** The Theme of the nearest ThemeProvider, or undefined outside one (controls fall back to a default). */
export function useOptionalTheme(): Theme | undefined {
  return useContext(ThemeContext)
}

/** The Theme of the nearest ThemeProvider; throws outside one. */
export function useLazarusTheme(): Theme {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useLazarusTheme must be used within a ThemeProvider')
  return theme
}
