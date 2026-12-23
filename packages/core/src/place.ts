// Where a floating layer (a popover, a menu, a tooltip) goes next to the thing that opened it.

export interface FloatRect {
  x: number
  y: number
  width: number
  height: number
}
export type FloatSide = 'top' | 'bottom'
export type FloatAlign = 'start' | 'center' | 'end'

export interface PlaceOptions {
  /** Preferred side; the other one is taken when the layer fits only there, or there is more room. */
  side?: FloatSide
  /** Which edges line up: `start` and `end` follow the writing direction. */
  align?: FloatAlign
  /** Gap to the anchor. */
  offset?: number
  /** Least distance to the edges of the viewport. */
  margin?: number
  rtl?: boolean
}

/** The place of a `layer` next to an `anchor` inside a `viewport`; `room` is the height free on the chosen side. */
export function placeFloating(
  anchor: FloatRect,
  layer: { width: number; height: number },
  viewport: { width: number; height: number },
  { side = 'bottom', align = 'start', offset = 6, margin = 8, rtl = false }: PlaceOptions = {},
): { x: number; y: number; side: FloatSide; room: number } {
  const under = anchor.y + anchor.height
  const free = { bottom: viewport.height - under - offset - margin, top: anchor.y - offset - margin }
  const other = side === 'bottom' ? 'top' : 'bottom'
  const s = free[side] >= layer.height || free[side] >= free[other] ? side : other
  const left = anchor.x
  const right = anchor.x + anchor.width - layer.width
  const x = align === 'center' ? (left + right) / 2 : (align === 'start') !== rtl ? left : right
  const y = s === 'bottom' ? under + offset : anchor.y - offset - layer.height
  return {
    // Too wide or too tall to fit: the start of the layer stays in sight.
    x: Math.max(margin, Math.min(x, viewport.width - layer.width - margin)),
    y: Math.max(margin, y),
    side: s,
    room: Math.max(0, free[s]),
  }
}
