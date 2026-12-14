import { describe, expect, it } from 'vitest'
import { SAMPLE_KINDS as KINDS } from '../../samples'
import { spanPx } from '@lazarus-ui/core'
import type { WxData } from '../weatherTiles'
import { frameTile, type TileNode } from './index'
import { wxTileData } from './wxParts'

// Weather on the sizing engine (rounds 15–16): every shape draws, the plugin's model maps onto the engine's data.
const wx = KINDS.weather
const real = (w: number, h: number, cell: number, d = wx.d, scale?: number) =>
  frameTile(wx, spanPx(w, cell), spanPx(h, cell), { cell, d, scale })
const texts = (n: TileNode[]) => n.flatMap((x) => (x.k === 't' ? [x.txt] : []))
const finite = (n: TileNode) => [n.x, n.y, n.w, n.h].every(Number.isFinite)

const PLUGIN: WxData = {
  place: 'Home',
  cc: '',
  upd: '09:30',
  now: { t: -3.4, feels: -8, k: 'snow', hum: 80, wind: 12.6, prec: 1 },
  today: { hi: 1, lo: -6, rain: 10, rise: '08:01', set: '16:20' },
  hours: [
    [10, -3, 'snow', 30, false],
    [11, -2, 'clear', 0, true],
  ],
  days: [
    ['Today', 'clear', 1, -6, 0],
    ['Sat', 'rain', 4, 0, 60],
  ],
  night: true,
}

describe('weather', () => {
  it('every view, footprint, cell and scale draws finite nodes', () => {
    const vs = [
      wx.d,
      { ...wx.d, view: 'hours' as const },
      { ...wx.d, view: 'days' as const },
      { ...wx.d, cc: '', t: -12, rain: 5, det: ['wind', 'set'] },
      { ...wx.d, view: 'days' as const, days: wx.d.days.slice(0, 2) },
      { ...wx.d, hours: [], days: [] },
    ]
    for (const d of vs)
      for (const cell of [52, 64, 74, 96])
        for (const scale of [undefined, 1.5])
          for (let w = 1; w <= 4; w++)
            for (let h = 1; h <= 8; h++) {
              const f = real(w, h, cell, d, scale)
              expect(f.nodes.every(finite), `${d.view} ${w}x${h}@${cell}`).toBe(true)
            }
  })
  it('the forecast from 240 × 330: the hours panel, the week, today’s dot; a smaller tile the now block', () => {
    const big = real(4, 4, 74).nodes
    expect(texts(big)).toEqual(expect.arrayContaining(['Now', 'Today', 'Sat', 'Lisbon · PT']))
    expect(big.some((n) => n.k === 'r' && n.sh)).toBe(true)
    expect(texts(real(2, 2, 74).nodes)).toContain('Partly cloudy')
    expect(texts(real(1, 1, 74).nodes)).toEqual(['21°'])
  })
  it('details are picked by key, not by their words: a language where two share a word keeps both', () => {
    const same = { humidity: 'Ветер', wind: 'Ветер' }
    const hum = `${wx.d.hum}%`
    let side = 0
    for (const [w, h] of [
      [4, 4],
      [4, 5],
      [5, 5],
      [6, 6],
      [8, 8],
    ])
      for (const cell of [74, 96, 128]) {
        const own = texts(real(w, h, cell).nodes)
        const f = frameTile(wx, spanPx(w, cell), spanPx(h, cell), { cell, text: same })
        // the humidity cell shows exactly where it shows with the library's words
        expect(texts(f.nodes).includes(hum), `${w}×${h} @${cell}`).toBe(own.includes(hum))
        if (own.includes(hum) && own.filter((x) => x === 'Feels').length === 1) side++
      }
    expect(side).toBeGreaterThan(0)
  })
  it('the details setting picks the cells', () => {
    const t = texts(real(2, 2, 96, { ...wx.d, det: ['hum'] }).nodes)
    expect(t).toContain('Humidity')
    expect(t).not.toContain('Feels')
  })
  it('the plugin model: "Now" first, padded hours, night glyphs, the wind unit, a named place without a country', () => {
    const d = wxTileData(PLUGIN, 'hours', { units: 'f', cnt: 2, details: ['feels'] })
    expect(d).toMatchObject({ cond: 'Snow', g: 'weather_snowy', wind: '13 mph', det: ['feels'], cc: '' })
    expect(d.hours).toEqual([
      ['Now', -3.4, 'weather_snowy', 10],
      ['10', -3, 'weather_snowy', 30],
    ])
    expect(d.days[0]).toEqual(['Today', 'clear_night', 1, -6, 0])
    expect(wxTileData(PLUGIN, 'now').hours).toHaveLength(3)
    expect(texts(real(2, 2, 74, wxTileData(PLUGIN, 'now')).nodes)).toContain('Home')
  })
})
