import { useCallback, useState } from 'react'

/**
 * The tiles drawn blocked right now (Lazarus docs/design/TILE_SIZING.md §4). A grid host gives each tile
 * `onBlocked={report(key)}` through `TileStateContext` and keeps `blocked` tiles' content live in edit mode
 * (`liveTile`), so their "Bigger tile" / "Bigger cells" take a tap.
 */
export function useBlockedTiles() {
  const [blocked, setBlocked] = useState<ReadonlySet<string>>(() => new Set())
  const report = useCallback(
    (key: string) => (b: boolean) =>
      setBlocked((s) => {
        if (s.has(key) === b) return s
        const n = new Set(s)
        if (b) n.add(key)
        else n.delete(key)
        return n
      }),
    [],
  )
  return { blocked, report }
}
