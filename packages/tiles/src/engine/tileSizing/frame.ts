// Render a kind in a real box: pick the layout, scale it, build it for the stretched design box — or the blocked tile.
import { CELL_MAX, CELL_MIN, gapFor, radiusFor, spanPx } from '@lazarus-ui/core'
import { MIN_SCALE, type Shape, shapeOf } from '../tileFit'
import { type TileText, type TileTextOver, tileText, withText } from '../text'
import type { Builder, Kind, Layout, Shell } from './kind'
import { atScale, fits, I, R, T, type TileNode } from './nodes'
import { relax } from './relax'

/** A kind with nothing for the box's shape borrows the nearest one; its free axis stretches. */
const NEAR: Record<Shape, Shape[]> = {
  column: ['column', 'tall', 'square'],
  tall: ['tall', 'square'],
  strip: ['strip', 'wide', 'square'],
  wide: ['wide', 'square'],
  square: ['square'],
}

/**
 * The richest layout of the box's shape (else the nearest shape) at s ≥ MIN_SCALE — or, with a fixed `scale`
 * (Adaptive size off; it replaces s), the richest that fits at that scale. Null = blocked.
 */
export function pickFor<D>(kind: Kind<D>, W: number, H: number, scale?: number): Layout<D> | null {
  for (const sh of NEAR[shapeOf(W, H)]) {
    let best: Layout<D> | null = null
    for (const l of kind.layouts) if (l.shape === sh && Math.min(W / l.W0, H / l.H0) >= (scale ?? MIN_SCALE)) best = l
    if (best) return best
  }
  return null
}

/** Footprints (up to `max`×`max` cells) a kind can draw at this cell: a layout fits their box at s ≥ 0.8. */
export function kindSizes<D>(kind: Kind<D>, cell: number, max = 8, d: D = kind.d): [number, number][] {
  const out: [number, number][] = []
  for (let w = 1; w <= max; w++)
    for (let h = 1; h <= max; h++)
      if (!kind.reject?.(w, h, d) && pickFor(kind, spanPx(w, cell), spanPx(h, cell))) out.push([w, h])
  return out
}
/** The smallest cell (whole px, `CELL_MIN`–`CELL_MAX`) at which `w×h` gets a layout; null if none does. */
export function minCellFor<D>(kind: Kind<D>, w: number, h: number, d: D = kind.d): number | null {
  if (kind.reject?.(w, h, d)) return null
  for (let c = CELL_MIN; c <= CELL_MAX; c++) if (pickFor(kind, spanPx(w, c), spanPx(h, c))) return c
  return null
}

/** The scale a layout builds at: the fit, held to the cell for stretching kinds, at most 1 for capped layouts. */
function scaleFor<D>(kind: Kind<D>, l: Layout<D>, W: number, H: number, cell: number) {
  const s0 = Math.min(W / l.W0, H / l.H0)
  const s1 = kind.grow === 'stretch' ? Math.min(s0, Math.max(1, cell / 74)) : s0
  return l.cap ? Math.min(s1, Math.max(l.cap, Math.min(s1, 1))) : s1
}

export interface FrameOpts<D> {
  cell: number
  d?: D
  /** Adaptive size off: the scale, 0.5–2. */
  scale?: number
  /** Level meters on (Wave Link). */
  met?: boolean
  /** Sliders: the icon as a button beside the fader, when the tile is big enough. */
  iconsOut?: boolean
  /** Blocked tile: draw the Edit Mode variant; what it needs (default: the nearest size that fits, "2×2"). */
  edit?: boolean
  need?: string
  /** Force a layout (review: show each one at its design box). */
  layout?: Layout<D>
  /** The tile's words (default `TILE_TEXT`). */
  text?: TileTextOver
}
export interface Frame {
  /** The layout drawn, or 'blocked'. */
  id: string
  shape: Shape
  s: number
  /** The design box the nodes are in: the real box / s. */
  dw: number
  dh: number
  /** The tile's corner radius, px. */
  radius: number
  nodes: TileNode[]
  /** Blocked only: the nearest footprint ≥ the tile's that fits at this cell, the least cell at
   * which its own footprint fits, and the Edit Mode variant ("Bigger tile" / "Bigger cells"). */
  need?: [number, number]
  minCell?: number
  editNodes?: TileNode[]
  /** The tile's own look for its data (tint, alert ring, a whole-tile tap). */
  shell?: Shell
}

/** A box's footprint in cells, read back from its px at this cell. */
function footprint(W: number, H: number, cell: number): [number, number] {
  const g = gapFor(cell)
  return [Math.max(1, Math.round((W + g) / (cell + g))), Math.max(1, Math.round((H + g) / (cell + g)))]
}

export function frameTile<D>(kind: Kind<D>, W: number, H: number, o: FrameOpts<D>): Frame {
  const tx = tileText(o.text)
  return withText(tx, () => frameIn(kind, W, H, o, tx))
}

function frameIn<D>(kind: Kind<D>, W: number, H: number, o: FrameOpts<D>, tx: TileText): Frame {
  const radius = radiusFor(o.cell)
  const d = o.d ?? kind.d
  const [fw, fh] = footprint(W, H, o.cell)
  const l = kind.reject?.(fw, fh, d) ? null : (o.layout ?? pickFor(kind, W, H, o.scale))
  if (!l) return blockedFrame(kind, W, H, radius, { ...o, d }, tx)
  const shell = kind.shell?.(d, W, H, tx)
  const sh = shell ? { shell } : {}
  const rt = kind.route?.(fw, fh, d, { iconsOut: !!o.iconsOut }) ?? null
  const real = rt === 'old' && kind.old ? kind.old : rt === 'r12' && l.b ? undefined : kind.real
  const ctx = { cell: o.cell, met: !!o.met, iconsOut: !!o.iconsOut, fw, fh, rt, tx }
  if (real) {
    // Real px: built at s = 1; a fixed scale builds for the box / scale and draws it scaled.
    const s = o.scale ?? 1
    const nodes = atScale(1, () => real(W / s, H / s, d, { ...ctx, R: radius / s, s: 1 }))
    return { id: l.id, shape: l.shape, s, dw: W / s, dh: H / s, radius, nodes: relax(nodes, W / s, H / s), ...sh }
  }
  const s = o.scale ?? scaleFor(kind, l, W, H, o.cell)
  const dw = W / s
  const dh = H / s
  // A kind without `real` gives every layout a builder.
  const b = l.b as Builder<D>
  const nodes = atScale(s, () => b(dw, dh, d, { ...ctx, R: radius / s, s }), !!kind.realText || rt === 'r12')
  return { id: l.id, shape: l.shape, s, dw, dh, radius, nodes: relax(nodes, dw, dh), ...sh }
}

/** The blocked tile and how to fix it: its footprint is read back from the box. */
function blockedFrame<D>(kind: Kind<D>, W: number, H: number, radius: number, o: FrameOpts<D>, tx: TileText): Frame {
  const [fw, fh] = footprint(W, H, o.cell)
  const d = o.d ?? kind.d
  const need = kindSizes(kind, o.cell, 8, d)
    .filter(([a, b]) => a >= fw && b >= fh)
    .sort((p, q) => p[0] * p[1] - q[0] * q[1])[0]
  const minCell = minCellFor(kind, fw, fh, d) ?? undefined
  const say = { need: o.need ?? (need ? `${need[0]}×${need[1]}` : tx.moreRoom), tx }
  const editNodes = blocked(W, H, kind.name, { ...say, edit: true })
  return {
    id: 'blocked',
    shape: shapeOf(W, H),
    s: 1,
    dw: W,
    dh: H,
    radius,
    nodes: o.edit ? editNodes : blocked(W, H, kind.name, say),
    editNodes,
    ...(need ? { need } : {}),
    ...(minCell ? { minCell } : {}),
  }
}

/**
 * The value 0–1 under a finger at screen point (ax, ay) on a fader zone measured on screen: upright zones run
 * bottom → top, flat ones left → right; clamped to the ends. Null for a zone not laid out yet.
 */
export function faderAt(z: { x: number; y: number; w: number; h: number }, ax: number, ay: number): number | null {
  if (z.w <= 0 || z.h <= 0) return null
  const v = z.h > z.w ? 1 - (ay - z.y) / z.h : (ax - z.x) / z.w
  return Math.max(0, Math.min(1, v))
}

/** The tile is too small for any layout: it says so (canon §05). Edit Mode offers the two fixes. */
function blocked(
  W: number,
  H: number,
  kindName: string,
  o: { edit?: boolean; need: string; tx: TileText },
): TileNode[] {
  const need = o.need
  const tx = o.tx
  const name = tx.kindNames[kindName] ?? kindName
  const g = 'open_in_full'
  const tone = o.edit ? 'var(--warn)' : 'var(--on-var)'
  // No room for two buttons: in Edit Mode the whole tile is "Bigger tile".
  const whole = o.edit ? [R(0, 0, W, H, 'transparent', 0, { hit: 'tap:bigger-tile' })] : []
  if (W < 100) return [I((W - 26) / 2, (H - 26) / 2, 26, g, tone), ...whole]
  if (H < 100) {
    const tw = W - 44
    // "Too small" always fits a tile ≥ 100 wide.
    const msg = [tx.needs(name, need), tx.needsOnly(need), tx.tooSmall].find(
      (s, i) => i === 2 || fits(s, tw, H - 8, 14, 2),
    )
    return [
      I(10, (H - 20) / 2, 20, g, tone),
      T(36, 4, tw, H - 8, msg as string, { fw: 700, lc: 2, c: o.edit ? 'var(--on)' : 'var(--on-var)' }),
      ...whole,
    ]
  }
  const msg = [tx.needs(name, need), tx.needsOnly(need)].find((s) => fits(s, W - 20, 40, 14, 2)) ?? tx.tooSmall
  if (o.edit)
    return [
      I(10, 10, 20, g, 'var(--warn)'),
      T(36, 8, W - 46, 40, msg, { fw: 700, lc: 2, ai: 'flex-start' }),
      R(10, H - 96, W - 20, 40, 'var(--primary)', 20, { hit: 'tap:bigger-tile' }),
      T(10, H - 96, W - 20, 40, tx.biggerTile, { ta: 'center', fw: 700, c: 'var(--on-primary)' }),
      R(10, H - 50, W - 20, 40, 'var(--s2)', 20, { hit: 'tap:bigger-cells' }),
      T(10, H - 50, W - 20, 40, tx.biggerCells, { ta: 'center', fw: 700 }),
    ]
  const fix = fits(tx.howToFix, W - 16, 20, 14) ? tx.howToFix : tx.tapToFix
  return [
    I((W - 24) / 2, H / 2 - 40, 24, g, 'var(--on-var)'),
    T(8, H / 2 - 10, W - 16, 40, msg, { ta: 'center', fw: 700, c: 'var(--on-var)', lc: 2, ai: 'flex-start' }),
    T(8, H / 2 + 30, W - 16, 20, fix, { ta: 'center', c: 'var(--on-var)' }),
  ]
}
