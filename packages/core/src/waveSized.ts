// Wave Link tiles on the sizing engine (Lazarus docs/plugins/WAVELINK.md, docs/design/TILE_SIZING.md): the plugin's
// mixer / fader / mic state as engine data, and fader positions (0–1) back to Wave Link's values. The output switch
// and the status messages (closed, connecting, removed) still draw with the old Wave Link renderer.
import type { MicData, MixerData, SliderData } from './tileSizing'
import type { FaderTileIn, WaveChannel, WaveMicState, WaveMix } from './waveTiles'

/** A dragged value (shown until it rests) and the fader a finger is on — the client's, merged over the plugin's. */
export interface WaveDrag {
  vals: Record<string, number>
  active: string | null
}
const NO_DRAG: WaveDrag = { vals: {}, active: null }
const lvl = (v: [number, number] | undefined): [number, number] | undefined => v && [v[0] / 100, v[1] / 100]
/** "Personal Mix" → "Personal". */
export const waveMixShort = (name: string) => name.replace(/\s+mix$/i, '')

/** A level 0–100 from a fader position, on the step. */
export const waveLevelAt = (v: number, step = 5) => Math.max(0, Math.min(100, Math.round((v * 100) / step) * step))
/** A Mic/PC balance −100 (mic) … +100 (PC) from a fader position. */
export const waveBalAt = (v: number, step = 5) =>
  Math.max(-100, Math.min(100, Math.round((v * 200 - 100) / step) * step))
/** A Wave mic's gain (0–100 % of `db`) from a fader position, on whole `dbStep`s of dB. */
export const waveGainAt = (v: number, db: number, dbStep = 1) =>
  (Math.max(0, Math.min(db, Math.round((v * db) / dbStep) * dbStep)) * 100) / db

export interface WaveMixerIn {
  channels: WaveChannel[]
  mixes: WaveMix[]
  mix: WaveMix
  /** Channel ids shown, in order (ids Wave Link no longer has read "Removed"). */
  show: string[]
  page: number
  drag?: WaveDrag
  /** Channels in their own colours (off when the tile has its own accent). */
  hues?: boolean
}
/** The mixer: each shown channel in the mix (a muted mix greys every fader), the mix switch when there are several
 * mixes or the mix is muted. `targets[i]` is what fader `i` sets (`ch:<id>:<mix>`), '' for a removed one. */
export function waveMixerData(o: WaveMixerIn): MixerData & { targets: string[] } {
  const dr = o.drag ?? NO_DRAG
  const targets: string[] = []
  const channels = o.show.map((id) => {
    const c = o.channels.find((x) => x.id === id)
    const target = c ? `ch:${id}:${o.mix.id}` : ''
    targets.push(target)
    if (!c) return { name: 'Removed', g: 'link_off', v: 0, val: '—', muted: true }
    const lv = c.mixes[o.mix.id] ?? { level: 0, muted: false }
    const level = dr.vals[target] ?? lv.level
    return {
      name: c.name,
      g: c.glyph,
      src: c.uri,
      v: level / 100,
      val: String(level),
      muted: lv.muted || o.mix.muted,
      lv: lvl(c.meter),
      drag: dr.active === target,
      hue: o.hues === false ? undefined : c.hue,
    }
  })
  const head =
    o.mixes.length > 1 || o.mix.muted
      ? {
          txt: o.mix.muted ? `${waveMixShort(o.mix.name)} muted` : waveMixShort(o.mix.name),
          g: o.mix.glyph,
          alert: o.mix.muted,
        }
      : undefined
  return { channels, page: o.page, ...(head ? { head } : {}), targets }
}

/** One channel / mix / output as a slider (the fader tile). Null when it's gone (the old renderer says so). */
export function waveFaderData(f: FaderTileIn, drag: WaveDrag = NO_DRAG, hues = true): SliderData | null {
  if (f.name === undefined) return null
  const level = drag.vals[f.target] ?? f.level
  return {
    name: f.name,
    g: f.ic.glyph,
    src: f.ic.uri,
    v: level / 100,
    val: String(level),
    muted: f.muted,
    lv: lvl(f.meter ?? undefined),
    drag: drag.active === f.target,
    hue: hues ? f.hue : undefined,
    id: f.kind === 'ch' ? 'wl.channel' : f.kind === 'mix' ? 'wl.mix' : 'wl.out',
    sub: f.sub || undefined,
  }
}

/** An effect's glyph by its name. */
const fxGlyph = (name: string) =>
  /noise/i.test(name)
    ? 'noise_aware'
    : /compress/i.test(name)
      ? 'compress'
      : /clip/i.test(name)
        ? 'shield'
        : /cut|filter|eq/i.test(name)
          ? 'filter_alt'
          : 'tune'

/**
 * The mic: Elgato hardware (dB gain, Mic/PC balance, lock, effects) as the Mic kind; any other mic — mute and gain
 * in % only — as a slider with the mic glyph. `hide` leaves the balance / the effects out (the tile's settings).
 */
export function waveMicData(
  mic: WaveMicState,
  o: { hide?: ('bal' | 'fx')[]; drag?: WaveDrag } = {},
): { kind: 'mic'; d: MicData } | { kind: 'slider'; d: SliderData } {
  const dr = o.drag ?? NO_DRAG
  const gain = dr.vals.gain ?? mic.gain
  const meter = mic.muted ? undefined : lvl(mic.meter)
  if (!mic.wave || !mic.db)
    return {
      kind: 'slider',
      d: {
        name: mic.name,
        g: 'mic',
        gOff: 'mic_off',
        v: gain / 100,
        val: `${gain}%`,
        muted: mic.muted,
        lv: meter,
        drag: dr.active === 'gain',
      },
    }
  const bal = dr.vals.bal ?? mic.bal ?? 0
  return {
    kind: 'mic',
    d: {
      name: mic.name,
      gain: Math.round((gain * mic.db) / 100),
      gmax: mic.db,
      ...(o.hide?.includes('bal') ? {} : { mix: (bal + 100) / 200 }),
      locked: !!mic.lock,
      muted: mic.muted,
      lv: meter,
      fx: o.hide?.includes('fx') ? [] : mic.fx.map((f): [string, string, boolean] => [f.name, fxGlyph(f.name), f.on]),
    },
  }
}
