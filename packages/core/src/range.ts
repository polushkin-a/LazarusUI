// The two ends of a range slider.
import { stepBy } from './math'
import type { Ruler } from './ruler'

export type RangeValue = [number, number]
export interface RangeLimits {
  /** The values an end can take. */
  ruler: Pick<Ruler, 'min' | 'max' | 'snap' | 'next'>
  /** Least distance between the ends. Default 0. */
  gap?: number
}

/** The two ends as the slider can show them: within its limits, the lower one first. */
export function endsOf(r: RangeValue, { within }: Pick<Ruler, 'within'>): RangeValue {
  const [a, b] = [within(r[0]), within(r[1])]
  return a <= b ? [a, b] : [b, a]
}

/** How far end `i` can go: from the limit to `gap` before the other end. */
export const endLimits = (r: RangeValue, i: 0 | 1, { ruler: { min, max }, gap = 0 }: RangeLimits): RangeValue =>
  i === 0 ? [min, stepBy(r[1], -gap, -Infinity, Infinity)] : [stepBy(r[0], gap, -Infinity, Infinity), max]

/** The range with its end `i` moved to `v`, or to the nearest value it can take at least `gap` before the other end;
 * where there is none it stays. */
export function moveEnd(r: RangeValue, i: 0 | 1, v: number, limits: RangeLimits): RangeValue {
  const { snap, next } = limits.ruler
  const [lo, hi] = endLimits(r, i, limits)
  /** The place nearest to a limit that is still within it; the limit itself comes back from `next` where none is left. */
  const by = (limit: number, way: 1 | -1) => {
    const near = snap(limit)
    if ((near - limit) * way >= 0) return near
    const past = next(limit, way)
    return past === limit ? Number.NaN : past
  }
  let to = snap(v)
  if (to > hi) to = by(hi, -1)
  if (to < lo) to = by(lo, 1)
  if (!(to >= lo && to <= hi)) return r
  return i === 0 ? [to, r[1]] : [r[0], to]
}

/** The end a press at `v` takes: the nearer one; `null` when both are there, and the first move decides. */
export function nearestEnd(r: RangeValue, v: number): 0 | 1 | null {
  if (r[0] === r[1]) return v < r[0] ? 0 : v > r[0] ? 1 : null
  return Math.abs(v - r[0]) <= Math.abs(v - r[1]) ? 0 : 1
}
