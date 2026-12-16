// Wave Link tiles — canon "Block - Wave Link Tiles" (tiles.js `LZT.wave.*`). Every tile is data: groups (rows) →
// stacks → items, which maps 1:1 onto views, built here from Wave Link's live state and the tile's size so the phone
// and the PC draw it the same. Pure: no callbacks — a control carries an action (`WvAct`) that the renderer turns
// into plugin input. Faders carry their `FaderIn` without the drag state (chip / catch), which the renderer adds.
import { type FaderIn, gainText } from './waveFader'
import { type OutName, outName, outShort } from './waveOutName'
import { txt } from './text'

/** Theme tokens a Wave Link tile paints with (`light` = the near-white ink over an app icon). */
export type WvTok =
  | 'on'
  | 'onVar'
  | 'onPc'
  | 'onPrimary'
  | 'onStatus'
  | 'primary'
  | 'warn'
  | 'crit'
  | 's1'
  | 's2'
  | 's3'
  | 'pc'
  | 'track'
  | 'light'
  | 'none'

/** A channel / mix / device picture: Wave Link's own icon (a PNG) when it has one, else a glyph on a token. */
export interface WvIcon {
  glyph: string
  uri?: string
  bg: WvTok
  fg: WvTok
}
/** What a control does: mute / open (the detail sheet) / mix / page / unmuteMix / lock / fx / main / toggle. */
export interface WvAct {
  verb: string
  id?: string
  n?: number
}
/** Flex: a number grows, `shrink` may shrink, absent = its own size. */
type Flex = number | 'shrink' | undefined

export type WvItem =
  | { k: 'pill'; w?: number; muted: boolean; value: string; ic: WvIcon; iz: number; open?: WvAct; mute?: WvAct }
  | { k: 'ic'; z: number; ic: WvIcon; act?: WvAct }
  | { k: 'tx'; txt: string; fs: number; fw: number; tone: WvTok; mono?: boolean; ta?: 'left' | 'center'; flex?: Flex }
  | { k: 'tl'; t1: string; t2: string; fs: number; mono2?: boolean; tone2: WvTok }
  | { k: 'tt'; t1: string; t2: string; fs: number; fs2: number; tone2: WvTok }
  | {
      k: 'btn'
      h: number
      /** Width px, or `fill`; absent = its content. */
      w?: number | 'fill'
      pad?: number
      r: number
      bg: WvTok
      fg: WvTok
      glyph?: string
      gfs: number
      txt?: string
      fs: number
      mono?: boolean
      op?: number
      flex?: Flex
      act?: WvAct
    }
  | { k: 'seg'; h: number; opts: { label: string; on: boolean; act: WvAct }[] }
  /** Page dots (each a button), or `small` — a static position marker (the output switch's "2 of 4"). */
  | { k: 'dots'; n: number; at: number; small?: boolean }
  | { k: 'sp' }
  | { k: 'gone'; txt: string; flex?: Flex }
  | { k: 'f'; fd: FaderIn; target: string; flex?: Flex; locked?: boolean; lbl?: string }

export interface WvStack {
  dir: 'row' | 'column'
  flex?: Flex
  w?: number
  /** Stretch to the group's full height. */
  fill?: boolean
  gap: number
  ai: 'center' | 'stretch' | 'flex-start' | 'flex-end' | 'baseline'
  jc: 'center' | 'flex-start' | 'space-between'
  op?: number
  bg?: WvTok
  r?: number
  h?: number
  pad?: [number, number]
  /** A 2-px inset outline (a row that's switching). */
  ring?: WvTok
  act?: WvAct
  items: WvItem[]
}
export interface WvGroup {
  flex?: Flex
  /** A fixed height, px. */
  h?: number
  gap: number
  ai: 'center' | 'stretch' | 'flex-end'
  jc: 'center' | 'flex-start'
  stacks: WvStack[]
}
export interface WaveVM {
  /** A calm message instead of controls (Wave Link closed, connecting, removed). */
  msg?: { glyph: string; title: string; sub: string }
  /** Padding: top, right, bottom, left. */
  pad: [number, number, number, number]
  gap: number
  bg?: WvTok
  fg?: WvTok
  groups: WvGroup[]
  /** The crit "Stream muted · tap to unmute" banner over a muted mix. */
  ban?: { txt: string; act: WvAct }
  /** A single-purpose tile: the whole tile is this button. */
  tap?: WvAct
  /** Centre the groups vertically (a list shorter than the tile), instead of from the top. */
  center?: boolean
}

// ── Live Wave Link state, as the plugin sends it (levels 0…100) ──────────────────────────────────────────────
export interface WaveMix {
  id: string
  name: string
  glyph: string
  level: number
  muted: boolean
}
export interface WaveChannel {
  id: string
  name: string
  glyph: string
  /** Wave Link's own icon as a data URI (an app's icon, or a built-in picture). */
  uri?: string
  /** It's an app's icon (drawn edge to edge) rather than a glyph on a surface. */
  app?: boolean
  apps: string[]
  /** Per mix: its level and mute. */
  mixes: Record<string, { level: number; muted: boolean }>
  effects: { id: string; name: string; on: boolean }[]
  meter?: [number, number]
  /** The channel's colour, from its Wave Link icon (the plugin reads the PNG); absent for a grey icon. */
  hue?: number
}
export interface WaveOutput {
  id: string
  name: string
  glyph: string
  level: number
  muted: boolean
  mixId: string
  gone?: boolean
}
export interface WaveMicState {
  name: string
  /** Elgato hardware: dB gain, Mic/PC mix, gain lock, DSP effects. */
  wave: boolean
  muted: boolean
  gain: number
  /** The gain at 100, dB (Wave hardware: 75) — the gain then reads "+39 dB" and steps `dbStep` dB; absent = %. */
  db?: number
  /** Mic/PC balance, −100 (mic) … +100 (PC). */
  bal?: number
  lock?: boolean
  fx: { id: string; name: string; on: boolean }[]
  meter?: [number, number]
}
export type WaveConn = 'ok' | 'closed' | 'connecting'

// ── Builders' bricks ─────────────────────────────────────────────────────────────────────────────────────────
const stack = (o: Partial<WvStack> & { items: WvItem[] }): WvStack => ({
  dir: 'column',
  gap: 6,
  ai: 'center',
  jc: 'flex-start',
  ...o,
})
const group = (o: Partial<WvGroup> & { stacks: WvStack[] }): WvGroup => ({
  gap: 6,
  ai: 'center',
  jc: 'flex-start',
  ...o,
})
const vm = (o: Partial<WaveVM> & { groups: WvGroup[] }): WaveVM => ({ pad: [12, 12, 12, 12], gap: 8, ...o })
const tx = (txt: string | number, o: Partial<Extract<WvItem, { k: 'tx' }>> = {}): WvItem => ({
  k: 'tx',
  txt: String(txt),
  fs: 12,
  fw: 700,
  tone: 'on',
  ta: 'center',
  flex: 'shrink',
  ...o,
})
const btn = (o: Partial<Extract<WvItem, { k: 'btn' }>>): WvItem => ({
  k: 'btn',
  h: 32,
  r: 99,
  bg: 's2',
  fg: 'on',
  gfs: 18,
  fs: 13,
  ...o,
})
const mute = (m: boolean, z: number, act?: WvAct, w?: number): WvItem =>
  btn({
    h: z,
    w: w ?? z,
    glyph: m ? 'volume_off' : 'volume_up',
    gfs: 17,
    bg: m ? 'crit' : 's2',
    fg: m ? 'onStatus' : 'on',
    act,
  })
const sp: WvItem = { k: 'sp' }
const msg = (glyph: string, title: string, sub = ''): WaveVM => vm({ msg: { glyph, title, sub }, groups: [] })

/** A channel's picture: its Wave Link icon, or the glyph on --s2. */
export const chIcon = (c: Pick<WaveChannel, 'glyph' | 'uri' | 'app'>): WvIcon =>
  c.uri ? { glyph: c.glyph, uri: c.uri, bg: c.app ? 'none' : 's2', fg: 'on' } : { glyph: c.glyph, bg: 's2', fg: 'on' }
const mixIcon = (m: Pick<WaveMix, 'glyph'>): WvIcon => ({ glyph: m.glyph, bg: 'pc', fg: 'onPc' })
const outIcon = (o: Pick<WaveOutput, 'glyph'>): WvIcon => ({ glyph: o.glyph, bg: 's2', fg: 'on' })
const short = (name: string) => name.replace(/\s+mix$/i, '')
const closedMsg = (w: number, h: number, wide: boolean) =>
  msg('tune', w * h <= 4 ? txt().waveClosedShort : txt().waveClosed, wide ? txt().waveOpenMixer : '')

/** A cell count → px on the canon grid (74 cells, 16 gaps) — only for the builders' fit maths. */
export interface WaveBox {
  /** Cells. */
  w: number
  h: number
  /** Px. */
  width: number
  /** Px; absent = the canon grid's (74 cells, 16 gaps). */
  height?: number
}

// ── Mixer ───────────────────────────────────────────────────────────────────────────────────────────────────
export interface MixerIn {
  conn: WaveConn
  mixes: WaveMix[]
  /** The mix the faders control. */
  mix: string
  channels: WaveChannel[]
  /** Channel ids the tile shows, in order; ids no longer in Wave Link show "Removed". */
  show: string[]
  /** Names of shown channels Wave Link no longer has (for the removed column). */
  page: number
  meters?: boolean
  step?: number
  /** Short columns (icon + value pill over the fader) even on a tall tile. */
  compact?: boolean
  /** A tall column's head: the icon only or the name only (default both). */
  label?: 'icon' | 'name'
}
/** A mixer column's widest (wider tiles widen the gaps instead); +6 with meters. */
const COL_MAX = 64
/** Columns that fit a mixer tile's width (≥ 46 px each, 54 with meters). */
export function mixerPerPage(width: number, meters?: boolean): number {
  return Math.max(1, Math.floor((width - 24 + 6) / ((meters ? 54 : 46) + 6)))
}

export function waveMixer(b: WaveBox, o: MixerIn): WaveVM {
  if (o.conn === 'closed') return closedMsg(b.w, b.h, b.w >= 4 || b.h >= 4)
  if (o.conn === 'connecting') return msg('sync', txt().connecting, b.w >= 4 || b.h >= 4 ? txt().waveLooking : '')
  const mix = o.mixes.find((m) => m.id === o.mix) ?? o.mixes[0]
  if (!mix) return msg('tune', txt().noMixes, txt().addMix)
  const tall = b.h >= 3 && !o.compact
  const met = !!o.meters
  const gap = 6
  const aw = b.width - 24
  const per = mixerPerPage(b.width, met)
  const pages = Math.max(1, Math.ceil(o.show.length / per))
  const pg = Math.min(Math.max(0, o.page), pages - 1)
  const shown = o.show.slice(pg * per, pg * per + per)
  // The columns fill the width: as many as a page holds (or all, on one page), each up to COL_MAX wide, the rest
  // shared out as gaps — so a wide tile (the PC preview, a big phone) gets air between its faders, not a gap at the end.
  const n = pages > 1 ? per : Math.max(1, shown.length)
  const cw = Math.min(met ? COL_MAX + 6 : COL_MAX, Math.floor((aw - (n - 1) * gap) / n))
  const colGap = n > 1 ? Math.floor((aw - n * cw) / (n - 1)) : 0
  const mm = mix.muted
  const step = o.step || 5

  const hd: WvItem[] = []
  if (o.mixes.length > 1 && b.w >= 3)
    hd.push({
      k: 'seg',
      h: 30,
      opts: o.mixes.map((m) => ({ label: short(m.name), on: m.id === mix.id, act: { verb: 'mix', id: m.id } })),
    })
  else {
    const next = o.mixes[(o.mixes.indexOf(mix) + 1) % o.mixes.length]
    hd.push(
      btn({
        h: 30,
        pad: 10,
        glyph: mix.glyph,
        txt: short(mix.name),
        fs: 12.5,
        gfs: 16,
        act: o.mixes.length > 1 ? { verb: 'mix', id: next.id } : undefined,
      }),
    )
  }
  hd.push(sp)
  if (pages > 1)
    hd.push(
      b.w <= 2
        ? btn({
            h: 30,
            pad: 10,
            txt: `${pg + 1} / ${pages}`,
            mono: true,
            fs: 12,
            bg: 'none',
            fg: 'onVar',
            act: { verb: 'page', n: (pg + 1) % pages },
          })
        : { k: 'dots', n: pages, at: pg },
    )

  const cols = shown.map((id): WvStack => {
    const c = o.channels.find((x) => x.id === id)
    if (!c)
      return stack({
        w: cw,
        items: [
          { k: 'ic', z: tall ? 32 : 26, ic: { glyph: 'link_off', bg: 's2', fg: 'onVar' } },
          { k: 'gone', txt: tall ? txt().removedInWave : txt().removed, flex: 1 },
        ],
      })
    const lv = c.mixes[mix.id] ?? { level: 0, muted: false }
    const th = Math.min(cw - (met ? 12 : 0), tall ? 44 : 38)
    const fd = (ticks: 'all' | 'major'): WvItem => ({
      k: 'f',
      lbl: c.name,
      target: `ch:${id}:${mix.id}`,
      flex: 1,
      fd: {
        v: lv.level,
        dir: 'v',
        th,
        step,
        muted: lv.muted || mm,
        badge: !mm,
        meter: met ? (c.meter ?? [0, 0]) : null,
        ticks,
      },
    })
    const open: WvAct = { verb: 'open', id }
    const muteAct: WvAct = { verb: 'mute', id: `ch:${id}:${mix.id}` }
    if (!tall)
      // Two rows: the icon and value share one pill on top, so the fader gets the full height.
      return stack({
        w: cw,
        fill: true,
        gap: 8,
        op: mm ? 0.4 : 1,
        items: [
          {
            k: 'pill',
            muted: lv.muted,
            value: String(lv.level),
            ic: chIcon(c),
            iz: cw >= 52 ? 24 : 20,
            open,
            mute: muteAct,
          },
          fd('major'),
        ],
      })
    return stack({
      w: cw,
      fill: true,
      gap: 7,
      op: mm ? 0.4 : 1,
      items: [
        ...(o.label === 'name' ? [] : [{ k: 'ic', z: 32, ic: chIcon(c), act: open } as WvItem]),
        ...(o.label === 'icon' ? [] : [tx(c.name, { fs: 11, fw: 600, tone: 'onVar' })]),
        fd('all'), // a column is ≥ 46 px (54 with meters), so a tall fader is always ≥ 34 thick
        tx(lv.level, { mono: true, fs: 14, tone: lv.muted ? 'onVar' : 'on' }),
        mute(lv.muted, 32, muteAct),
      ],
    })
  })
  return vm({
    groups: [
      group({ stacks: [stack({ dir: 'row', flex: 1, items: hd })] }),
      group({ flex: 1, gap: colGap, ai: 'stretch', stacks: cols }),
    ],
    ban: mm ? { txt: txt().mixMuted(short(mix.name)), act: { verb: 'unmuteMix', id: mix.id } } : undefined,
  })
}

// ── Channel / Mix / Output fader ────────────────────────────────────────────────────────────────────────────
export interface FaderTileIn {
  conn: WaveConn
  kind: 'ch' | 'mix' | 'out'
  /** Absent: the picked thing no longer exists (removed channel, unplugged device). */
  name?: string
  ic: WvIcon
  /** The second line: the mix it controls / "Mix master" / the device. */
  sub: string
  level: number
  muted: boolean
  /** `ch:<id>:<mix|all>` / `mix:<id>` / `out:<id>` — what the fader and mute act on. */
  target: string
  step?: number
  meter?: [number, number] | null
  /** A channel's colour (`WaveChannel.hue`). */
  hue?: number
}

export function waveFaderTile(b: WaveBox, o: FaderTileIn): WaveVM {
  if (o.conn !== 'ok')
    return o.conn === 'closed'
      ? msg('tune', b.w * b.h <= 2 ? txt().closed : txt().waveClosed)
      : msg('sync', txt().connecting)
  if (o.name === undefined)
    return msg(
      'link_off',
      b.w * b.h <= 2 ? txt().removed : o.kind === 'out' ? txt().deviceUnplugged : txt().channelRemoved,
      b.w * b.h >= 4 ? txt().pickAnother : '',
    )
  const m = o.muted
  const v = o.level
  const step = o.step || 5
  const open: WvAct = { verb: 'open', id: o.target }
  const muteAct: WvAct = { verb: 'mute', id: o.target }
  const F = (fd: Partial<FaderIn> & Pick<FaderIn, 'dir' | 'th'>, flex?: Flex): WvItem => ({
    k: 'f',
    lbl: o.name,
    target: o.target,
    flex: flex ?? (fd.dir === 'v' ? 1 : undefined),
    fd: { v, step, muted: m, meter: o.meter ?? null, ...fd },
  })
  const vTone: WvTok = m ? 'onVar' : 'on'
  if (b.w === 1) {
    if (b.h === 2)
      return vm({
        pad: [8, 8, 8, 8],
        groups: [
          group({
            flex: 1,
            ai: 'stretch',
            jc: 'center',
            stacks: [
              stack({
                flex: 1,
                gap: 8,
                items: [
                  { k: 'pill', muted: m, value: String(v), ic: o.ic, iz: 24, open, mute: muteAct },
                  F({ dir: 'v', th: 30, ticks: 'major' }),
                ],
              }),
            ],
          }),
        ],
      })
    return vm({
      pad: [12, 8, 10, 8],
      groups: [
        group({
          flex: 1,
          ai: 'stretch',
          jc: 'center',
          stacks: [
            stack({
              flex: 1,
              items: [
                { k: 'ic', z: 34, ic: o.ic, act: open },
                tx(o.name, { fs: 11.5 }),
                tx(o.sub, { fs: 10.5, fw: 600, tone: 'onVar' }),
                F({ dir: 'v', th: 36, ticks: b.h >= 4 ? 'all' : 'major' }),
                tx(v, { mono: true, fs: 16, tone: vTone }),
                mute(m, 36, muteAct),
              ],
            }),
          ],
        }),
      ],
    })
  }
  if (b.h === 1) {
    const mid = stack({
      flex: 1,
      gap: 7,
      ai: 'stretch',
      jc: 'center',
      act: open,
      items: [{ k: 'tl', t1: o.name, t2: o.sub, fs: 12, tone2: 'onVar' }, F({ dir: 'h', th: 26, ticks: 'major' })],
    })
    const left = b.w >= 3 ? [stack({ items: [{ k: 'ic', z: 36, ic: o.ic, act: open }] })] : []
    const right =
      b.w >= 4
        ? [
            stack({ w: 38, items: [tx(v, { mono: true, fs: 16, tone: vTone })] }),
            stack({ items: [mute(m, 40, muteAct)] }),
          ]
        : [
            stack({
              items: [
                btn({
                  h: 40,
                  w: 50,
                  txt: m ? undefined : String(v),
                  glyph: m ? 'volume_off' : undefined,
                  mono: true,
                  fs: 14,
                  bg: m ? 'crit' : 's2',
                  fg: m ? 'onStatus' : 'on',
                  act: muteAct,
                }),
              ],
            }),
          ]
    return vm({ pad: [0, 12, 0, 12], groups: [group({ flex: 1, gap: 10, stacks: [...left, mid, ...right] })] })
  }
  // 2×2
  return vm({
    groups: [
      group({
        gap: 10,
        stacks: [
          stack({ items: [{ k: 'ic', z: 32, ic: o.ic, act: open }] }),
          stack({
            flex: 1,
            ai: 'stretch',
            items: [{ k: 'tt', t1: o.name, t2: o.sub, fs: 13.5, fs2: 11.5, tone2: 'onVar' }],
          }),
          stack({ items: [mute(m, 34, muteAct)] }),
        ],
      }),
      group({
        flex: 1,
        ai: 'flex-end',
        stacks: [
          stack({
            dir: 'row',
            flex: 1,
            ai: 'baseline',
            gap: 3,
            items: [
              tx(v, { mono: true, fs: 30, tone: vTone, ta: 'left' }),
              tx('%', { fs: 13, fw: 600, tone: 'onVar' }),
            ],
          }),
        ],
      }),
      group({ stacks: [stack({ flex: 1, ai: 'stretch', items: [F({ dir: 'h', th: 36, ticks: 'all' })] })] }),
    ],
  })
}

/** The fader tile's input for a channel in one mix (or all), a mix's master, or an output device. */
export function faderTileIn(
  kind: 'ch' | 'mix' | 'out',
  id: string,
  mixId: string,
  s: {
    conn: WaveConn
    channels: WaveChannel[]
    mixes: WaveMix[]
    outputs: WaveOutput[]
    step?: number
    meters?: boolean
  },
): FaderTileIn {
  const base = { conn: s.conn, kind, step: s.step }
  if (kind === 'mix') {
    const m = s.mixes.find((x) => x.id === id)
    return {
      ...base,
      name: m?.name,
      ic: mixIcon(m ?? { glyph: 'headphones' }),
      sub: txt().mixMaster,
      level: m?.level ?? 0,
      muted: !!m?.muted,
      target: `mix:${id}`,
    }
  }
  if (kind === 'out') {
    const d = s.outputs.find((x) => x.id === id)
    const mx = s.mixes.find((x) => x.id === d?.mixId)
    return {
      ...base,
      name: d && !d.gone ? d.name : undefined,
      ic: outIcon(d ?? { glyph: 'headphones' }),
      sub: mx ? short(mx.name) : txt().output,
      level: d?.level ?? 0,
      muted: !!d?.muted,
      target: `out:${id}`,
    }
  }
  const c = s.channels.find((x) => x.id === id)
  const all = mixId === 'all'
  // "All mixes" is the channel's own level (the plugin sends it as `mixes.all`); older data: the first mix's.
  const lv = c && (c.mixes[mixId] ?? (all ? c.mixes[s.mixes[0]?.id] : undefined))
  const own = all && !!c?.mixes.all
  const mx = s.mixes.find((x) => x.id === mixId)
  return {
    ...base,
    name: c?.name,
    ic: chIcon(c ?? { glyph: 'tune' }),
    sub: all ? txt().allMixes : mx ? short(mx.name) : '',
    level: lv?.level ?? 0,
    muted: (!all || own) && !!lv?.muted,
    target: `ch:${id}:${mixId}`,
    meter: s.meters ? (c?.meter ?? [0, 0]) : null,
    hue: c?.hue,
  }
}

// ── Mic ─────────────────────────────────────────────────────────────────────────────────────────────────────
export function waveMicTile(
  b: WaveBox,
  conn: WaveConn,
  mic: WaveMicState | null,
  o: { step?: number; dbStep?: number; meters?: boolean; hide?: ('bal' | 'fx')[] } = {},
): WaveVM {
  if (conn !== 'ok') return conn === 'closed' ? closedMsg(b.w, b.h, false) : msg('sync', txt().connecting)
  // The tile's "Show" picks: the Mic/PC balance and the effect buttons can go; gain and mute always stay.
  const noBal = !!o.hide?.includes('bal')
  const noFx = !!o.hide?.includes('fx')
  if (!mic)
    return msg('mic_off', b.w * b.h <= 2 ? txt().noMic : txt().noMicrophone, b.w * b.h >= 4 ? txt().connectMic : '')
  const { wave, muted: m, lock } = mic
  const gain = mic.gain
  const bal = mic.bal ?? 0
  const step = o.step || 5
  const gainT = gainText(gain, mic.db)
  const met = o.meters && mic.meter ? (m ? ([0, 0] as [number, number]) : mic.meter) : null
  const muteAct: WvAct = { verb: 'mute', id: 'mic' }
  const G = (fd: Pick<FaderIn, 'dir' | 'th' | 'ticks'>): WvItem => ({
    k: 'f',
    target: 'gain',
    locked: !!lock,
    flex: fd.dir === 'v' ? 1 : undefined,
    // a dB mic steps whole dB (default 1): one step = dbStep × 100 / db %
    fd: {
      v: gain,
      step: mic.db ? ((o.dbStep || 1) * 100) / mic.db : step,
      muted: m,
      badge: false,
      meter: met,
      db: mic.db,
      ...fd,
    },
  })
  const B = (fd: Pick<FaderIn, 'dir' | 'th' | 'ticks'>): WvItem => ({
    k: 'f',
    target: 'bal',
    flex: fd.dir === 'v' ? 1 : undefined,
    fd: { bal, step, ...fd },
  })
  const micBtn = (h: number, w: number | 'fill', r: number, gfs: number, txt?: string) =>
    btn({
      h,
      w,
      r,
      glyph: m ? 'mic_off' : 'mic',
      gfs,
      txt,
      fs: 14,
      bg: m ? 'crit' : 's2',
      fg: m ? 'onStatus' : 'on',
      act: muteAct,
    })
  const lockB = (z: number) =>
    btn({
      h: z,
      w: z,
      glyph: lock ? 'lock' : 'lock_open',
      gfs: Math.round(z * 0.5),
      bg: lock ? 'pc' : 's2',
      fg: lock ? 'onPc' : wave ? 'on' : 'onVar',
      op: wave ? 1 : 0.45,
      act: wave ? { verb: 'lock' } : undefined,
    })
  const balT = bal === 0 ? txt().balCentre : bal < 0 ? txt().balMic(-bal) : txt().balPc(bal)
  const nos = (t: string): WvItem =>
    tx(txt().notSupportedFor(t), { fs: 11, fw: 600, tone: 'onVar', ta: 'left', flex: 1 })
  const sub = wave ? txt().waveHardware : txt().standardMic

  if (b.w === 1 && b.h === 1)
    return vm({
      bg: m ? 'crit' : 's1',
      fg: m ? 'onStatus' : 'on',
      tap: muteAct,
      groups: [
        group({
          flex: 1,
          jc: 'center',
          stacks: [
            stack({
              flex: 1,
              jc: 'center',
              gap: 3,
              items: [
                { k: 'ic', z: 40, ic: { glyph: m ? 'mic_off' : 'mic', bg: 'none', fg: m ? 'onStatus' : 'on' } },
                tx(m ? txt().muted : txt().mic, { fs: 12.5, tone: m ? 'onStatus' : 'on' }),
              ],
            }),
          ],
        }),
      ],
    })
  if (b.h === 1)
    return vm({
      pad: [0, 12, 0, 10],
      groups: [
        group({
          flex: 1,
          gap: 10,
          stacks: [
            stack({ items: [micBtn(54, 54, 18, 26)] }),
            stack({
              flex: 1,
              ai: 'stretch',
              gap: 8,
              items: [
                { k: 'tl', t1: txt().gain, t2: gainT, fs: 12, mono2: true, tone2: 'onVar' },
                G({ dir: 'h', th: 22, ticks: 'major' }),
              ],
            }),
          ],
        }),
      ],
    })
  if (b.w === 1)
    return vm({
      pad: [10, 8, 10, 8],
      groups: [
        group({
          flex: 1,
          ai: 'stretch',
          stacks: [
            stack({
              flex: 1,
              gap: 7,
              items: [
                micBtn(52, 'fill', 18, 26),
                tx(txt().gain, { fs: 11, fw: 600, tone: 'onVar' }),
                G({ dir: 'v', th: 32, ticks: 'major' }),
                tx(gainT, { mono: true, fs: 12.5 }),
                lockB(32),
              ],
            }),
          ],
        }),
      ],
    })
  if (b.h === 2)
    return vm({
      pad: [10, 12, 12, 12],
      gap: 7,
      groups: [
        group({
          gap: 8,
          stacks: [
            stack({
              items: [
                btn({
                  h: 34,
                  w: 34,
                  glyph: m ? 'mic_off' : 'mic',
                  gfs: 19,
                  bg: m ? 'crit' : 's2',
                  fg: m ? 'onStatus' : 'on',
                  act: muteAct,
                }),
              ],
            }),
            stack({
              flex: 1,
              ai: 'stretch',
              items: [
                { k: 'tt', t1: mic.name, t2: m ? txt().muted : sub, fs: 13, fs2: 11, tone2: m ? 'crit' : 'onVar' },
              ],
            }),
            stack({ items: [lockB(30)] }),
          ],
        }),
        group({
          stacks: [
            stack({
              flex: 1,
              ai: 'stretch',
              gap: 5,
              items: [
                { k: 'tl', t1: txt().gain, t2: gainT, fs: 11.5, mono2: true, tone2: 'onVar' },
                G({ dir: 'h', th: 22, ticks: 'major' }),
              ],
            }),
          ],
        }),
        ...(noBal
          ? []
          : [
              group({
                stacks: [
                  stack({
                    flex: 1,
                    ai: 'stretch',
                    gap: 5,
                    items: wave
                      ? [
                          { k: 'tl', t1: txt().mic, t2: txt().pc, fs: 11.5, tone2: 'onVar' } as WvItem,
                          B({ dir: 'h', th: 22, ticks: 'major' }),
                        ]
                      : [nos(txt().micPcMix)],
                  }),
                ],
              }),
            ]),
      ],
    })
  // 2×4 (and anything taller)
  return vm({
    gap: 10,
    groups: [
      group({
        gap: 8,
        stacks: [
          stack({
            flex: 1,
            ai: 'stretch',
            items: [{ k: 'tt', t1: mic.name, t2: sub, fs: 14, fs2: 11.5, tone2: 'onVar' }],
          }),
          stack({ items: [lockB(34)] }),
        ],
      }),
      group({
        stacks: [stack({ flex: 1, ai: 'stretch', items: [micBtn(48, 'fill', 18, 24, m ? txt().muted : txt().mute)] })],
      }),
      group({
        flex: 1,
        gap: 10,
        ai: 'stretch',
        stacks: [
          stack({
            flex: 1,
            items: [
              tx(txt().gain, { fs: 11.5, fw: 600, tone: 'onVar' }),
              G({ dir: 'v', th: 40, ticks: 'all' }),
              tx(gainT, { mono: true, fs: 13 }),
            ],
          }),
          noBal
            ? null
            : wave
              ? stack({
                  flex: 1,
                  items: [
                    tx(txt().micPc, { fs: 11.5, fw: 600, tone: 'onVar' }),
                    B({ dir: 'v', th: 40, ticks: 'major' }),
                    tx(balT, { mono: true, fs: 13 }),
                  ],
                })
              : stack({
                  flex: 1,
                  items: [
                    tx(txt().micPc, { fs: 11.5, fw: 600, tone: 'onVar' }),
                    { k: 'gone', txt: txt().notSupported, flex: 1 },
                  ],
                }),
        ].filter((x) => x !== null),
      }),
      group({
        gap: 6,
        stacks: (noFx ? [] : mic.fx).map((f) =>
          stack({
            flex: 1,
            ai: 'stretch',
            items: [
              btn({
                h: 34,
                txt: f.name,
                fs: 12,
                pad: 8,
                r: f.on && wave ? 12 : 99,
                bg: f.on && wave ? 'pc' : 's2',
                fg: wave ? (f.on ? 'onPc' : 'on') : 'onVar',
                op: wave ? 1 : 0.45,
                act: wave ? { verb: 'fx', id: f.id } : undefined,
              }),
            ],
          }),
        ),
      }),
    ],
  })
}

// ── Output switch — canon §06 (tiles.js `outsw`) ─────────────────────────────────────────────────────────────
export interface OutSwitchIn {
  outputs: WaveOutput[]
  mixes: WaveMix[]
  /** The main output's id; one Wave Link doesn't list reads "Main output". */
  main: string
  /** The outputs the tile offers, in order (the tile setting); empty / absent = every output. */
  pick?: string[]
  page?: number
  /** The output just tapped, until Wave Link confirms it's main ("Switching…"). */
  pending?: string
}
type OutRow = WaveOutput & OutName

export function waveOutSwitch(b: WaveBox, conn: WaveConn, o: OutSwitchIn): WaveVM {
  const area = b.w * b.h
  if (conn === 'closed')
    return msg('tune', area <= 2 ? txt().closed : txt().waveClosed, area >= 4 ? txt().waveOpen : '')
  if (conn === 'connecting') return msg('sync', txt().connecting)
  if (!o.outputs.length)
    return msg('speaker_group', area <= 2 ? txt().noOutputs : txt().noOutputsWave, area >= 4 ? txt().addOutput : '')
  const all: OutRow[] = o.outputs.map((x) => ({ ...x, ...outName(x.name) }))
  const picked = (o.pick ?? []).flatMap((id) => all.filter((x) => x.id === id))
  const list = outShort(picked.length ? picked : all)
  const found = all.find((x) => x.id === o.main)
  const main: OutRow = found ?? {
    id: o.main,
    name: txt().mainOutput,
    level: 0,
    muted: false,
    mixId: '',
    title: txt().mainOutput,
    sub: txt().notInWaveList,
    subS: '',
    short: txt().mainOutput,
    glyph: 'speaker',
  }
  const idx = list.findIndex((x) => x.id === main.id)
  const inList = idx >= 0
  const n = list.length
  // Next = the first offered after the main one that's plugged in (wrapping); main not offered → the first offered.
  let nxt: OutRow | null = null
  for (let k = 1; k <= n && !nxt; k++) {
    const c = list[((inList ? idx : -1) + k + n) % n]
    if (c.id !== main.id && !c.gone) nxt = c
  }
  const only = n <= 1
  const nextGone = !nxt && !only
  const pos = only || !inList ? null : n <= 5 ? 'dots' : 'count'
  const posItem = (): WvItem =>
    pos === 'dots'
      ? { k: 'dots', n, at: idx, small: true }
      : tx(`${idx + 1} of ${n}`, { mono: true, fs: 11, fw: 600, tone: 'onVar' })
  const chip = (glyph: string, z: number, on: boolean): WvItem => ({
    k: 'ic',
    z,
    ic: { glyph, bg: on ? 'pc' : 's2', fg: on ? 'onPc' : 'on' },
  })

  // ── Compact: the whole tile is one button — a tap moves the main output to the next offered one.
  if (b.h === 1) {
    const tap: WvAct | undefined = only || !nxt ? undefined : { verb: 'main', id: nxt.id }
    const other = list.find((x) => x.id !== main.id)
    const hint = only
      ? txt().onlyOutput
      : !inList
        ? txt().nextOut(list[0].short)
        : nxt
          ? txt().nextOut(nxt.short)
          : n === 2
            ? txt().nameOff((other as OutRow).short) // two offered: the other one is there
            : txt().othersOff
    if (b.w === 1)
      return vm({
        pad: [7, 5, 7, 5],
        tap,
        groups: [
          group({
            flex: 1,
            jc: 'center',
            stacks: [
              stack({
                flex: 1,
                jc: 'center',
                gap: 4,
                items: [
                  chip(main.glyph, 28, inList || !found),
                  tx(main.short, { fs: 11 }),
                  only
                    ? tx(txt().only, { fs: 10, fw: 600, tone: 'onVar' })
                    : !inList
                      ? tx(txt().notInList, { fs: 10, fw: 600, tone: 'onVar' })
                      : nextGone
                        ? tx(txt().nextOff, { fs: 10, tone: 'warn' })
                        : pos === 'dots'
                          ? posItem()
                          : tx(`${idx + 1}/${n}`, { mono: true, fs: 10, fw: 600, tone: 'onVar' }),
                ],
              }),
            ],
          }),
        ],
      })
    return vm({
      pad: [0, 10, 0, 10],
      tap,
      groups: [
        group({
          flex: 1,
          gap: 8,
          stacks: [
            stack({ items: [chip(main.glyph, 34, true)] }),
            stack({
              flex: 1,
              ai: 'stretch',
              gap: 3,
              items: [
                { k: 'tt', t1: main.short, t2: hint, fs: 14, fs2: 11.5, tone2: nextGone ? 'warn' : 'onVar' },
                ...(pos && !nextGone ? [posItem()] : []),
              ],
            }),
          ],
        }),
      ],
    })
  }

  // ── List: rows in one or two columns, as tall as the tile allows; paged when they don't fit.
  const W = b.width
  const H = b.height ?? 74 * b.h + 16 * (b.h - 1)
  const pad = 10
  const g = 6
  const topH = inList ? 0 : 22 // "Now on <main>" when the main one isn't offered
  const cols = W >= 344 && n > 3 ? 2 : 1
  const cw = (W - 2 * pad - (cols - 1) * g) / cols
  const availFull = H - 2 * pad - (topH ? topH + g : 0)
  const fitRows = (av: number) => Math.max(1, Math.floor((av + g) / (40 + g)))
  let rows = fitRows(availFull)
  let per = rows * cols
  const paged = n > per
  if (paged) {
    rows = fitRows(availFull - 22 - g)
    per = rows * cols
  }
  const pages = Math.ceil(n / per)
  const pg = Math.min(Math.max(0, o.page ?? 0), pages - 1)
  const slice = list.slice(pg * per, pg * per + per)
  const usedRows = Math.min(rows, Math.ceil(slice.length / cols))
  const av = availFull - (paged ? 22 + g : 0)
  const rh = Math.round(Math.max(40, Math.min(cols === 2 ? 52 : 68, (av - (usedRows - 1) * g) / usedRows)))
  const narrow = cw < 240
  const big = rh >= 56 && cols === 1 && !narrow
  const txtW = cw - (big ? 96 : narrow ? 66 : 80)
  // Small phone cells (a 2×2 ~95 px wide) leave no room for a name: the row is just the device's icon.
  const bare = txtW < 44
  const useShort = cols === 2 || txtW < 215
  const subShort = txtW < 150
  const row = (d: OutRow): WvStack => {
    const on = d.id === main.id
    const pe = o.pending === d.id && !on
    const mx = o.mixes.find((x) => x.id === d.mixId)
    // The mix only says something when there are two or more.
    const mixLine = mx ? (subShort ? short(mx.name) : mx.name) : txt().noMix
    const sub = d.gone
      ? txt().unplugged
      : pe
        ? txt().switching
        : d.muted
          ? txt().muted
          : o.mixes.length >= 2
            ? mixLine
            : subShort
              ? d.subS
              : d.sub
    const trail = pe ? 'progress_activity' : on ? 'check_circle' : d.muted ? 'volume_off' : ''
    const icon: WvItem = {
      k: 'ic',
      z: big ? 32 : narrow ? 24 : 26,
      ic: {
        glyph: bare && (pe || d.muted) ? trail : d.glyph,
        bg: on ? 'none' : 's1',
        fg: on ? 'onPc' : bare && d.muted ? 'crit' : 'on',
      },
    }
    if (bare)
      return stack({
        dir: 'row',
        flex: 1,
        w: cw,
        h: rh,
        jc: 'center',
        r: on ? 14 : 20,
        bg: on ? 'pc' : 's2',
        ring: pe ? 'primary' : undefined,
        op: d.gone ? 0.5 : 1,
        act: d.gone || on ? undefined : { verb: 'main', id: d.id },
        items: [icon],
      })
    return stack({
      dir: 'row',
      flex: 1,
      w: cw,
      h: rh,
      gap: big ? 10 : narrow ? 6 : 8,
      pad: [0, big ? 11 : narrow ? 6 : 8],
      r: on ? 14 : 20,
      bg: on ? 'pc' : 's2',
      ring: pe ? 'primary' : undefined,
      op: d.gone ? 0.5 : 1,
      act: d.gone || on ? undefined : { verb: 'main', id: d.id },
      items: [
        icon,
        {
          k: 'tt',
          t1: useShort ? d.short : d.title,
          t2: sub,
          fs: big ? 14.5 : 12.5,
          fs2: big ? 11.5 : 10.5,
          tone2: d.gone ? 'warn' : d.muted ? 'crit' : on ? 'onPc' : 'onVar',
        },
        ...(trail
          ? [
              {
                k: 'ic' as const,
                z: narrow ? 18 : 22,
                ic: {
                  glyph: trail,
                  bg: 'none' as const,
                  fg: (d.muted && !on ? 'crit' : on ? 'onPc' : 'primary') as WvTok,
                },
              },
            ]
          : []),
      ],
    })
  }
  const groups: WvGroup[] = []
  if (topH)
    groups.push(
      group({
        h: topH,
        stacks: [
          stack({
            dir: 'row',
            flex: 1,
            items: [
              { k: 'ic', z: 18, ic: { glyph: main.glyph, bg: 'none', fg: 'onVar' } },
              tx(txt().nowOn(main.short), { fs: 11.5, tone: 'onVar', ta: 'left', flex: 1 }),
            ],
          }),
        ],
      }),
    )
  for (let r = 0; r < usedRows; r++)
    groups.push(group({ gap: g, ai: 'stretch', stacks: slice.slice(r * cols, r * cols + cols).map(row) }))
  if (paged) {
    groups.push(group({ flex: 1, stacks: [] }))
    groups.push(group({ jc: 'center', stacks: [stack({ flex: 1, items: [{ k: 'dots', n: pages, at: pg }] })] }))
  }
  return vm({ pad: [pad, pad, pad, pad], gap: g, center: !paged, groups })
}
