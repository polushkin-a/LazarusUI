import { describe, expect, it } from 'vitest'
import { fader, faderStep, faderValueAt } from './waveFader'

describe('fader', () => {
  it('splits the track around the handle: fill to the value, track after, a gap each side', () => {
    const f = fader({ v: 65, dir: 'h', th: 64 })
    expect(f.p).toBe(65)
    expect(f.value).toBe(65)
    expect(f.segs).toEqual([
      { a: 0, aPx: 0, b: 65, bPx: -8, tone: 'primary', ra: 22, rb: 8 },
      { a: 65, aPx: 8, b: 100, bPx: 0, tone: 'track', ra: 8, rb: 22 },
    ])
    expect(fader({ v: 0, dir: 'v', th: 30 }).segs[0].bPx).toBe(-6)
    expect(fader({ v: 0, dir: 'v', th: 22 }).segs[0].bPx).toBe(-4)
    expect(fader({ dir: 'v', th: 22 }).p).toBe(0) // no value yet
    expect(fader({ v: 140, dir: 'v', th: 22 }).p).toBe(100)
  })

  it('ticks at the step (minor), every 25 (major) and tall at 100; never under the handle', () => {
    const f = fader({ v: 65, dir: 'h', th: 64, step: 5 })
    const qs = f.ticks.map((t) => t.q)
    expect(qs).toContain(5)
    expect(qs).not.toContain(65) // under the handle
    const t100 = f.ticks.find((t) => t.q === 100)
    expect(t100).toMatchObject({ len: 32, off: -20, tone: 'onVar', op: 0.9 })
    expect(f.ticks.find((t) => t.q === 50)).toMatchObject({ len: 19, tone: 'onPrimary', op: 0.6 }) // on the fill
    expect(f.ticks.find((t) => t.q === 75)).toMatchObject({ op: 0.55 }) // major, off the fill
    expect(f.ticks.find((t) => t.q === 80)).toMatchObject({ len: 10, op: 0.35 }) // minor
    expect(fader({ v: 100, dir: 'h', th: 64 }).ticks.find((t) => t.q === 50)?.op).toBe(0.6)
  })

  it('draws every 10 for 1–2 % steps, majors only on thin faders, none when asked', () => {
    expect(fader({ v: 47, dir: 'h', th: 64, step: 1 }).ticks.map((t) => t.q)[0]).toBe(10)
    expect(fader({ v: 60, dir: 'h', th: 64, step: 10 }).ticks.map((t) => t.q)[0]).toBe(10)
    expect(fader({ v: 40, dir: 'h', th: 26 }).ticks.map((t) => t.q)).toEqual([25, 50, 75, 100])
    expect(fader({ v: 40, dir: 'h', th: 26, ticks: 'none' }).ticks).toEqual([])
    expect(fader({ v: 99, dir: 'h', th: 64 }).ticks.find((t) => t.q === 100)).toBeUndefined()
    expect(fader({ v: 100, dir: 'h', th: 64 }).ticks.find((t) => t.q === 25)?.tone).toBe('onPrimary')
  })

  it('balance: track both sides, fill from the centre, the centre is the tall tick', () => {
    const r = fader({ bal: 40, dir: 'h', th: 48 })
    expect(r.p).toBe(70)
    expect(r.value).toBe(40)
    expect(r.bal).toBe(true)
    expect(r.segs.map((s) => s.tone)).toEqual(['track', 'track', 'tertiary'])
    expect(r.segs[2]).toMatchObject({ a: 50, b: 70, ra: 3 })
    expect(r.ticks.find((t) => t.q === 60)?.tone).toBe('tc')
    const l = fader({ bal: -40, dir: 'h', th: 48 })
    expect(l.segs[2]).toMatchObject({ a: 30, b: 50, rb: 3 })
    expect(l.ticks.find((t) => t.q === 40)?.tone).toBe('tc')
    const c = fader({ bal: 0, dir: 'h', th: 48 })
    expect(c.segs).toHaveLength(2)
    expect(fader({ bal: 30, dir: 'h', th: 48, ticks: 'all' }).ticks.find((t) => t.q === 50)).toMatchObject({ op: 0.9 })
    expect(fader({ bal: -50, dir: 'h', th: 48, ticks: 'all' }).ticks.find((t) => t.q === 100)?.len).toBe(14)
  })

  it('a caught step widens the handle and haloes it; muted dims, badges, greys the fill', () => {
    expect(fader({ v: 50, dir: 'h', th: 64 })).toMatchObject({
      hw: 6,
      ov: 4,
      halo: 0,
      handle: 'on',
      op: 1,
      badge: null,
    })
    expect(fader({ v: 50, dir: 'h', th: 64, catch: 1 })).toMatchObject({ hw: 10, halo: 4 })
    expect(fader({ v: 50, dir: 'h', th: 26, catch: 2 })).toMatchObject({ hw: 8, ov: 3, halo: 6 })
    expect(fader({ v: 50, dir: 'h', th: 26 }).hw).toBe(4)
    const m = fader({ v: 60, dir: 'h', th: 64, muted: true })
    expect(m).toMatchObject({ handle: 'onVar', op: 0.5, badge: { size: 28, glyph: 'volume_off', fs: 17 } })
    expect(m.segs[0].tone).toBe('onVar')
    expect(fader({ v: 60, dir: 'v', th: 20, muted: true, mg: 'mic_off' }).badge).toEqual({
      size: 18,
      glyph: 'mic_off',
      fs: 11,
    })
    expect(fader({ v: 60, dir: 'v', th: 40, muted: true, badge: false }).badge).toBeNull()
  })

  it('the chip says the value, the mute, the balance — or what it was told', () => {
    const chip = (o: Parameters<typeof fader>[0]) => fader({ ...o, chip: true }).chip
    expect(fader({ v: 5, dir: 'h', th: 64 }).chip).toBeNull()
    expect(chip({ v: 65, dir: 'h', th: 64 })).toEqual({ text: '65 %', small: false })
    expect(chip({ v: 65, dir: 'v', th: 30 })).toEqual({ text: '65', small: true })
    expect(chip({ v: 65, dir: 'h', th: 26 })?.text).toBe('65 %')
    expect(chip({ v: 60, dir: 'h', th: 64, muted: true })?.text).toBe('60 % · still muted')
    expect(chip({ v: 60, dir: 'v', th: 30, muted: true })?.text).toBe('60')
    expect(chip({ v: 60, dir: 'h', th: 26, muted: true })?.text).toBe('60 · muted')
    expect(chip({ bal: 0, dir: 'h', th: 48 })?.text).toBe('Centre')
    expect(chip({ bal: -40, dir: 'h', th: 48 })?.text).toBe('Mic +40')
    expect(chip({ bal: 25, dir: 'h', th: 48 })?.text).toBe('PC +25')
    // dB from the live position, muted or not (the mic gain); 1 dB steps of +75 dB land on whole dB and on 100
    expect(chip({ v: faderValueAt(0.52, { step: 100 / 75 }), dir: 'v', th: 40, db: 75 })?.text).toBe('+39 dB')
    expect(faderValueAt(1, { step: 100 / 75 })).toBe(100)
    expect(faderValueAt(0.99, { step: 200 / 75 })).toBe(98.666667)
    expect(chip({ v: 52, dir: 'v', th: 40, db: 75 })?.text).toBe('+39 dB')
    expect(chip({ v: 52, dir: 'h', th: 26, db: 75, muted: true })?.text).toBe('+39 dB')
  })

  it('meters: ok → warn → crit by level, dimmed when muted', () => {
    expect(fader({ v: 70, dir: 'v', th: 44, meter: [72, 64] }).meters).toEqual([
      { level: 72, tone: 'warn', op: 1 },
      { level: 64, tone: 'ok', op: 1 },
    ])
    expect(fader({ v: 70, dir: 'v', th: 44, meter: [95, -3], muted: true }).meters).toEqual([
      { level: 95, tone: 'crit', op: 0.45 },
      { level: 0, tone: 'ok', op: 0.45 },
    ])
    expect(fader({ v: 70, dir: 'v', th: 44, meter: null }).meters).toEqual([])
  })
})

describe('faderValueAt', () => {
  it('snaps a touch to the step and clamps', () => {
    expect(faderValueAt(0.47, { step: 5 })).toBe(45)
    expect(faderValueAt(0.48, {})).toBe(50)
    expect(faderValueAt(1.3, { step: 10 })).toBe(100)
    expect(faderValueAt(-0.2, { step: 1 })).toBe(0)
  })
  it('balance runs −100…100 and snaps to the centre within one step', () => {
    expect(faderValueAt(0.52, { bal: true, step: 5 })).toBe(0)
    expect(faderValueAt(0.3, { bal: true, step: 5 })).toBe(-40)
    expect(faderValueAt(1, { bal: true })).toBe(100)
    expect(faderValueAt(0, { bal: true, step: 10 })).toBe(-100)
  })
})

describe('faderStep', () => {
  it('a light tick per step, a strong one at the ends, nothing when still', () => {
    expect(faderStep(40, 40)).toBe(0)
    expect(faderStep(40, 45)).toBe(1)
    expect(faderStep(5, 0)).toBe(2)
    expect(faderStep(95, 100)).toBe(2)
    expect(faderStep(-5, 0, true)).toBe(2)
    expect(faderStep(-95, -100, true)).toBe(2)
    expect(faderStep(10, 15, true)).toBe(1)
  })
})
