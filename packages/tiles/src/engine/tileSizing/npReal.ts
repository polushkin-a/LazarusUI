// Now Playing in real px (canon rounds 13–15 `npOld`): 1×1 the cover in a progress ring (the whole tile is play) ·
// one row: title · artist, the wave, transport · a narrow column: cover, wave, prev · play · next · 4×3-like: cover
// left, status / title / artist, like + album, the wave + times, shuffle · prev · play · next · repeat · wide / tall:
// the cover beside or above the old 4×2 column. The data says whose tile it is: Spotify sends like / shuffle /
// repeat, the Media plugin does not (`npSp`). Zones: `tap:play|prev|next|back10|fwd10|shuffle|repeat|like`,
// `seek:track` (a tap at a point of the track), `fader:vol`.
import { waveY } from '@lazarus-ui/core'
import type { Ctx } from './kind'
import { I, P, R, T, type TileNode, tw } from './nodes'
import { tb, tbOpt } from './textBlock'
import { txt } from '../text'

export interface NowPlayingData {
  title: string
  artist: string
  album?: string
  /** The player's name: the idle tile's status line. */
  player?: string
  /** The cover image (URL); none → the palette gradient. */
  art?: string
  /** Position and length, seconds. */
  pos: number
  len: number
  playing: boolean
  /** Spotify's (Media has none of them): sent → the tile is Spotify's (`npSp`). */
  like?: boolean
  shuffle?: boolean
  repeat?: 'off' | 'all' | 'one'
  /** Nothing playing: "Nothing playing", the player's name, no progress. */
  idle?: boolean
  /** The output volume 0–1: the big Media / Spotify 4×4 tile shows its fader. */
  vol?: number
  /** Tile settings (all on by default): the cover, the wave (else a plain line), ±10 s, seeking, the extra buttons. */
  showCover?: boolean
  wave?: boolean
  skip10?: boolean
  seekable?: boolean
  showShuffle?: boolean
  showRepeat?: boolean
  showLike?: boolean
}
export type NP = NowPlayingData & {
  showCover: boolean
  wave: boolean
  skip10: boolean
  seekable: boolean
  showShuffle: boolean
  showRepeat: boolean
  showLike: boolean
}

export function npD(d0: NowPlayingData): NP {
  const d: NP = {
    showCover: true,
    wave: true,
    skip10: true,
    seekable: true,
    showShuffle: true,
    showRepeat: true,
    showLike: true,
    ...d0,
  }
  if (d.idle)
    Object.assign(d, {
      title: txt().nothingPlaying,
      artist: d.player ?? '',
      album: '',
      art: undefined,
      playing: false,
      len: 0,
      pos: 0,
    })
  return d
}
/** Spotify's tile (it has like / shuffle / repeat), not Media's. */
export const npSp = (d: NowPlayingData) => d.like !== undefined || d.shuffle !== undefined || d.repeat !== undefined

// The canon's art placeholder is a radial disc over this gradient; the renderer draws linear gradients only.
export const NPG = 'linear-gradient(145deg, var(--tertiary), var(--pc) 55%, var(--tc))'
export const npA = (x: number, y: number, a: number, d: NP, r: number) => [
  R(x, y, a, a, NPG, r, d.art ? { img: d.art } : {}),
]
export const fT = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
const OV = 'var(--on-var)'

/** The progress: while playing (wave style) the played part a wave, then the track; else a flat line. */
export function npProgO(x: number, y: number, w: number, d: NP, th = 3.2): TileNode[] {
  // Drawn only for a track with a length.
  const f = Math.min(1, d.pos / d.len)
  const pw = Math.max(0, w * f - 2)
  if (d.wave && d.playing && pw > 6) {
    let p = `M${x.toFixed(1)} ${(y + 5).toFixed(2)}`
    for (let t = 2; t <= pw - 2; t += 2) p += ` L${(x + t).toFixed(1)} ${(y + waveY(t)).toFixed(2)}`
    return [P(p, 'var(--primary)', 3.2), R(x + pw + 4, y + 5 - th / 2, Math.max(0, w - pw - 4), th, 'var(--track)', 2)]
  }
  return [R(x, y + 5 - th / 2, w, th, 'var(--track)', 2), R(x, y + 5 - th / 2, w * f, th, 'var(--primary)', 2)]
}
/** The seek zone: a finger tall (40) around the bar. */
export const seekZ = (x: number, y0: number, w: number, y1: number) =>
  R(x, y0, w, Math.max(40, y1 - y0), 'transparent', 0, { hit: 'seek:track' })
/** A button: a z-tall plate (`w` wide, default z) with its glyph. */
export function cB(
  x: number,
  y: number,
  z: number,
  g: string,
  hit: string,
  o: { w?: number; bg?: string; r?: number; iz?: number; c?: string } = {},
): TileNode[] {
  const w = o.w ?? z
  const iz = o.iz ?? 22
  return [
    R(x, y, w, z, o.bg ?? 'var(--s2)', o.r ?? z / 2, { hit }),
    I(x + (w - iz) / 2, y + (z - iz) / 2, iz, g, o.c ?? 'var(--on)'),
  ]
}
/** Play / pause: the accent, its corners squarer while playing. */
export const playO = (x: number, y: number, z: number, d: NP, iz: number) =>
  cB(x, y, z, d.playing ? 'pause' : 'play_arrow', 'tap:play', {
    bg: 'var(--primary)',
    c: 'var(--on-primary)',
    r: d.playing ? Math.round(z * 0.32) : z / 2,
    iz,
  })
/** Shuffle / repeat / like, 40: on → a filled chip (like in the crit tones). */
export function togO(x: number, y: number, k: 'shuffle' | 'repeat' | 'like', d: NP): TileNode[] {
  const on = k === 'shuffle' ? !!d.shuffle : k === 'like' ? !!d.like : !!d.repeat && d.repeat !== 'off'
  const g = k === 'repeat' && d.repeat === 'one' ? 'repeat_one' : k === 'like' ? 'favorite' : k
  const bg = on ? (k === 'like' ? 'var(--crit-c)' : 'var(--pc)') : 'transparent'
  const c = on ? (k === 'like' ? 'var(--crit)' : 'var(--on-pc)') : OV
  return cB(x, y, 40, g, `tap:${k}`, { bg, c, r: on ? 14 : 20, iz: 21 })
}
/** The status line: an equalizer and "Playing on PC" / "Paused", or the idle player's name. */
export function npHead(x: number, y: number, w: number, d: NP): TileNode[] {
  const lab = d.idle ? (d.player ?? '') : d.playing ? txt().playingOnPc : txt().pausedLabel
  const ex = d.playing ? 17 : 0
  const eq = d.playing ? [0, 4, 2].map((k, i) => R(x + i * 5, y + 2 + k, 3, 11 - k, 'var(--ok)', 1.5)) : []
  return [...eq, T(x + ex, y, w - ex, 12 * 1.2, lab, { fs: 12, fw: 600, c: OV })]
}
/** Position left, length right, under a bar. */
export const npTimes = (x: number, y: number, w: number, d: NP) => [
  T(x, y, w / 2 - 2, 13.2, fT(d.pos), { mono: true, fs: 11, fw: 500, c: OV }),
  T(x + w / 2 + 2, y, w / 2 - 2, 13.2, fT(d.len), { mono: true, fs: 11, fw: 500, c: OV, ta: 'right' }),
]

/** 1×1: the cover in a ring of the progress, a play / pause disc on it; the whole tile plays. */
export function npRing(W: number, H: number, d: NP): TileNode[] {
  const cx = W / 2
  const cy = H / 2
  const r = Math.min(W, H) / 2 - 3.5
  const a = 2 * (r - 5)
  const f = d.len ? Math.min(1, d.pos / d.len) : 0
  const bz = Math.min(26, a * 0.55)
  const bg = d.showCover ? 'linear-gradient(145deg, var(--pc), var(--tc))' : 'var(--s2)'
  const out: TileNode[] = [
    R(cx - a / 2, cy - a / 2, a, a, bg, a / 2, d.showCover && d.art ? { img: d.art } : {}),
    P(`M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`, 'var(--track)', 3),
  ]
  if (f > 0) {
    const t = 2 * Math.PI * Math.min(f, 0.9999)
    const end = `${(cx + r * Math.sin(t)).toFixed(2)} ${(cy - r * Math.cos(t)).toFixed(2)}`
    out.push(P(`M${cx} ${cy - r} A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${end}`, 'var(--primary)', 3))
  }
  const g = d.idle ? 'music_off' : d.playing ? 'pause' : 'play_arrow'
  out.push(
    R(cx - bz / 2, cy - bz / 2, bz, bz, 'rgba(20,20,20,0.55)', bz / 2),
    I(cx - bz * 0.35, cy - bz * 0.35, bz * 0.7, g, '#fafafa'),
    R(0, 0, W, H, 'transparent', 0, { hit: 'tap:play' }),
  )
  return out
}

/**
 * One row (a 2-high tile scaled down, Adaptive size off): title · artist on one line, the wave, play (+ next from 190).
 * (The canon's cover from 230 and prev from 300 never come: a 2-high box under 100 tall is under 210 wide.)
 */
function row(W: number, H: number, d: NP): TileNode[] {
  const out: TileNode[] = []
  const x1 = 15
  const z = 44
  const nB = W >= 190 ? 2 : 1
  const bw = z + (nB - 1) * (40 + 2)
  const w1 = W - 8 - bw - 10 - x1
  const lineH = 14.5 * 1.2
  const y0 = (H - (lineH + 7 + 10)) / 2
  const tw0 = tw(d.title, 14.5)
  if (tw0 + tw(` · ${d.artist}`, 14.5) <= w1 || d.idle) {
    out.push(T(x1, y0, Math.min(w1, tw0 + 2), lineH, d.title, { fs: 14.5, fw: 700 }))
    if (!d.idle && tw0 + 2 < w1)
      out.push(T(x1 + tw0 + 2, y0, w1 - tw0 - 2, lineH, `· ${d.artist}`, { fs: 14.5, fw: 500, c: OV }))
  } else out.push(T(x1, y0, w1, lineH, `${d.title} · ${d.artist}`, { fs: 14.5, fw: 700 }))
  if (d.len) out.push(...npProgO(x1, y0 + lineH + 7, w1, d, 3))
  let x = W - 8 - bw
  out.push(...playO(x, (H - z) / 2, z, d, 24))
  x += z + 2
  if (nB >= 2) out.push(...cB(x, (H - z) / 2, z, 'skip_next', 'tap:next', { w: 40, bg: 'transparent', iz: 21 }))
  return out
}

/** A narrow column: prev · play · next always (the owner on 1×2) — the cover leaves first, then the wave, then the
 * buttons shrink (≥ 28). */
function column(W: number, H: number, d: NP): TileNode[] {
  const out: TileNode[] = []
  const p = 6
  const B3 = 3 * 40 + 2 * 4
  let pr = d.len ? 14 : 0
  let a = d.showCover ? Math.min(W - 2 * p, H - 2 * p - B3 - 6 - pr) : 0
  if (a < 36) a = 0
  if (pr && H - 2 * p - (a ? a + 6 : 0) - pr < B3) pr = 0
  const z = Math.max(28, Math.min(40, (H - 2 * p - (a ? a + 6 : 0) - pr - 8) / 3))
  const iz = z >= 36 ? 22 : 18
  let y = p
  if (a) {
    out.push(...npA((W - a) / 2, y, a, d, 12))
    y += a + 6
  }
  if (pr) {
    out.push(...npProgO(p, y, W - 2 * p, d, 3))
    y += pr
  }
  // At least 100 tall: two buttons always fit.
  const n = Math.min(3, Math.floor((H - p - y + 4) / (z + 4)))
  const ks = n === 3 ? ['prev', 'P', 'next'] : ['P', 'next']
  const ys = y + (H - p - y - (n * z + (n - 1) * 4)) / 2
  ks.forEach((k, i) => {
    const yy = ys + i * (z + 4)
    if (k === 'P') out.push(...playO((W - z) / 2, yy, z, d, iz))
    else
      out.push(
        ...cB((W - z) / 2, yy, z, k === 'next' ? 'skip_next' : 'skip_previous', `tap:${k}`, { bg: 'transparent', iz }),
      )
  })
  return out
}

/** 4×3 and larger: the cover left, the status / title / artist, like + album, the wave + times, the transport row. */
function big(W: number, H: number, d: NP): TileNode[] {
  const out: TileNode[] = []
  const p = 12
  const a = d.showCover ? Math.min(H - 122, (W - 2 * p) * 0.45) : 0
  const x1 = p + (a ? a + 14 : 0)
  const w1 = W - p - x1
  if (a) out.push(...npA(p, p, a, d, 16))
  let y = p + 4
  out.push(...npHead(x1, y, w1, d))
  y += 12 * 1.2 + 6
  // At least a line tall: the title always fits.
  const t = tbOpt(
    x1,
    y,
    w1,
    Math.max(19 * 1.2, (a || 100) - 70),
    [
      { txt: d.title, fs: 19, fw: 700, lcMax: 2, p: 0 },
      { txt: d.artist, fs: 14, fw: 500, c: OV, p: 1 },
    ],
    { g: 2 },
  )
  out.push(...t.out)
  const tB = Math.max(p + a, y + t.h + 8 + 40)
  if (!d.idle) {
    if (d.showLike) out.push(...togO(W - p - 40, tB - 40, 'like', d))
    if (d.album) out.push(T(x1, tB - 40, w1 - 46, 40, d.album, { fs: 12, fw: 500, c: OV }))
  }
  const yb = tB + 10
  if (d.len) {
    out.push(...npProgO(p, yb, W - 2 * p, d, 4))
    out.push(T(p, yb + 14, 60, 13.2, fT(d.pos), { mono: true, fs: 11, fw: 500, c: OV }))
    out.push(T(W - p - 60, yb + 14, 60, 13.2, fT(d.len), { mono: true, fs: 11, fw: 500, c: OV, ta: 'right' }))
    if (d.seekable) out.push(seekZ(p, yb - 4, W - 2 * p, yb + 36))
  }
  const cy = H - p - 52
  const s10 = d.skip10 && d.seekable && !d.idle && W >= 420
  const ex = d.idle ? [] : ['shuffle']
  const ex2 = d.idle ? [] : ['repeat']
  let ks = [...ex, ...(s10 ? ['b10'] : []), 'prev', 'P', 'next', ...(s10 ? ['f10'] : []), ...ex2]
  const wOf = (k: string) => (k === 'P' ? 52 : k === 'prev' || k === 'next' ? 44 : 40)
  const sum = () => ks.reduce((s, k) => s + wOf(k), 0)
  if (W - 2 * p - sum() < (ks.length - 1) * 6) ks = ['prev', 'P', 'next']
  const gp = ks.length === 3 ? Math.min(28, (W - 2 * p - 140) / 2) : (W - 2 * p - sum()) / (ks.length - 1)
  let x = ks.length === 3 ? (W - 140 - 2 * gp) / 2 : p
  for (const k of ks) {
    const z = wOf(k)
    const yy = cy + (52 - z) / 2
    if (k === 'P') out.push(...playO(x, yy, 52, d, 28))
    else if (k === 'prev' || k === 'next')
      out.push(...cB(x, yy, 44, k === 'prev' ? 'skip_previous' : 'skip_next', `tap:${k}`, { iz: 24 }))
    else if (k === 'b10' || k === 'f10')
      out.push(
        ...cB(x, yy, 40, k === 'b10' ? 'replay_10' : 'forward_10', k === 'b10' ? 'tap:back10' : 'tap:fwd10', {
          bg: 'transparent',
          iz: 21,
        }),
      )
    // A control turned off keeps its place.
    else if (k === 'shuffle' ? d.showShuffle : d.showRepeat) out.push(...togO(x, yy, k as 'shuffle', d))
    x += z + gp
  }
  return out
}

/** 4×2-like: the cover left the full height beside the old 4×2 column; tall / square boxes stack it above. `like`
 * (Spotify 3×3): the heart beside the title. */
function wide(W: number, H: number, d: NP, c: Ctx): TileNode[] {
  const out: TileNode[] = []
  // (The canon's "or 280 wide under 230 tall" is the big tile's box.)
  const side = W >= 1.35 * H
  const p = 10
  const cw = 40 + 44 + 40 + 16
  let a = d.showCover ? (side ? Math.min(H - 2 * p, W - 2 * p - 14 - cw) : Math.min(W - 2 * p, H - 2 * p - 128)) : 0
  if (a < 48) a = 0
  const x1 = side ? p + (a ? a + 14 : 0) : p
  const w1 = W - p - x1 - (side ? 4 : 0)
  if (a) out.push(...npA(side ? p : (W - a) / 2, p, a, d, 16))
  const cy = H - p - 44
  const ty = cy - 3 - 13.2
  const py = ty - 1 - 10
  let y = side ? p + 2 : p + (a ? a + 8 : 2)
  if (py - y >= 12 * 1.2 + 17 * 1.2 + 4) {
    out.push(...npHead(x1, y, w1, d))
    y += 12 * 1.2 + 2
  }
  const lk = c.rt === 'like' && !d.idle && d.showLike && !side
  if (lk) out.push(...togO(x1 + w1 - 40, y, 'like', d))
  const t = tb(
    x1,
    y,
    w1 - (lk ? 46 : 0),
    Math.max(0, py - y - 4),
    [
      { txt: d.title, fs: 17, fw: 700, lcMax: side ? 1 : 2, p: 0 },
      { txt: d.artist, fs: 13.5, fw: 500, c: OV, p: 1 },
    ],
    { g: 0 },
  )
  if (t) out.push(...t.out)
  if (d.len) {
    out.push(...npProgO(x1, py, w1, d, 3.2), ...npTimes(x1, ty, w1, d))
    if (d.seekable) out.push(seekZ(x1, Math.min(py - 15, cy - 40), w1, cy))
  }
  if (w1 >= 128) {
    const z = w1 >= cw ? 44 : 40
    out.push(
      ...cB(x1, cy + 2, 40, 'skip_previous', 'tap:prev'),
      ...playO(x1 + (w1 - z) / 2, cy + (w1 >= cw ? 0 : 2), z, d, 24),
      ...cB(x1 + w1 - 40, cy + 2, 40, 'skip_next', 'tap:next'),
    )
    return out
  }
  // Too narrow for three 40s: smaller buttons, each with a third of the tile as its touch zone.
  const z = Math.min(40, (w1 - 8) / 3)
  const zw = W / 3
  const ks: [string | null, string][] = [
    ['skip_previous', 'tap:prev'],
    [null, 'tap:play'],
    ['skip_next', 'tap:next'],
  ]
  ks.forEach(([g, id], i) => {
    const bx = x1 + (i * (w1 - z)) / 2
    const by = cy + 2 + (40 - z) / 2
    if (g) out.push(R(bx, by, z, z, 'var(--s2)', z / 2), I(bx + (z - 20) / 2, by + (z - 20) / 2, 20, g, 'var(--on)'))
    else
      out.push(
        R(bx, by, z, z, 'var(--primary)', d.playing ? Math.round(z * 0.32) : z / 2),
        I(bx + (z - 22) / 2, by + (z - 22) / 2, 22, d.playing ? 'pause' : 'play_arrow', 'var(--on-primary)'),
      )
    out.push(R(i * zw, cy - 2, zw, 44 + 2 + Math.min(p, 6), 'transparent', 0, { hit: id }))
  })
  return out
}

export function npB(W: number, H: number, d0: NowPlayingData, c: Ctx): TileNode[] {
  const d = npD(d0)
  if (W < 100 && H < 100) return npRing(W, H, d)
  if (H < 100) return row(W, H, d)
  if (W < 100) return column(W, H, d)
  if ((W >= 280 && H >= 230) || (W >= 200 && H >= 200 && W < 1.35 * H)) return big(W, H, d)
  return wide(W, H, d, c)
}
