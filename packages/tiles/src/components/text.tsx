import { createContext, type ReactNode, useContext, useMemo } from 'react'
import { TILE_TEXT, type TileText, type TileTextOver, tileText } from '../engine'

const TextContext = createContext<TileText>(TILE_TEXT)

/** The words the tiles below draw: the app's (whole or in part) over the words around it (the English defaults,
 * `TILE_TEXT`, at the top). A group (`ctrl`, `status`, `cond`…) merges key by key. */
export function TileTextProvider({ text, children }: { text: TileTextOver; children: ReactNode }) {
  const outer = useContext(TextContext)
  const value = useMemo(() => tileText(text, outer), [outer, text])
  return <TextContext.Provider value={value}>{children}</TextContext.Provider>
}

/** The tiles' words here (see `TileTextProvider`). */
export const useTileText = () => useContext(TextContext)
