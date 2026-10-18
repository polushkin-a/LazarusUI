import type React from 'react'
import { createContext, useContext } from 'react'
import { ThemeProvider as StyledThemeProvider } from 'styled-components/native'
import { getTheme, type Theme, type Palette, type Scheme } from '@lazarus-ui/core'

interface ThemeContextType {
  theme: Theme
  palette: Palette
  scheme: Scheme
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({
  palette,
  scheme,
  children,
}: {
  palette: Palette
  scheme: Scheme
  children: React.ReactNode
}) {
  const theme = getTheme(palette, scheme)

  return (
    <ThemeContext.Provider value={{ theme, palette, scheme }}>
      <StyledThemeProvider theme={theme}>{children}</StyledThemeProvider>
    </ThemeContext.Provider>
  )
}

/** The Theme of the nearest ThemeProvider, or undefined outside one (controls fall back to a default). */
export function useOptionalTheme(): Theme | undefined {
  return useContext(ThemeContext)?.theme
}

export function useLazarusTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useLazarusTheme must be used within a ThemeProvider')
  }
  return context
}
