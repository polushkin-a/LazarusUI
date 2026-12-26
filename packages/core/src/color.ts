// One colour parser for the engine: theme tokens may be any of `#rgb` `#rgba` `#rrggbb` `#rrggbbaa`, `rgb()` /
// `rgba()` (comma or space syntax, numbers or percents) and `oklch()` — what `createTheme({ tokens })` accepts and
// what React Native can paint once turned into `rgba()`.
import { clamp } from './math'
import { oklch } from './palettes'

/** Red, green, blue 0–255 and alpha 0–1. */
export type RGBA = [number, number, number, number]

/** A number, or a percentage of `full`, held to `0…max` as a browser does. */
const num = (s: string, full: number, max = full): number =>
  clamp(s.endsWith('%') ? (Number.parseFloat(s) / 100) * full : Number(s), 0, max)

/** A CSS angle in degrees: a bare number (or `deg`), `turn`, `rad` or `grad`. */
function angleDeg(s: string): number {
  if (s.endsWith('turn')) return Number.parseFloat(s) * 360
  if (s.endsWith('grad')) return Number.parseFloat(s) * 0.9
  if (s.endsWith('rad')) return (Number.parseFloat(s) * 180) / Math.PI
  return Number.parseFloat(s) // a bare number or `Ndeg`
}

/** A colour's sRGB channels, or `null` for anything else (named colours, `hsl()`, `var(--…)`, `color-mix()`). */
export function parseColor(colour: string): RGBA | null {
  const c = colour.trim().toLowerCase()
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(c)) {
    const h = c.length <= 5 ? [...c.slice(1)].map((x) => x + x).join('') : c.slice(1)
    const n = (i: number) => Number.parseInt(h.slice(i, i + 2), 16)
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1]
  }
  if (!/^(rgba?|oklch)\([^)]*\)$/.test(c)) return null
  const parts = c
    .slice(c.indexOf('(') + 1, -1)
    .split(/[\s,/]+/)
    .filter(Boolean)
  if (parts.length < 3 || parts.length > 4) return null
  const [p0, p1, p2, alpha] = parts as [string, string, string, string?]
  const a = alpha === undefined ? 1 : num(alpha, 1)
  if (c.startsWith('oklch')) {
    const rgb = parseColor(oklch(num(p0, 1), num(p1, 0.4, Number.POSITIVE_INFINITY), angleDeg(p2)))
    return rgb && !Number.isNaN(a) ? [rgb[0], rgb[1], rgb[2], a] : null
  }
  const [r, g, b] = [num(p0, 255), num(p1, 255), num(p2, 255)]
  return [r, g, b, a].some(Number.isNaN) ? null : [r, g, b, a]
}

/**
 * `colour` at opacity `a` (multiplied with its own alpha): `rgba()` for anything `parseColor` reads, else a
 * `color-mix()` the browser resolves (React Native needs a parseable colour there).
 */
export function withAlpha(colour: string, a: number): string {
  const c = parseColor(colour)
  if (!c) return `color-mix(in srgb, ${colour} ${Math.round(a * 1000) / 10}%, transparent)`
  const round = (x: number) => Math.round(x * 1000) / 1000
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${round(c[3] * a)})`
}

/**
 * The hue circle as `n + 1` even sRGB stops (0°, 360/n°, … 360°) at one oklch lightness and chroma, each pulled into
 * gamut: a hue slider's track. The swatch of one hue is `oklch(l, c, h)`.
 */
export function hueStops(c = 0.15, l = 0.7, n = 12): string[] {
  return Array.from({ length: n + 1 }, (_, i) => oklch(l, c, (i * 360) / n))
}
