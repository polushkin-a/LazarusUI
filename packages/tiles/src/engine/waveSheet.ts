// The Wave Link detail sheet — canon "Block - Wave Link Tiles" §08: the channel big, its value, the 64 pt fader,
// presets 0 / 25 / 50 / 75 / 100, a row per mix (its own fader + mute; tap the name to drive the big fader with it),
// the apps routed in and the channel's effects. Bottom sheet in portrait, side sheet in landscape (the renderer's).
import type { WaveChannel, WaveMix } from './waveTiles'
import { txt } from './text'

export interface SheetRow {
  id: string
  name: string
  glyph: string
  v: number
  muted: boolean
  /** The big fader drives this mix. */
  on: boolean
  /** "52 %" / "muted". */
  vt: string
  target: string
}
export interface SheetVM {
  name: string
  glyph: string
  uri?: string
  app: boolean
  /** "Spotify · Chrome", or what the channel is when nothing is routed in. */
  apps: string
  v: number
  muted: boolean
  mixName: string
  /** The status line under the mix name and its tone. */
  stT: string
  stTone: 'crit' | 'onVar' | 'on'
  /** `ch:<id>:<mix>` — the big fader's and the mute button's target. */
  target: string
  presets: { v: number; on: boolean }[]
  rows: SheetRow[]
  fx: { id: string; name: string; on: boolean }[]
  meter: [number, number] | null
}

const PRESETS = [0, 25, 50, 75, 100]

/** The sheet for channel `c`, its big fader on `mix` ('all' = the channel's own level). */
export function waveSheet(
  c: WaveChannel,
  mixes: WaveMix[],
  mix: string,
  o: { step?: number; meters?: boolean } = {},
): SheetVM {
  const lv = c.mixes[mix] ?? { level: 0, muted: false }
  const v = lv.level
  const m = lv.muted
  const step = o.step || 5
  const [stT, stTone]: [string, SheetVM['stTone']] = m
    ? [txt().mutedKept, 'crit']
    : v === 0
      ? [txt().silent, 'onVar']
      : v === 100
        ? [txt().fullLevel, 'on']
        : [txt().stepPct(step), 'onVar']
  return {
    name: c.name,
    glyph: c.glyph,
    uri: c.uri,
    app: !!c.app,
    apps: c.apps.length ? c.apps.join(' · ') : txt().noAppsRouted,
    v,
    muted: m,
    mixName: mix === 'all' ? txt().allMixes : (mixes.find((x) => x.id === mix)?.name ?? ''),
    stT,
    stTone,
    target: `ch:${c.id}:${mix}`,
    presets: PRESETS.map((p) => ({ v: p, on: p === v })),
    rows: mixes.map((x) => {
      const r = c.mixes[x.id] ?? { level: 0, muted: false }
      return {
        id: x.id,
        name: x.name,
        glyph: x.glyph,
        v: r.level,
        muted: r.muted,
        on: x.id === mix,
        vt: r.muted ? txt().mutedLower : txt().pct(r.level),
        target: `ch:${c.id}:${x.id}`,
      }
    }),
    fx: c.effects,
    meter: o.meters ? (m ? [0, 0] : (c.meter ?? [0, 0])) : null,
  }
}
