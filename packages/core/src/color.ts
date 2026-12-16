// One colour parser for the engine: theme tokens may be any of `#rgb` `#rgba` `#rrggbb` `#rrggbbaa`, `rgb()` /
// `rgba()` (comma or space syntax, numbers or percents) and `oklch()` — what `createTheme({ tokens })` accepts and
// what React Native can paint once turned into `rgba()`.
import { oklch } from './palettes'

/** Red, green, blue 0–255 and alpha 0–1. */
export type RGBA = [number, number, number, number]

const num = (s: string, full: number): number => (s.endsWith('%') ? (Number.parseFloat(s) / 100) * full : Number(s))

/** A colour's sRGB channels, or `null` for anything else (named colours, `hsl()`, `var(--…)`, `color-mix()`). */
export function parseColor(colour: string): RGBA | null {
  const c = colour.trim().toLowerCase()
  const hex = c.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/)
  if (hex) {
    const h = hex[1].length <= 4 ? [...hex[1]].map((x) => x + x).join('') : hex[1]
    const n = (i: number) => Number.parseInt(h.slice(i, i + 2), 16)
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1]
  }
  const fn = c.match(/^(rgba?|oklch)\(\s*([^)]*)\)$/)
  if (!fn) return null
  const parts = fn[2].split(/[\s,/]+/).filter(Boolean)
  if (parts.length < 3 || parts.length > 4) return null
  const a = parts[3] === undefined ? 1 : num(parts[3], 1)
  if (fn[1] === 'oklch') {
    const rgb = parseColor(oklch(num(parts[0], 1), num(parts[1], 0.4), Number.parseFloat(parts[2])))
    return rgb && [rgb[0], rgb[1], rgb[2], a]
  }
  const [r, g, b] = parts.slice(0, 3).map((p) => num(p, 255))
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
