// Small numeric helpers every renderer shares (one clamp, one step snap, one wave line) — so the DOM and React
// Native controls round and draw the same way.

/** `v` held to `lo…hi`. */
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v))

/** How many decimals a number is written with (`0.25` → 2), to strip float noise from stepped values. */
const decimals = (n: number): number => {
  const s = String(n)
  const e = s.indexOf('e-')
  if (e >= 0) return Number(s.slice(e + 2))
  const dot = s.indexOf('.')
  return dot < 0 ? 0 : s.length - dot - 1
}

/**
 * `v` on the step grid that starts at `min` (as a native range input: `min` 1, `step` 2 → 1, 3, 5…), within
 * `min…max`. A step ≤ 0 means no grid.
 */
export function snapToStep(v: number, min: number, max: number, step: number): number {
  if (!(step > 0)) return clamp(v, min, max)
  const n = Math.round((clamp(v, min, max) - min) / step)
  const d = Math.max(decimals(step), decimals(min))
  let out = Number((min + n * step).toFixed(d))
  // The last whole step can overshoot `max` when the range isn't a multiple of the step.
  while (out > max) out = Number((out - step).toFixed(d))
  return out
}

/** The SVG path of the flowing line the wave progress and the CSV recorder draw: a sine with a 28px period and a
 * ±1.9 swing around y 5 (a 10px-tall box), `len` px long in 1px steps. */
/** The progress wave's height at `x` px along it, in a 10-px-tall band (period 28, amplitude 1.9 around 5). */
export const waveY = (x: number) => 5 + Math.sin((x / 28) * Math.PI * 2) * 1.9

export function wavePath(len: number): string {
  let d = 'M 0 5'
  for (let x = 0; x <= len; x += 1) d += ` L ${x} ${waveY(x).toFixed(2)}`
  return d
}
