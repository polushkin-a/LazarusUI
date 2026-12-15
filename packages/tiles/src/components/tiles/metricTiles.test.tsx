import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getTheme } from '@lazarus-ui/native'
import { BarWidget, markAt } from './BarWidget'
import { GraphWidget } from './GraphWidget'
import { NetWidget } from './NetWidget'
import { SpeedometerWidget } from './SpeedometerWidget'
import { TileTextProvider } from '../text'
import { ValueWidget } from './ValueWidget'
import { VerticalBarWidget } from './VerticalBarWidget'

// The metric tiles: the reading and its unit, the level by the tile's thresholds, the max line, no reading.

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 16, height: h * 74 + (h - 1) * 16 })
const text = (el: React.ReactElement) => {
  const r = render(el)
  const s = r.container.textContent
  r.unmount()
  return s
}
/** The colour the reading is drawn in. */
const colourOf = (el: React.ReactElement, reading: string) => {
  const r = render(el)
  const c = getComputedStyle(screen.getAllByText(reading)[0]).color
  r.unmount()
  return c
}

describe('ValueWidget', () => {
  const v = (value: number | null, w = 1, h = 1, extra = {}) => (
    <ValueWidget t={t} box={box(w, h)} label="CPU temp" value={value} unit="°C" warn={75} crit={85} {...extra} />
  )
  it('the reading rounded, its unit and label; no reading is "—"', () => {
    expect(text(v(62.4))).toBe('CPU temp62°C')
    expect(text(v(null, 2, 1))).toBe('CPU temp—°C')
    expect(text(<ValueWidget t={t} box={box(1, 1)} label="Load" value={1.23456} unit="" digits={2} />)).toContain(
      '1.23',
    )
  })
  it('sized to the widest reading of this source only: another source starts over', () => {
    const big = { label: 'Disk read', value: 12345.6, digits: 1, unit: 'MB' }
    const small = { label: 'CPU load', value: 50, digits: 0, unit: '%' }
    const size = (c: HTMLElement, txt: string) => getComputedStyle(within(c).getByText(txt)).fontSize
    const fresh = render(<ValueWidget t={t} box={box(2, 1)} {...small} />)
    const want = size(fresh.container, '50')
    fresh.unmount()
    const r = render(<ValueWidget t={t} box={box(2, 1)} {...big} />)
    const wide = size(r.container, '12345.6')
    r.rerender(<ValueWidget t={t} box={box(2, 1)} {...small} />)
    expect(size(r.container, '50')).toBe(want)
    expect(want).not.toBe(wide)
    // the same source crossing a digit keeps its size
    r.rerender(<ValueWidget t={t} box={box(2, 1)} {...small} value={100} />)
    const hundred = size(r.container, '100')
    r.rerender(<ValueWidget t={t} box={box(2, 1)} {...small} value={7} />)
    expect(size(r.container, '7')).toBe(hundred)
    r.unmount()
  })
  it('no reading: sized for the mark in the words now, not a longer one from before', () => {
    const none = { label: 'CPU load', value: null, unit: '%' }
    const fresh = render(<ValueWidget t={t} box={box(2, 1)} {...none} />)
    const want = getComputedStyle(within(fresh.container).getByText('—')).fontSize
    fresh.unmount()
    const tile = (o: object) => (
      <TileTextProvider text={o}>
        <ValueWidget t={t} box={box(2, 1)} {...none} />
      </TileTextProvider>
    )
    const r = render(tile({ noValue: 'no reading yet' }))
    r.rerender(tile({}))
    expect(getComputedStyle(within(r.container).getByText('—')).fontSize).toBe(want)
    r.unmount()
  })
  it('2×2 adds the session max', () => {
    expect(text(v(62.4, 2, 2, { history: [50, 70, 62] }))).toContain('max70°')
  })
  it('the colour follows the thresholds: ok, warn, crit', () => {
    const [ok, warn, crit] = [62, 80, 90].map((x) => colourOf(v(x), String(x)))
    expect(new Set([ok, warn, crit]).size).toBe(3)
  })
})

describe('bars, gauges, rates, graphs', () => {
  it('the bar and the vertical bar: label and reading; the max line sits where it says', () => {
    expect(text(<BarWidget t={t} box={box(2, 1)} label="GPU load" value={42} unit="%" />)).toBe('GPU load42%')
    expect(text(<VerticalBarWidget t={t} box={box(1, 2)} label="RAM" value={70} unit="%" />)).toBe('RAM70%')
    // `mark: true` = the default detent at 90 %; a number = that value, as % of the range; none = none.
    expect(markAt(true, 100)).toBe(90)
    expect(markAt(80, 200)).toBe(40)
    expect(markAt(undefined, 100)).toBeNull()
  })
  it('the speedometer and the network rates', () => {
    expect(text(<SpeedometerWidget t={t} box={box(2, 2)} label="FPS" value={144} max={240} unit="fps" />)).toBe(
      '144fpsFPS',
    )
    const net = text(
      <NetWidget
        t={t}
        box={box(2, 1)}
        label="Ethernet"
        down={{ value: 12.34, unit: 'MB/s', digits: 1 }}
        up={{ value: null, unit: 'MB/s', digits: 1 }}
      />,
    )
    expect(net).toContain('12.3 MB/s')
    expect(net).toContain('—')
  })
  it('the graph: label, reading and unit over its history', () => {
    expect(
      text(<GraphWidget t={t} box={box(2, 2)} label="FPS" value={120} history={[100, 110, 120]} unit="fps" />),
    ).toMatch(/^FPS120fps/)
  })
})
