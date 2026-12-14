import { createContext, type ReactNode, useContext, useMemo } from 'react'
import { TILE_TEXT, type TileText, tileText } from '../engine'

const TextContext = createContext<TileText>(TILE_TEXT)

/** The words the tiles below draw: the app's (whole or in part) over the English defaults (`TILE_TEXT`). */
export function TileTextProvider({ text, children }: { text: Partial<TileText>; children: ReactNode }) {
  const outer = useContext(TextContext)
  const value = useMemo(() => ({ ...outer, ...tileText(text) }), [outer, text])
  return <TextContext.Provider value={value}>{children}</TextContext.Provider>
}

/** The tiles' words here (see `TileTextProvider`). */
export const useTileText = () => useContext(TextContext)
