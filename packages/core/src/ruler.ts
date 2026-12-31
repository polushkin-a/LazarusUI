// The scale of a slider: where a value stands on the track, which values it can take, and where a key takes it. One for
// Slider, RangeSlider and Fader of both renderers.
import { clamp, midpoint, snapToStep } from './math'

/** A place marked on a slider's track. */
export interface SliderMark {
  value: number
  /** Text under the mark. */
  label?: string
  /** The step from this mark on, up to the next mark with a `step` of its own. */
  step?: number
}

export interface SliderScale {
  min: number
  max: number
  /** `null`: the slider stops at its marks only. */
  step: number | null
  /** Marks on the track: plain values, or values with a label and a step of their own. */
  marks?: readonly (number | SliderMark)[]
  /** `even`: the marks stand at even distances, however far apart their values are (0, 100, 1000, 10 000). */
  spacing?: 'value' | 'even'
}

export interface Ruler {
  min: number
  max: number
  /** The marks within the limits in order, each with its place on the track, 0–100. */
  marks: (SliderMark & { at: number })[]
  /** `v` within the limits; no number is the lower one. */
  within: (v: number) => number
  /** The place of `v` on the track, 0–100. */
  pct: (v: number) => number
  /** The value at a place on the track, 0–1; not yet one the slider can take. */
  valueAt: (at: number) => number
  /** The nearest value the slider can take. */
  snap: (v: number) => number
  /** The next value it can take up or down from `v`; `v` where there is none. */
  next: (v: number, way: 1 | -1) => number
  /** A tenth of the track up or down, and at least to the next value. */
  page: (v: number, way: 1 | -1) => number
}

/** A stretch of the track with one step. */
interface Stretch {
  from: number
  to: number
  step: number | null
  /** `to` can be taken though it is off the grid of the step: a mark. */
  reach: boolean
}

export function ruler({ min, max, step, marks: given = [], spacing }: SliderScale): Ruler {
  const own = [
    ...new Map(given.map((m) => (typeof m === 'number' ? { value: m } : m)).map((m) => [m.value, m])).values(),
  ]
    .filter((m) => m.value >= min && m.value <= max)
    .sort((a, b) => a.value - b.value)
  const values = own.map((m) => m.value)
  const within = (v: number) => (Number.isNaN(v) ? min : clamp(v, min, max))

  // Places on the track are straight lines between these stops.
  const stops = spacing === 'even' ? [...new Set([min, ...values, max])] : [min, max]
  const pct = (raw: number) => {
    const v = within(raw)
    if (!(max > min)) return 0
    const i = Math.max(
      1,
      stops.findIndex((s) => s >= v),
    )
    const [a, b] = [stops[i - 1] as number, stops[i] as number]
    return ((i - 1 + (v - a) / (b - a)) / (stops.length - 1)) * 100
  }
  const valueAt = (at: number) => {
    const n = clamp(at, 0, 1) * (stops.length - 1)
    const i = Math.min(Math.floor(n), Math.max(0, stops.length - 2))
    const a = stops[i] as number
    return a + (n - i) * ((stops[i + 1] ?? a) - a)
  }

  const starts = [{ from: min, step }]
  for (const m of own) {
    if (m.step === undefined) continue
    if (m.value === min) starts[0] = { from: min, step: m.step }
    else starts.push({ from: m.value, step: m.step })
  }
  const stretches: Stretch[] = starts.map((s, i) => {
    const to = starts[i + 1]?.from ?? max
    return { ...s, to, reach: to < max || values.includes(max) }
  })
  /** The nearest value of a stretch that can be taken. */
  const snapIn = ({ from, to, step: s, reach }: Stretch, v: number) => {
    const can = s === null ? values.filter((m) => m >= from && m <= to) : [snapToStep(v, from, to, s)]
    if (reach || !can.length) can.push(to)
    return can.reduce((a, b) => (v < midpoint(a, b) ? a : b))
  }
  const snap = (raw: number) => {
    const v = within(raw)
    return snapIn([...stretches].reverse().find((s) => s.from <= v) as Stretch, v)
  }
  const next = (v: number, way: 1 | -1) => {
    const s = way > 0 ? stretches.find((r) => v < r.to) : [...stretches].reverse().find((r) => v > r.from)
    if (!s) return v
    if (s.step === null) {
      const on = values.filter((m) => m >= s.from && m <= s.to && (way > 0 ? m > v : m < v))
      return (way > 0 ? on[0] : on.at(-1)) ?? v
    }
    if (!(s.step > 0)) return v
    // The first place of the grid past `v`, but for the noise of a sum like 0.1 + 0.2.
    const n = (v - s.from) / s.step
    const to = s.from + (way > 0 ? Math.floor(n + 1e-9) + 1 : Math.ceil(n - 1e-9) - 1) * s.step
    // A computed step can be just past the limit (3 × 0.1). Snap before deciding there is no next step.
    if (to > s.to && s.reach) return s.to
    const target = snapToStep(to, s.from, s.to, s.step)
    return way > 0 ? Math.max(v, target) : Math.min(v, target)
  }
  return {
    min,
    max,
    marks: own.map((m) => ({ ...m, at: pct(m.value) })),
    within,
    pct,
    valueAt,
    snap,
    next,
    page: (v, way) => {
      const to = snap(valueAt(pct(v) / 100 + way / 10))
      return way > 0 ? Math.max(to, next(v, way)) : Math.min(to, next(v, way))
    },
  }
}

/** Where a slider's fill begins and ends on the track, 0–100: from `origin` (the lower limit by default) to `v`. */
export function fillOf(r: Ruler, v: number, origin = r.min): { from: number; to: number } {
  const [a, b] = [r.pct(origin), r.pct(v)]
  return { from: Math.min(a, b), to: Math.max(a, b) }
}

/** The marks of a Fader without marks of its own: a tick at every eighth, and the limits written at the ends. */
export const eighths = (min: number, max: number, text: (v: number) => string): SliderMark[] =>
  Array.from({ length: 9 }, (_, i) => {
    const value = min + ((max - min) * i) / 8
    return i % 8 ? { value } : { value, label: text(value) }
  })
