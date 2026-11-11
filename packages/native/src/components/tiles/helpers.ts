import { GRID } from '../../theme'

/** A widget's on-screen box: its size, and (when placed on a canvas) its absolute cell position. */
export interface WidgetBox {
  width: number
  height: number
  position?: 'absolute'
  left?: number
  top?: number
  right?: number
  bottom?: number
}

export const whole = (v: number) => Math.round(v)

/** Where `v` sits on a min…max scale, 0–1 (clamped; an empty scale reads 0). Gauges and bars fill by it. */
export const fraction = (v: number, min: number, max: number) =>
  max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0

export function cellBox(x: number, y: number, w: number, h: number, cell: number) {
  const step = cell + GRID.gap
  return {
    position: 'absolute' as const,
    left: x * step,
    top: y * step,
    width: w * cell + (w - 1) * GRID.gap,
    height: h * cell + (h - 1) * GRID.gap,
  }
}

export function points(arr: number[], lo: number, hi: number, h: number): string {
  if (arr.length < 2 || hi <= lo) return ''
  return arr
    .map((v, i) => {
      const x = (i / (arr.length - 1)) * 100
      const y = h - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * h
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

export function range(arr: number[], minSpan: number): [number, number] {
  const lo = Math.min(...arr)
  const hi = Math.max(...arr)
  const span = Math.max(hi - lo, minSpan)
  const mid = (lo + hi) / 2
  const pad = span * 0.15
  return [mid - span / 2 - pad, mid + span / 2 + pad]
}
