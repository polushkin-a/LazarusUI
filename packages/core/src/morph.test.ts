import { describe, expect, it } from 'vitest'
import { LOADER_SHAPES, morphPath } from './morph'

const points = (d: string) =>
  [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]) - 50, Number(m[2]) - 50] as const)
const dist = ([x, y]: readonly [number, number]) => Math.hypot(x, y)

describe('morphPath', () => {
  it('every shape has the same commands, so any two blend number by number', () => {
    const shape = (d: string) => d.replace(/[\d.]+/g, '#')
    const [a, ...rest] = LOADER_SHAPES.map((s) => shape(morphPath(s)))
    for (const r of rest) expect(r).toBe(a)
    expect(points(morphPath('circle'))).toHaveLength(96)
    expect(morphPath('star').endsWith(' Z')).toBe(true)
  })

  it('a circle: every point 46 out, the first straight up', () => {
    const p = points(morphPath('circle'))
    for (const q of p) expect(dist(q)).toBeCloseTo(46, 1)
    expect(p[0]).toEqual([0, -46])
  })

  it('a diamond: tips on the axes, its sides pulled in between them', () => {
    const p = points(morphPath('diamond'))
    expect(dist(p[0])).toBeCloseTo(46, 1) // up
    expect(dist(p[24])).toBeCloseTo(46, 1) // right
    expect(dist(p[12])).toBeLessThan(40) // 45°: the middle of a side
  })

  it('a star: as many tips as asked, with valleys between them', () => {
    const tips = (d: string) => {
      const r = points(d).map(dist)
      return r.filter((x, i) => x > r[(i + r.length - 1) % r.length] && x >= r[(i + 1) % r.length]).length
    }
    expect(tips(morphPath('star'))).toBe(8)
    expect(tips(morphPath('star', 6))).toBe(6)
    const r = points(morphPath('star')).map(dist)
    expect(Math.min(...r)).toBeCloseTo(46 * 0.7, 0)
  })
})
