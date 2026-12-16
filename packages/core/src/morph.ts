// The loader's shapes as SVG paths that morph into one another: each shape is its radius sampled at the same N
// angles round the centre, so any two paths have the same commands and a straight blend of their numbers (SMIL
// `<animate attributeName="d">`, React Native's Animated string interpolation) is a smooth morph.
// viewBox 0 0 100 100, centred, the outermost points 46 out from the centre; first point straight up.

export type MorphShape = 'circle' | 'diamond' | 'star'

/** The shapes the loader cycles through, in order. */
export const LOADER_SHAPES: readonly MorphShape[] = ['circle', 'diamond', 'star']

const N = 96
const R = 46

/** The shape's radius (0–1) at angle `a` (radians, 0 = up). */
function radius(shape: MorphShape, a: number, points: number): number {
  if (shape === 'diamond') {
    // a superellipse with p a little over 1: a diamond with its corners softened
    const p = 1.25
    return (Math.abs(Math.cos(a)) ** p + Math.abs(Math.sin(a)) ** p) ** (-1 / p)
  }
  if (shape === 'star') {
    // rounded tips, sharper valleys: the raised cosine to a power above 1
    const inner = 0.7
    return inner + (1 - inner) * ((1 + Math.cos(points * a)) / 2) ** 1.6
  }
  return 1
}

/** A shape as an SVG path in a 100×100 box (`points`: the star's tips, default 8). */
export function morphPath(shape: MorphShape, points = 8): string {
  const out: string[] = []
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2
    const r = R * radius(shape, a, points)
    const x = Math.round((50 + r * Math.sin(a)) * 100) / 100
    const y = Math.round((50 - r * Math.cos(a)) * 100) / 100
    out.push(`${i ? 'L' : 'M'}${x} ${y}`)
  }
  return `${out.join(' ')} Z`
}
