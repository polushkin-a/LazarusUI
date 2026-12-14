// Now Playing: the previous tile in real px (canon round 15 `K.np.old`) for the footprints the owner kept — the 1-high
// strip, Media's 4×2, Spotify's 2-wide stack — and the round-15 big tile (`npBig`: Media 3×4 and up, Spotify 4×4).
// `npRoute` / `npReject`: which look a footprint takes and which ones the owner rejected (rounds 15 / 15b).
import { fader } from './fader'
import type { Ctx } from './kind'
import { I, nLines, R, T, type TileNode, tw } from './nodes'
import {
  cB,
  NPG,
  type NowPlayingData,
  type NP,
  npA,
  npD,
  npHead,
  npProgO,
  npSp,
  npTimes,
  playO,
  seekZ,
  togO,
} from './npReal'

const OV = 'var(--on-var)'

export function npRoute(fw: number, fh: number, d: NowPlayingData): string | null {
  const sp = npSp(d)
  if (fw === 1 && fh === 1) return null
  if (fh === 1) return 'old'
  if (fw >= 4 && fh >= 2) return sp && !(fw === 4 && fh === 4) ? null : 'old'
  if (fw === 2 && fh >= 3) return sp ? 'old' : null
  if (fw === 3 && fh >= 3) return sp ? 'like' : fh >= 4 ? 'old' : null
  return null
}
// Media's too-tall footprints; Spotify's largest is 4×4 (owner, 2026-12-04).
const NP_REJ = new Set(['1x6', '1x8', '2x5', '2x6', '2x7', '2x8', '3x5', '3x6', '3x7', '3x8', '4x6', '4x7', '4x8'])
export const npReject = (fw: number, fh: number, d: NowPlayingData) => (npSp(d) ? fh > 4 : NP_REJ.has(`${fw}x${fh}`))

/** Title and artist on one line (the artist dimmer), or one run that scrolls, as the old marquee. */
function npLine(x: number, y: number, w: number, d: NP, fs = 14.5): TileNode[] {
  const lh = fs * 1.2
  const a = tw(d.title, fs)
  const b = d.idle ? 0 : tw(` · ${d.artist}`, fs)
  if (a + b <= w * 0.96)
    return [
      T(x, y, a + 2, lh, d.title, { fs, fw: 700, ls: -0.015 }),
      ...(d.idle ? [] : [T(x + a + 2, y, w - a - 2, lh, `· ${d.artist}`, { fs, fw: 500, c: OV })]),
    ]
  return [T(x, y, w, lh, d.idle ? d.title : `${d.title} · ${d.artist}`, { fs, fw: 700, ls: -0.015 })]
}

type Key = 'shuffle' | 'repeat' | 'b10' | 'f10' | 'prev' | 'next' | 'P'
const BI = {
  b10: ['replay_10', 'tap:back10'],
  f10: ['forward_10', 'tap:fwd10'],
  prev: ['skip_previous', 'tap:prev'],
  next: ['skip_next', 'tap:next'],
} as const

/**
 * One composition, no holes: the cover as big as the tile lets it (on top, or beside the meta when that gives it more),
 * the meta (status · title · artist · album), the volume, the wave + times, the transport (Media: ±10 when five fit;
 * Spotify: shuffle · prev · play · next · repeat, the heart beside the title). Too tight: the volume leaves, then the
 * album, then the status. Height left over goes between the groups (≤ 12 each), the rest centres the whole.
 */
function npBig(W: number, H: number, d: NP, sp: boolean): TileNode[] {
  const p = 14
  const iw = W - 2 * p
  const G = 12
  const hT = 56
  const hW = d.len ? 27.2 : 0
  const out: TileNode[] = []
  const lk = sp && d.showLike && !d.idle
  const lw = lk ? 46 : 0
  const five = !sp && d.skip10 && d.seekable && !d.idle && iw >= 4 * 44 + 56 + 4 * 8
  const ks: Key[] = sp
    ? [
        ...(d.showShuffle && !d.idle ? (['shuffle'] as const) : []),
        'prev',
        'P',
        'next',
        ...(d.showRepeat && !d.idle ? (['repeat'] as const) : []),
      ]
    : five
      ? ['b10', 'prev', 'P', 'next', 'f10']
      : ['prev', 'P', 'next']
  const pick = (lv: number) => {
    const vol = lv < 1 && !d.idle && d.vol !== undefined
    const alb = lv < 2 && !!d.album && !d.idle
    const hd = lv < 3
    const hV = vol ? 32 : 0
    const meta = (w: number) => {
      const lc = Math.min(2, nLines(d.title, w - lw, 20))
      return { lc, w, h: (hd ? 14.4 + 6 : 0) + lc * 24 + (d.idle ? 0 : 2 + 14.5 * 1.2) + (alb ? 2 + 13 * 1.2 : 0) }
    }
    const bot = hT + (hW ? G + hW : 0) + (hV ? G + hV : 0)
    const hA = H - 2 * p - bot - G
    const mS = meta(iw)
    const aS = d.showCover ? Math.max(0, Math.min(iw, hA - mS.h - G)) : 0
    const aL = d.showCover ? Math.min(hA, iw * 0.5) : 0
    const mL = meta(iw - aL - 14)
    const side = aL > aS + 8 && mL.h <= hA && mL.w >= 110
    const a = side ? aL : aS
    const m = side ? mL : mS
    const top = side ? Math.max(a, m.h) : (a ? a + G : 0) + m.h
    return { vol, alb, hd, hV, hA, side, a, m, top, ok: top <= hA && (!d.showCover || a >= 88) }
  }
  let L = pick(0)
  for (let lv = 1; lv <= 3 && !L.ok; lv++) L = pick(lv)
  const { vol, alb, hd, hV, hA, side, a, m, top } = L
  const gaps = 1 + (hW ? 1 : 0) + (hV ? 1 : 0)
  const free = Math.max(0, hA - top)
  const gx = Math.min(12, free / (gaps + 1))
  let y = p + Math.max(0, free - gx * gaps) / 2
  const metaAt = (x: number, y0: number) => {
    let yy = y0
    if (hd) {
      out.push(...npHead(x, yy, m.w, d))
      yy += 14.4 + 6
    }
    const tw0 = m.w - lw
    const hTA = m.lc * 24 + (d.idle ? 0 : 2 + 14.5 * 1.2)
    if (lk) out.push(...togO(x + m.w - 40, yy + (hTA - 40) / 2, 'like', d))
    out.push(T(x, yy, tw0, m.lc * 24, d.title, { fs: 20, fw: 700, lc: m.lc, ls: -0.025 }))
    yy += m.lc * 24
    if (!d.idle) {
      out.push(T(x, yy + 2, tw0, 14.5 * 1.2, d.artist, { fs: 14.5, c: OV }))
      yy += 2 + 14.5 * 1.2
    }
    if (alb) out.push(T(x, yy + 2, m.w, 13 * 1.2, d.album as string, { fs: 13, c: OV, op: 0.8 }))
  }
  if (side) {
    out.push(...npA(p, y + (top - a) / 2, a, d, 16))
    metaAt(p + a + 14, y + (top - m.h) / 2)
  } else {
    if (a) out.push(...npA((W - a) / 2, y, a, d, 16))
    metaAt(p, y + (a ? a + G : 0))
  }
  y += top + G + gx
  if (vol) {
    out.push(
      I(p, y + 6, 20, 'volume_up', OV),
      ...fader(p + 30, y + 4, iw - 30, 24, d.vol as number, { dir: 'h', hit: 'vol' }),
    )
    y += hV + G + gx
  }
  if (hW) {
    out.push(...npProgO(p, y, iw, d, 4), ...npTimes(p, y + 14, iw, d))
    if (d.seekable) out.push(seekZ(p, y - 4, iw, y + hW))
    y += hW + G + gx
  }
  const tg = (k: Key) => k === 'shuffle' || k === 'repeat'
  const wOf = (k: Key) => (k === 'P' ? hT : tg(k) ? 40 : 44)
  const tot = ks.reduce((t, k) => t + wOf(k), 0)
  const gp = ks.length > 3 ? (iw - tot) / (ks.length - 1) : Math.min(24, (iw - tot) / 2)
  let x = (W - tot - gp * (ks.length - 1)) / 2
  for (const k of ks) {
    if (k === 'P') out.push(...playO(x, y, hT, d, 30))
    else if (k === 'shuffle' || k === 'repeat') out.push(...togO(x, y + (hT - 40) / 2, k, d))
    else out.push(...cB(x, y + (hT - 44) / 2, 44, BI[k][0], BI[k][1], { iz: 24 }))
    x += wOf(k) + gp
  }
  return out
}

/** The old compact strip: art 44, title · artist (two lines when narrow), the wave under it, prev · play · next —
 * the art, then the buttons leave as it narrows; without room for the art its cover washes the tile instead. */
function strip(W: number, H: number, d: NP, c: Ctx): TileNode[] {
  const out: TileNode[] = []
  const pl = 14
  const pr = 8
  let art = d.showCover ? 44 : 0
  let nP = true
  let nN = true
  let zP = 44
  const bw = () => (nP ? 42 : 0) + zP + (nN ? 42 : 0)
  const w1 = () => W - pl - pr - (art ? art + 10 : 0) - bw() - 10
  if (w1() < 70) art = 0
  if (w1() < 60) zP = 40
  if (w1() < 56) nP = false
  if (w1() < 56) nN = false
  const x1 = pl + (art ? art + 10 : 0)
  const ww = w1()
  const two = ww < 150 && !d.idle
  const lh = 14 * 1.2
  const ah = two ? 12.5 * 1.2 : 0
  if (!art && d.showCover)
    out.push(
      R(0, 0, W, H, NPG, c.R, { op: 0.35, ...(d.art ? { img: d.art } : {}) }),
      R(0, 0, W, H, 'linear-gradient(90deg, var(--s1) 0%, transparent)', c.R),
    )
  const y0 = Math.max(6, (H - (lh + ah + 9 + 6)) / 2 - 1)
  if (art) out.push(...npA(pl, (H - 44) / 2, 44, d, 12))
  if (two)
    out.push(
      T(x1, y0, ww, lh, d.title, { fs: 14, fw: 700, ls: -0.015 }),
      T(x1, y0 + lh, ww, ah, d.artist, { fs: 12.5, fw: 500, c: OV }),
    )
  else out.push(...npLine(x1, y0, ww, d))
  // The wave sits below the text, never across it.
  if (d.len) out.push(...npProgO(x1, Math.min(H - 12, y0 + lh + ah + 6), ww, d, 3))
  let x = W - pr - bw()
  if (nP) {
    out.push(...cB(x, (H - 40) / 2, 40, 'skip_previous', 'tap:prev', { bg: 'transparent', iz: 21 }))
    x += 42
  }
  out.push(...playO(x, (H - zP) / 2, zP, d, 24))
  x += zP + 2
  if (nN) out.push(...cB(x, (H - 40) / 2, 40, 'skip_next', 'tap:next', { bg: 'transparent', iz: 21 }))
  return out
}

/** The old 4×2: art the full height, the status / title / artist column, the wave + times, prev · play · next. */
function two(W: number, H: number, d: NP): TileNode[] {
  const out: TileNode[] = []
  const p = 10
  const art = d.showCover ? Math.min(H - 20, Math.round(W * 0.45)) : 0
  const x1 = p + (art ? art + 14 : 0)
  const w1 = W - x1 - 14
  const cy = H - p - 44
  const ty = cy - 3 - 13.2
  let tm = true
  let wy = ty - 1 - 10
  if (art) out.push(...npA(p, p, art, d, 16))
  let y = p + 2
  let hd = true
  let ar = true
  const need = () => (hd ? 14.4 + 2 : 0) + 17 * 1.2 + (ar ? 13.5 * 1.2 : 0)
  if (y + need() > wy - 2) hd = false
  if (y + need() > wy - 2) ar = false
  if (y + need() > wy - 2) {
    tm = false
    wy = cy - 4 - 10
  }
  if (hd) {
    out.push(...npHead(x1, y, w1, d))
    y += 14.4 + 2
  }
  out.push(T(x1, y, w1, 17 * 1.2, d.title, { fs: 17, fw: 700, ls: -0.025 }))
  y += 17 * 1.2
  if (ar && !d.idle) out.push(T(x1, y, w1, 13.5 * 1.2, d.artist, { fs: 13.5, c: OV }))
  if (d.len) {
    out.push(...npProgO(x1, wy, w1, d, 3.2), ...(tm ? npTimes(x1, ty, w1, d) : []))
    if (d.seekable) out.push(seekZ(x1, wy - 15, w1, cy))
  }
  if (w1 >= 40 + 44 + 40 + 8)
    out.push(...cB(x1, cy + 2, 40, 'skip_previous', 'tap:prev'), ...playO(x1 + (w1 - 44) / 2, cy, 44, d, 24))
  else out.push(...playO(x1, cy, 44, d, 24))
  out.push(...cB(x1 + w1 - 40, cy + 2, 40, 'skip_next', 'tap:next'))
  return out
}

/** Spotify 2×3 / 2×4: the old 4×3 stacked — art, text, album, shuffle · like · repeat, the wave, the transport. */
function stack(W: number, H: number, d: NP): TileNode[] {
  const out: TileNode[] = []
  const p = 12
  const iw = W - 2 * p
  const zP = Math.max(40, Math.min(52, iw - 88))
  let hd = true
  let alb = !!d.album && !d.idle
  let tg = !d.idle
  let lc = Math.min(2, nLines(d.title, iw, 19))
  const bottom = () => 52 + 10 + 27.2 + 8 + (tg ? 48 : 0)
  const text = () => (hd ? 14.4 + 4 : 0) + lc * 19 * 1.2 + 2 + (d.idle ? 0 : 14 * 1.2) + (alb ? 4 + 12 * 1.2 : 0)
  const artOf = () => (d.showCover ? Math.min(iw, H - 2 * p - bottom() - text() - 10) : 0)
  if (artOf() < 64) alb = false
  if (artOf() < 64) hd = false
  if (artOf() < 64) lc = 1
  if (artOf() < 56) tg = false
  let art = artOf()
  if (art < 48) art = 0
  let y = p
  if (art) {
    out.push(...npA((W - art) / 2, y, art, d, 16))
    y += art + 10
  } else y += Math.max(0, (H - 2 * p - bottom() - text()) / 2)
  if (hd) {
    out.push(...npHead(p, y, iw, d))
    y += 14.4 + 4
  }
  out.push(T(p, y, iw, lc * 19 * 1.2, d.title, { fs: 19, fw: 700, lc, ls: -0.025 }))
  y += lc * 19 * 1.2 + 2
  if (!d.idle) {
    out.push(T(p, y, iw, 14 * 1.2, d.artist, { fs: 14, c: OV }))
    y += 14 * 1.2
  }
  if (alb) out.push(T(p, y + 4, iw, 12 * 1.2, d.album as string, { fs: 12, c: OV }))
  const cy = H - p - 52
  const wy = cy - 10 - 27.2
  if (tg) {
    const show = { like: d.showLike, shuffle: d.showShuffle, repeat: d.showRepeat }
    const ORD = ['shuffle', 'like', 'repeat'] as const
    const ks = (['like', 'shuffle', 'repeat'] as const)
      .filter((k) => show[k])
      .slice(0, Math.max(1, Math.floor((iw + 4) / 44)))
      .sort((a, b) => ORD.indexOf(a) - ORD.indexOf(b))
    const gg = ks.length > 1 ? (iw - ks.length * 40) / (ks.length - 1) : 0
    ks.forEach((k, i) => {
      out.push(...togO(ks.length === 1 ? (W - 40) / 2 : p + i * (40 + gg), wy - 8 - 40, k, d))
    })
  }
  if (d.len) {
    out.push(...npProgO(p, wy, iw, d, 4), ...npTimes(p, wy + 14, iw, d))
    if (d.seekable) out.push(seekZ(p, wy - 4, iw, wy + 36))
  }
  if (iw >= 128)
    out.push(
      ...cB(p, cy + 6, 40, 'skip_previous', 'tap:prev', { iz: 22 }),
      ...playO((W - zP) / 2, cy + (52 - zP) / 2, zP, d, 26),
      ...cB(W - p - 40, cy + 6, 40, 'skip_next', 'tap:next', { iz: 22 }),
    )
  else {
    const pz = iw >= 100 ? 52 : 44
    out.push(
      ...playO(p, cy + (52 - pz) / 2, pz, d, pz >= 52 ? 28 : 24),
      ...cB(W - p - 44, cy + 4, 44, 'skip_next', 'tap:next', { iz: 24 }),
    )
  }
  return out
}

// (The canon's old 4×3 branch is never routed here: 3×3 and Spotify's 4×2 / 4×3 / 3×4 draw `npB`.)
export function npOld(W: number, H: number, d0: NowPlayingData, c: Ctx): TileNode[] {
  const d = npD(d0)
  const sp = npSp(d0)
  if (c.fw >= 3 && c.fh >= 3 && c.fw * c.fh > 9 && (!sp || (c.fw === 4 && c.fh === 4))) return npBig(W, H, d, sp)
  if (H < 100 || c.fh === 1) return strip(W, H, d, c)
  if (c.fh === 2 && c.fw >= 3) return two(W, H, d)
  return stack(W, H, d)
}
