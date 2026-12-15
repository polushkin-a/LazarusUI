import { render } from '@testing-library/react'
import { getTheme } from '@lazarus-ui/native'
import { describe, expect, it, vi } from 'vitest'
import { NetWidget, type NetRate } from './NetWidget'

// The network tile's type fits the widest reading it has shown, per unit: a value gaining a digit doesn't resize it
// every tick, and a reading in another unit is never sized for the old one's width.

const seen = vi.hoisted(() => [] as number[])
vi.mock('../../engine', async (orig) => {
  const m = await orig<typeof import('../../engine')>()
  return {
    ...m,
    frameTile: ((...a: Parameters<typeof m.frameTile>) => {
      seen.push((a[3] as { d: { wide: number } }).d.wide)
      return m.frameTile(...a)
    }) as typeof m.frameTile,
  }
})

const t = getTheme('palenight', 'dark')
const box = { width: 164, height: 74 }
const rate = (value: number, unit: string): NetRate => ({ value, unit, digits: 1 })

describe('NetWidget', () => {
  it('keeps the widest reading within a unit, and starts over in another', () => {
    const el = (down: NetRate) => <NetWidget t={t} box={box} label="Net" down={down} up={rate(1, 'KB/s')} />
    const r = render(el(rate(1023.5, 'KB/s')))
    r.rerender(el(rate(9.5, 'KB/s')))
    expect(seen.at(-1)).toBe(6) // still sized for "1023.5"
    r.rerender(el(rate(1, 'MB/s')))
    expect(seen.at(-1)).toBe(3) // "1.0" MB/s: not the KB/s width
  })
})
