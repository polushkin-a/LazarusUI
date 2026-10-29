/**
 * Geometry of the tile chrome (canon "Tile states") — where the resize pads and arrows sit around a W×H tile,
 * which glyph each arrow carries, and how long an Undo stays. Pure numbers, shared by the React Native chrome
 * (`@lazarus-ui/native`) and the DOM chrome (`@lazarus-ui/web`) so both draw the exact same picture.
 */
import type { ResizeEdge } from './layout'

export type Edge = ResizeEdge
export const EDGES: Edge[] = ['n', 'e', 's', 'w']

/** Pad body at scale 1: 14×36 (e/w), 36×14 (n/s); `scale` shrinks it (the PC draws it at .7). */
export const padSize = (scale = 1) => ({ short: Math.round(14 * scale), long: Math.round(36 * scale) })

/** Top-left of a pad's box (its 3px halo included): centred on its edge, half outside. */
export function padPos(edge: Edge, W: number, H: number, scale = 1): { left: number; top: number } {
  const { short, long } = padSize(scale)
  const s = (short + 6) / 2
  const l = (long + 6) / 2
  if (edge === 'e') return { left: W - s, top: H / 2 - l }
  if (edge === 'w') return { left: -s, top: H / 2 - l }
  if (edge === 's') return { left: W / 2 - l, top: H - s }
  return { left: W / 2 - l, top: -s }
}

/** Top-left of an arrow's box (2px halo included): grow just outside the edge, shrink just inside (24px circle). */
export function arrowPos(edge: Edge, grow: boolean, W: number, H: number): { left: number; top: number } {
  if (edge === 'e') return { left: grow ? W + 2 : W - 32, top: H / 2 - 14 }
  if (edge === 'w') return { left: grow ? -30 : 4, top: H / 2 - 14 }
  if (edge === 's') return { left: W / 2 - 14, top: grow ? H + 2 : H - 32 }
  return { left: W / 2 - 14, top: grow ? -30 : 4 }
}

/** Arrow glyph per edge + direction: grow points outward, shrink inward. */
export const ARROW_ICON: Record<Edge, { grow: string; shrink: string }> = {
  e: { grow: 'arrow_forward', shrink: 'arrow_back' },
  w: { grow: 'arrow_back', shrink: 'arrow_forward' },
  s: { grow: 'arrow_downward', shrink: 'arrow_upward' },
  n: { grow: 'arrow_upward', shrink: 'arrow_downward' },
}

/** How long the Undo bar stays after a tile is removed (canon: 5 s). */
export const UNDO_MS = 5000

/** "2×1" — the footprint label on size chips and ghosts. */
export const sizeLabel = (w: number, h: number): string => `${w}×${h}`
