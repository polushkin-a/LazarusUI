// Site-wide state: the palette and the scheme the reader picks, persisted between visits and put on
// <html> with the library's own `useThemeVars` — the docs dogfood the theming they document.
import { createTheme, type Palette, PALETTE_LIST, type Scheme, useThemeVars } from '@unspoken/vessel-ui'
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react'

interface SiteState {
  palette: Palette
  scheme: Scheme
  setPalette: (p: Palette) => void
  setScheme: (s: Scheme) => void
}
const Ctx = createContext<SiteState | null>(null)

const load = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(`vsl-docs:${k}`)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
const save = (k: string, v: unknown) => {
  try {
    localStorage.setItem(`vsl-docs:${k}`, JSON.stringify(v))
  } catch {}
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [palette, setPalette] = useState<Palette>(() => {
    const p = load<string>('palette', 'palenight')
    return (PALETTE_LIST.some((x) => x.name === p) ? p : 'palenight') as Palette
  })
  const [scheme, setScheme] = useState<Scheme>(() => {
    const os: Scheme = window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
    const s = load<string>('scheme', os)
    return s === 'light' || s === 'dark' ? s : os // a value from an older or edited store falls back to the OS
  })
  useEffect(() => save('palette', palette), [palette])
  useEffect(() => save('scheme', scheme), [scheme])
  const theme = useMemo(() => createTheme({ palette, scheme }), [palette, scheme])
  useThemeVars(theme, scheme)
  const value = useMemo(() => ({ palette, scheme, setPalette, setScheme }), [palette, scheme])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSite(): SiteState {
  const s = useContext(Ctx)
  if (!s) throw new Error('useSite outside SiteProvider')
  return s
}
