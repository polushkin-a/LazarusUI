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

/** The place of a `layer` beside an `anchor` (a submenu next to its item): on the side the writing goes to, or on the
 * other one where it fits only there or there is more room. Its top lies `lift` above the anchor's, and it moves up as
 * far as it has to; `room` is the height of the viewport. */
export function placeBeside(
  anchor: FloatRect,
  layer: { width: number; height: number },
  viewport: { width: number; height: number },
  { offset = 0, lift = 0, margin = 8, rtl = false }: Omit<PlaceOptions, 'side' | 'align'> & { lift?: number } = {},
): { x: number; y: number; side: 'left' | 'right'; room: number } {
  const after = anchor.x + anchor.width + offset
  const free = { right: viewport.width - after - margin, left: anchor.x - offset - margin }
  const side = rtl ? 'left' : 'right'
  const other = rtl ? 'right' : 'left'
  const s = free[side] >= layer.width || free[side] >= free[other] ? side : other
  const x = s === 'right' ? after : anchor.x - offset - layer.width
  return {
    x: Math.max(margin, Math.min(x, viewport.width - layer.width - margin)),
    y: Math.max(margin, Math.min(anchor.y - lift, viewport.height - layer.height - margin)),
    side: s,
    room: Math.max(0, viewport.height - 2 * margin),
  }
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
