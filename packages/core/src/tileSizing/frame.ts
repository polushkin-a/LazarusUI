// Render a kind in a real box: pick the layout, scale it, build it for the stretched design box — or the blocked tile.
import { radiusFor } from '../grid'
import { MIN_SCALE, type Shape, shapeOf } from '../tileFit'
import type { Kind, Layout } from './kind'
import { I, R, T, type TileNode, textW } from './nodes'

/**
 * The richest layout of the box's shape at s ≥ MIN_SCALE — or, with a fixed `scale` (Adaptive size off; it replaces
 * s), the richest of the shape that fits at that scale. Null = blocked.
 */
export function pickFor<D>(kind: Kind<D>, W: number, H: number, scale?: number): { l: Layout<D>; s: number } | null {
  const sh = shapeOf(W, H)
  let best: { l: Layout<D>; s: number } | null = null
  for (const l of kind.layouts) {
    if (l.shape !== sh) continue
    const fit = Math.min(W / l.W0, H / l.H0)
    if (scale === undefined ? fit >= MIN_SCALE : fit >= scale) best = { l, s: scale ?? fit }
  }
  return best
}

export interface FrameOpts<D> {
  cell: number
  d?: D
  /** Adaptive size off: the scale, 0.5–2. */
  scale?: number
  /** Blocked tile: draw the Edit Mode variant, and what it needs ("2×2"). */
  edit?: boolean
  need?: string
  /** Force a layout (review: show each one at its design box). */
  layout?: Layout<D>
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
}

export function frameTile<D>(kind: Kind<D>, W: number, H: number, o: FrameOpts<D>): Frame {
  const radius = radiusFor(o.cell)
  const hit = o.layout
    ? { l: o.layout, s: o.scale ?? Math.min(W / o.layout.W0, H / o.layout.H0) }
    : pickFor(kind, W, H, o.scale)
  if (!hit)
    return { id: 'blocked', shape: shapeOf(W, H), s: 1, dw: W, dh: H, radius, nodes: blocked(W, H, kind.name, o) }
  const { l, s } = hit
  const dw = W / s
  const dh = H / s
  return {
    id: l.id,
    shape: l.shape,
    s,
    dw,
    dh,
    radius,
    nodes: l.b(dw, dh, o.d ?? kind.d, { R: radius / s, s, cell: o.cell }),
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
function blocked(W: number, H: number, name: string, o: { edit?: boolean; need?: string }): TileNode[] {
  const need = o.need ?? 'more room'
  const glyph = 'open_in_full'
  if (W < 100) return [I((W - 26) / 2, (H - 26) / 2, 26, glyph, o.edit ? 'var(--warn)' : 'var(--on-var)')]
  const say = (room: number) => (textW(`${name} needs ${need}`, 14) <= room ? `${name} needs ${need}` : `Needs ${need}`)
  if (o.edit) {
    const out: TileNode[] = [I(10, 8, 20, glyph, 'var(--warn)'), T(36, 6, W - 46, 24, say(W - 46), { fw: 700 })]
    if (H >= 100)
      out.push(
        R(10, H - 96, W - 20, 40, 'var(--primary)', 20, { hit: 'tap:bigger-tile' }),
        T(10, H - 96, W - 20, 40, 'Bigger tile', { ta: 'center', fw: 700, c: 'var(--on-primary)' }),
        R(10, H - 50, W - 20, 40, 'var(--s2)', 20, { hit: 'tap:bigger-cells' }),
        T(10, H - 50, W - 20, 40, 'Bigger cells', { ta: 'center', fw: 700 }),
      )
    else
      out.push(
        R(W - 64, H - 42, 56, 36, 'var(--primary)', 18, { hit: 'tap:fix' }),
        T(W - 64, H - 42, 56, 36, 'Fix', { ta: 'center', fw: 700, c: 'var(--on-primary)' }),
      )
    return out
  }
  const dim = { fw: 700, c: 'var(--on-var)' } as const
  if (H < 100) return [I(12, (H - 24) / 2, 24, glyph, 'var(--on-var)'), T(42, 0, W - 52, H, 'Too small', dim)]
  return [
    I((W - 24) / 2, H / 2 - 34, 24, glyph, 'var(--on-var)'),
    T(6, H / 2 - 6, W - 12, 22, say(W - 12), { ...dim, ta: 'center' }),
    T(8, H / 2 + 16, W - 16, 36, 'Tap to see how to fix it', {
      ta: 'center',
      c: 'var(--on-var)',
      lc: 2,
      ai: 'flex-start',
    }),
  ]
}
