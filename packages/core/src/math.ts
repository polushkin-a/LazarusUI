// Small numeric helpers every renderer shares (one clamp, one step snap, one wave line) — so the DOM and React
// Native controls round and draw the same way.

/** `v` held to `lo…hi`. */
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v))

/** How many decimals a number is written with (`0.25` → 2), to strip float noise from stepped values. */
const decimals = (n: number): number => {
  const [m, e] = String(n).split('e') as [string, string?]
  const dot = m.indexOf('.')
  const own = dot < 0 ? 0 : m.length - dot - 1
  // `1.5e-7`: the mantissa's own decimals, moved by the exponent (an `e+21` needs none).
  return Math.max(0, own - Number(e ?? 0))
}

// toFixed accepts up to 100 decimal places. Finer values already carry the available precision.
const rounded = (v: number, digits: number) => (digits > 100 ? v : Number(v.toFixed(digits)))

/** Halfway between decimal values, e.g. 0.15 between 0.1 and 0.2. */
export function midpoint(a: number, b: number): number {
  return rounded(a / 2 + b / 2, Math.max(decimals(a), decimals(b)) + 1)
}

/**
 * `v` on the step grid that starts at `min` (as a native range input: `min` 1, `step` 2 → 1, 3, 5…), within
 * `min…max`. A step ≤ 0 means no grid.
 */
export function snapToStep(v: number, min: number, max: number, step: number): number {
  // An empty range (as a native range input with `max` below `min`): its one value, without the grid that would
  // otherwise walk down from `min` one step at a time (however small `step`, however far apart the two are).
  if (max <= min) return min
  if (!(step > 0)) return clamp(v, min, max)
  const value = clamp(v, min, max)
  const n = Math.floor((value - min) / step)
  // Beyond that many steps two adjacent indices may be the same number.
  if (!Number.isSafeInteger(n)) return value
  const d = Math.max(decimals(step), decimals(min))
  const lower = clamp(rounded(min + n * step, d), min, max)
  const upper = rounded(min + (n + 1) * step, d)
  return upper > max || value < midpoint(lower, upper) ? lower : upper
}

/** `v` moved by `d` (a stepper's ± step), within `min…max`, without float noise: 0.1 + 0.2 is 0.3. Unlike
 * {@link snapToStep} it keeps a value that is off the grid off it (a typed 7 steps by 5 to 12). */
export function stepBy(v: number, d: number, min: number, max: number): number {
  return clamp(rounded(v + d, Math.max(decimals(v), decimals(d))), min, max)
}

/** The progress wave's height at `x` px along it, in a 10-px-tall band (period 28, amplitude 1.9 around 5). */
export const waveY = (x: number) => 5 + Math.sin((x / 28) * Math.PI * 2) * 1.9

/** The SVG path of the flowing line the wave progress draws: a sine with a 28px period and a
 * ±1.9 swing around y 5 (a 10px-tall box), `len` px long in 1px steps. */
export function wavePath(len: number): string {
  let d = 'M 0 5'
  for (let x = 0; x <= len; x += 1) d += ` L ${x} ${waveY(x).toFixed(2)}`
  return d
}

/** A saved secret as a masked field shows it: its first `visible` characters only when at least twice as many stay
 * hidden (a PIN or a short password shows none), then 6–16 dots. */
export function maskSecret(value: string, visible = 4): string {
  const head = value.length >= visible * 3 ? visible : 0
  return value.slice(0, head) + '•'.repeat(clamp(value.length - head, 6, 16))
}

/** A copy of a list with the item at `from` moved to `to`. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list]
  out.splice(to, 0, ...out.splice(from, 1))
  return out
}

/** How far along a 0–1 value is, as 0–100; `undefined` where it is not known. */
export const percent = (v?: number | null): number | undefined =>
  v == null || Number.isNaN(v) ? undefined : clamp(v * 100, 0, 100)
