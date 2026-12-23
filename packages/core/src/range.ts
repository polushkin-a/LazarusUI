// The two ends of a range slider.
import { clamp, snapToStep, stepBy } from './math'

export type RangeValue = [number, number]
export interface RangeLimits {
  min: number
  max: number
  step: number
  /** Least distance between the ends. Default 0. */
  gap?: number
}

/** How far end `i` can go: from the limit to `gap` before the other end. */
export const endLimits = (r: RangeValue, i: 0 | 1, { min, max, gap = 0 }: Omit<RangeLimits, 'step'>): RangeValue =>
  i === 0 ? [min, stepBy(r[1], -gap, -Infinity, Infinity)] : [stepBy(r[0], gap, -Infinity, Infinity), max]

/** The range with its end `i` moved to `v`, on the step grid; it stops `gap` before the other end. */
export function moveEnd(r: RangeValue, i: 0 | 1, v: number, limits: RangeLimits): RangeValue {
  const [lo, hi] = endLimits(r, i, limits)
  // No room between the other end and the limit: it stays.
  if (lo > hi) return r
  let next = snapToStep(v, limits.min, limits.max, limits.step)
  // Off the grid only when the other end is: then the end stops right at the gap.
  if (next < lo || next > hi) next = clamp(next, lo, hi)
  return i === 0 ? [next, r[1]] : [r[0], next]
}

/** The end a press at `v` takes: the nearer one; `null` when both are there, and the first move decides. */
export function nearestEnd(r: RangeValue, v: number): 0 | 1 | null {
  if (r[0] === r[1]) return v < r[0] ? 0 : v > r[0] ? 1 : null
  return Math.abs(v - r[0]) <= Math.abs(v - r[1]) ? 0 : 1
}
