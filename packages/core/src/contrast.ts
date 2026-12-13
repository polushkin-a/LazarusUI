/**
 * WCAG 2.x contrast between two sRGB colours (`#rgb`, `#rrggbb`, `rgb()` / `rgba()` — alpha ignored). Every theme
 * token is concrete sRGB, so a theme's text / surface pairs can be checked at build time and in tests.
 */

function channels(colour: string): [number, number, number] {
  const hex = colour.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((x) => x + x).join('') : hex[1]
    const n = Number.parseInt(h, 16)
    return [n >> 16, (n >> 8) & 255, n & 255]
  }
  const fn = colour.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3])]
  throw new Error(`contrastRatio: not an sRGB colour: ${colour}`)
}

const linear = (c: number) => {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

/** Relative luminance, 0 (black) – 1 (white). */
export function luminance(colour: string): number {
  const [r, g, b] = channels(colour)
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** Contrast ratio, 1 – 21. WCAG AA asks 4.5 for body text, 3 for large text and UI parts. */
export function contrastRatio(a: string, b: string): number {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
