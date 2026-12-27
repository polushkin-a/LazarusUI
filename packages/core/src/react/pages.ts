import { useEffect, useRef } from 'react'
import { contentPages } from '../collision'

/** Keeps a grid that holds its own page off a page that has just emptied (past the last one with tiles): it steps back
 * to that one. Only on a change of the layout, and not while a tile of it is held (`off`): a drop onto a fresh page waits for
 * its commit, which may be a round-trip to a host, on that page, where the tile then lands.
 * The layout, not the array: a host that rebuilds `items` for live data (same places) is no change. More rows to a page
 * are one: the same places may now take fewer pages. */
export function useStepBack(
  items: { key: string; x: number; y: number; w: number; h: number }[],
  rows: number,
  page: number,
  setPage: (page: number) => void,
  off: boolean,
) {
  const pages = contentPages(items, rows)
  const layout = `${rows}|${items.map((w) => `${w.key}:${w.x},${w.y},${w.w},${w.h}`).join(' ')}`
  const seen = useRef(layout)
  useEffect(() => {
    if (seen.current === layout) return
    seen.current = layout
    if (!off && page > 0 && page >= pages) setPage(pages - 1)
  })
}
