import { describe, expect, it } from 'vitest'
import { eighths, fillOf, ruler } from './ruler'

/** Every value the keys stop at, from `v` on. */
const walk = (r: ReturnType<typeof ruler>, v: number, way: 1 | -1) => {
  const out = [v]
  for (let i = 0; i < 40; i++) {
    const to = r.next(out.at(-1) as number, way)
    if (to === out.at(-1)) return out
    out.push(to)
  }
  throw new Error('endless')
}

describe('one step', () => {
  const r = ruler({ min: -50, max: 50, step: 25 })

  it('a scale may begin below zero', () => {
    expect([r.pct(-50), r.pct(0), r.pct(25), r.valueAt(0.5), r.valueAt(1)]).toEqual([0, 50, 75, 0, 50])
    expect([r.snap(-60), r.snap(-13), r.snap(-12), r.snap(49)]).toEqual([-50, -25, 0, 50])
    expect(walk(r, -50, 1)).toEqual([-50, -25, 0, 25, 50])
    expect(walk(r, 50, -1)).toEqual([50, 25, 0, -25, -50])
  })

  it('a value outside of the limits, or none, stands at a limit', () => {
    expect([r.pct(-999), r.pct(999), r.pct(Number.NaN), r.within(Number.NaN), r.within(80)]).toEqual([
      0, 100, 0, -50, 50,
    ])
    expect(ruler({ min: 5, max: 5, step: 1 })).toMatchObject({ marks: [] })
    expect([ruler({ min: 5, max: 5, step: 1 }).pct(5), ruler({ min: 5, max: 5, step: 1 }).valueAt(0.5)]).toEqual([0, 5])
  })

  it('keeps to the grid that starts at `min`, without the noise of decimals', () => {
    const odd = ruler({ min: 0, max: 10, step: 4 })
    expect([odd.snap(10), walk(odd, 0, 1), odd.next(5, 1), odd.next(5, -1)]).toEqual([8, [0, 4, 8], 8, 4])
    const fine = ruler({ min: 0, max: 0.5, step: 0.1 })
    expect(walk(fine, 0, 1)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5])
    expect(walk(fine, 0.5, -1)).toEqual([0.5, 0.4, 0.3, 0.2, 0.1, 0])
    const free = ruler({ min: 0, max: 1, step: 0 })
    expect([free.snap(0.123), free.next(0.5, 1)]).toEqual([0.123, 0.5])
  })

  it('decimal steps reach their last stop by key, and ties between marks go up', () => {
    const decimal = ruler({ min: 0, max: 0.3, step: 0.1 })
    expect(walk(decimal, 0, 1)).toEqual([0, 0.1, 0.2, 0.3])
    const marks = ruler({ min: 0, max: 1, step: null, marks: [0.1, 0.2] })
    expect(marks.snap(0.15)).toBe(0.2)
    expect(marks.snap(0.14999)).toBe(0.1)
  })
  it('a page is a tenth of the track, or a step where that is more', () => {
    const fine = ruler({ min: 0, max: 100, step: 1 })
    expect([fine.page(50, 1), fine.page(50, -1), fine.page(95, 1), fine.page(3, -1)]).toEqual([60, 40, 100, 0])
    expect([r.page(0, 1), r.page(0, -1)]).toEqual([25, -25])
  })
})

describe('a step that changes at the marks', () => {
  const marks = [
    { value: 0, step: 5, label: 'min' },
    { value: 20, step: 20 },
    50,
    { value: 100, step: 100 },
    { value: 500 },
  ]
  const r = ruler({ min: 0, max: 500, step: 1, marks })

  it('holds from its mark to the next mark that has one', () => {
    expect(walk(r, 0, 1)).toEqual([0, 5, 10, 15, 20, 40, 60, 80, 100, 200, 300, 400, 500])
    expect(walk(r, 500, -1)).toEqual(walk(r, 0, 1).reverse())
    expect([r.snap(17), r.snap(29), r.snap(31), r.snap(140), r.snap(160)]).toEqual([15, 20, 40, 100, 200])
  })

  it('a mark that is off the grid before it is never passed over', () => {
    const odd = ruler({ min: 0, max: 30, step: 10, marks: [{ value: 14, step: 8 }, 30] })
    expect(walk(odd, 0, 1)).toEqual([0, 10, 14, 22, 30])
    expect(walk(odd, 30, -1)).toEqual([30, 22, 14, 10, 0])
    expect([odd.snap(13), odd.snap(11)]).toEqual([14, 10])
    expect(walk(ruler({ min: 0, max: 25, step: 10, marks: [25] }), 0, 1)).toEqual([0, 10, 20, 25])
  })

  it('marks are put in order, each once, and those outside of the limits left out', () => {
    const some = ruler({ min: 0, max: 100, step: 1, marks: [80, { value: 20, label: 'x' }, 20, 120, -5] })
    expect(some.marks).toEqual([
      { value: 20, at: 20 },
      { value: 80, at: 80 },
    ])
  })
})

describe('marks alone', () => {
  it('`step: null` stops at them only', () => {
    const r = ruler({ min: 0, max: 100, step: null, marks: [10, 25, 90] })
    expect([r.snap(0), r.snap(18), r.snap(60), r.snap(100)]).toEqual([10, 25, 90, 90])
    expect([walk(r, 10, 1), walk(r, 90, -1), r.next(50, 1), r.next(50, -1)]).toEqual([
      [10, 25, 90],
      [90, 25, 10],
      90,
      25,
    ])
    expect([r.page(10, 1), r.page(90, 1)]).toEqual([25, 90])
    expect(ruler({ min: 0, max: 100, step: null }).snap(30)).toBe(100)
  })

  it('and a mark with a step opens the values after it', () => {
    const r = ruler({ min: 0, max: 40, step: null, marks: [0, 10, { value: 20, step: 5 }] })
    expect(walk(r, 0, 1)).toEqual([0, 10, 20, 25, 30, 35, 40])
    expect(walk(r, 40, -1)).toEqual([40, 35, 30, 25, 20, 10, 0])
  })
})

describe('even spacing', () => {
  it('a slider whose limits are one value stands still at it', () => {
    const one = ruler({ min: 5, max: 5, step: 1, marks: [5], spacing: 'even' })
    expect([one.pct(5), one.valueAt(0), one.valueAt(1)]).toEqual([0, 5, 5])
  })

  const r = ruler({ min: 0, max: 10_000, step: 100, marks: [0, 100, 1000, 10_000], spacing: 'even' })

  it('stands the marks at even distances, and places between them by value', () => {
    expect(r.marks.map((m) => Math.round(m.at))).toEqual([0, 33, 67, 100])
    expect([r.pct(5500), r.pct(50)].map((p) => Math.round(p * 10) / 10)).toEqual([83.3, 16.7])
    expect([0, 1 / 6, 0.5, 5 / 6, 1].map((at) => Math.round(r.valueAt(at)))).toEqual([0, 50, 550, 5500, 10_000])
    for (const v of [0, 40, 100, 730, 1000, 9999]) expect(r.valueAt(r.pct(v) / 100)).toBeCloseTo(v, 6)
  })

  it('without marks is the plain scale', () => {
    expect(ruler({ min: 0, max: 10, step: 1, spacing: 'even' }).pct(3)).toBe(30)
  })
})

it('a fader without marks has a tick at every eighth, and its limits written', () => {
  const marks = eighths(0, 200, (v) => `${v}%`)
  expect(marks.map((m) => m.value)).toEqual([0, 25, 50, 75, 100, 125, 150, 175, 200])
  expect(marks.flatMap((m) => m.label ?? [])).toEqual(['0%', '200%'])
})

it('the fill goes from the origin to the value, on either side of it', () => {
  const r = ruler({ min: -50, max: 50, step: 1 })
  expect([fillOf(r, 25, 0), fillOf(r, -25, 0), fillOf(r, 25)]).toEqual([
    { from: 50, to: 75 },
    { from: 25, to: 50 },
    { from: 0, to: 75 },
  ])
})
