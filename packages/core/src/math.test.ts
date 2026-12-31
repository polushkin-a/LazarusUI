import { describe, expect, it } from 'vitest'
import { clamp, maskSecret, percent, snapToStep, stepBy, wavePath } from './math'

describe('clamp', () => {
  it('holds a value to its range', () => {
    expect(clamp(5, 0, 10)).toBe(5)
    expect(clamp(-1, 0, 10)).toBe(0)
    expect(clamp(11, 0, 10)).toBe(10)
  })
})

it('percent keeps to 0–100, and knows no NaN', () => {
  expect([0.5, 1.7, -1, Number.NaN, null, undefined].map(percent)).toEqual([
    50,
    100,
    0,
    undefined,
    undefined,
    undefined,
  ])
})

describe('snapToStep', () => {
  it('an empty range is its one value, however fine the step or far the ends', () => {
    expect(snapToStep(50, 10, 3, 1)).toBe(10)
    expect(snapToStep(0, 1e10, -1e10, 1e-4)).toBe(1e10)
  })

  it('snaps on the grid that starts at min, not at 0', () => {
    expect(snapToStep(2, 1, 9, 2)).toBe(3)
    expect(snapToStep(1.9, 1, 9, 2)).toBe(1)
    expect(snapToStep(4.2, 1, 9, 2)).toBe(5)
  })
  it('stays within min…max, also when the range is not a whole number of steps', () => {
    expect(snapToStep(-5, 0, 10, 3)).toBe(0)
    expect(snapToStep(10, 0, 10, 3)).toBe(9)
    expect(snapToStep(99, 0, 10, 3)).toBe(9)
    expect(snapToStep(10, 0, 10, 4)).toBe(8) // rounds up to 12, past max
  })
  it('strips float noise from decimal steps', () => {
    expect(snapToStep(0.3, 0, 1, 0.1)).toBe(0.3)
    expect(snapToStep(0.7000001, 0.05, 1, 0.05)).toBe(0.7)
    expect(snapToStep(3e-7, 0, 1, 1e-7)).toBe(3e-7)
  })
  it('exact decimal midpoints go to the higher step, even with a negative origin', () => {
    expect(snapToStep(0.15, 0, 1, 0.1)).toBe(0.2)
    expect(snapToStep(0.149999999, 0, 1, 0.1)).toBe(0.1)
    expect(snapToStep(-0.085, -0.11, 1, 0.01)).toBe(-0.08)
  })
  it('steps finer than toFixed or the representable grid do not throw or loop', () => {
    expect(stepBy(0, 1e-105, 0, 1)).toBe(1e-105)
    expect(snapToStep(1e-105, 0, 1, 1e-105)).toBe(1e-105)
    expect(snapToStep(0.5, 0, 1, 1e-105)).toBe(0.5)
  })
  it('no grid for a step ≤ 0', () => {
    expect(snapToStep(0.123, 0, 1, 0)).toBe(0.123)
  })
})

describe('wavePath', () => {
  it('draws a 28px-period sine around y 5, one point per px', () => {
    const d = wavePath(28)
    expect(d.startsWith('M 0 5 L 0 5.00 L 1 ')).toBe(true)
    expect(d.split(' L ')).toHaveLength(30)
    expect(d).toContain(' L 7 6.90') // a quarter period up the swing: 5 + 1.9
    expect(d.endsWith(' L 28 5.00')).toBe(true)
  })
})

describe('maskSecret', () => {
  it('shows the head of a long secret only, then 6–16 dots', () => {
    expect(maskSecret('sk-abcdef123456')).toBe(`sk-a${'•'.repeat(11)}`)
    expect(maskSecret('1234')).toBe('••••••') // a PIN shows none of itself
    expect(maskSecret('abcd1234')).toBe('••••••••')
    expect(maskSecret('x'.repeat(40), 2)).toBe(`xx${'•'.repeat(16)}`)
  })
})

describe('stepBy', () => {
  it('steps without float noise, within the range, keeping an off-grid value off it', () => {
    expect(stepBy(0.2, 0.1, 0, 1)).toBe(0.3)
    expect(stepBy(0.3, -0.1, 0, 1)).toBe(0.2)
    expect(stepBy(7, 5, 0, 100)).toBe(12)
    expect(stepBy(98, 5, 0, 100)).toBe(100)
    expect(stepBy(1, -5, 0, 100)).toBe(0)
    expect(stepBy(1.5e-7, 1e-7, 0, 1)).toBe(2.5e-7) // e-notation keeps its mantissa's digits
    expect(stepBy(1e21, 1e21, 0, 1e22)).toBe(2e21)
  })
})
