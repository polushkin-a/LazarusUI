// Now playing and lyrics (canon «Tile sizing» §04, `tile-sizing.js`). Now playing draws in real px (rounds 13–15:
// `npReal.ts`, the kept old tile and the big one in `npOld.ts`); its layouts below only size the tile.
import type { Shape } from '../tileFit'
import { type Kind, L } from './kind'
import { EF, nLines, T, type TileNode } from './nodes'
import { npOld, npReject, npRoute } from './npOld'
import { type NowPlayingData, npB } from './npReal'

export type { NowPlayingData }
const NP_BOXES: [string, Shape, number, number][] = [
  ['ring', 'square', 52, 52],
  ['sq', 'square', 114, 114],
  ['sq-l', 'square', 176, 176],
  ['sq-xl', 'square', 238, 238],
  ['col', 'tall', 52, 114],
  ['tall', 'tall', 114, 176],
  ['tall-l', 'tall', 176, 300],
  ['tall-xl', 'tall', 238, 424],
  ['col', 'column', 52, 176],
  ['col-w', 'column', 114, 362],
  ['row', 'wide', 114, 52],
  ['wide', 'wide', 176, 114],
  ['wide-l', 'wide', 238, 114],
  ['strip', 'strip', 176, 52],
  ['strip-l', 'strip', 238, 52],
]
export const NOW_PLAYING: Kind<NowPlayingData> = {
  name: 'Now playing',
  d: {
    title: 'Midnight City',
    artist: 'M83',
    album: "Hurry Up, We're Dreaming",
    player: 'Spotify',
    pos: 83,
    len: 243,
    playing: true,
    shuffle: false,
    repeat: 'all',
    like: true,
  },
  layouts: NP_BOXES.map(([id, sh, w, h]) => L(id, sh, w, h)),
  real: npB,
  route: npRoute,
  old: npOld,
  reject: npReject,
}

export interface LyricsData {
  lines: string[]
  /** The line being sung. */
  at: number
  /** Tile settings: text size (0.85 small · 1 · 1.2 large), centred lines, how many lines each side of the sung one
   * stay bright (default 1; the rest dim). */
  size?: number
  ta?: 'left' | 'center'
  near?: number
}
/**
 * `n` lines around the sung one, boxed at 1.2 line height, 6 apart; lines are counted at 90 % of the width (the
 * estimate runs narrow on real glyphs). The sung line (weight 800, counted at 80 %) is 18 → 14 until it fits 3 lines,
 * below 14 only when even that is taller than the tile. When the stack is taller than the tile, the farthest leave.
 */
function lyr(W: number, H: number, d: LyricsData, n: number): TileNode[] {
  const sung = d.lines[d.at]
  if (sung === undefined) return []
  const p = 12
  const w = W - 2 * p
  const mid = Math.floor(n / 2)
  const G = 6
  const wc = w * 0.8
  const k0 = d.size ?? 1
  const base = Math.round(14 * k0)
  let cfs = base
  let cl = nLines(sung, wc, EF(base))
  for (let fs = Math.round(18 * k0); fs >= base; fs--) {
    const k = nLines(sung, wc, EF(fs))
    if (k <= 3) {
      cfs = fs
      cl = k
      break
    }
  }
  while (cfs > 11 && cl * EF(cfs) * 1.2 > H - 2 * p) {
    cfs--
    cl = nLines(sung, wc, EF(cfs))
  }
  const rows: { txt: string; fs: number; lc: number; h: number; cur: boolean; dist: number }[] = []
  for (let k = 0; k < n; k++) {
    const j = d.at + k - mid
    const txt = d.lines[j]
    if (txt === undefined) continue
    const cur = k === mid
    const fs = cur ? cfs : base
    const lc = cur ? cl : nLines(txt, w * 0.9, EF(base))
    if (!cur && lc > 3) continue
    rows.push({ txt, fs, lc, h: lc * EF(fs) * 1.2, cur, dist: Math.abs(k - mid) })
  }
  const tot = () => rows.reduce((s, r) => s + r.h, 0) + (rows.length - 1) * G
  // With more than one row there is always a non-sung one to drop (only one is sung).
  while (rows.length > 1 && tot() > H - 2 * p + 0.5) {
    let i = 0
    let dm = 0
    rows.forEach((r, k) => {
      if (!r.cur && r.dist >= dm) {
        dm = r.dist
        i = k
      }
    })
    rows.splice(i, 1)
  }
  let y = p + Math.max(0, (H - 2 * p - tot()) / 2)
  return rows.map((r) => {
    const node = T(p, y, w, r.h, r.txt, {
      fs: r.fs,
      fw: r.cur ? 800 : 600,
      c: r.cur ? 'var(--on)' : 'var(--on-var)',
      lc: r.lc,
      lh: 1.2,
      ta: d.ta ?? 'left',
      op: r.dist > (d.near ?? 1) ? 0.55 : 1,
    })
    y += r.h + G
    return node
  })
}

/** Sizes the lyrics tile (round 11). The app draws the old `LyricsWidget` at every size — the owner's pick in round 14. */
export const LYRICS: Kind<LyricsData> = {
  name: 'Spotify Lyrics',
  d: {
    lines: [
      'City lights in the rear view',
      'Engine humming low and slow',
      'Every signal turning green now',
      'Nowhere else we need to go',
      'Hold the wheel and hold the moment',
      'Midnight drive, the road is ours',
    ],
    at: 2,
  },
  layouts: [
    L('square', 'square', 114, 114, (W, H, d) => lyr(W, H, d, 3)),
    L('square-l', 'square', 163, 163, (W, H, d) => lyr(W, H, d, 3)),
    L('wide', 'wide', 238, 114, (W, H, d) => lyr(W, H, d, 3)),
    L('tall', 'tall', 163, 341, (W, H, d) => lyr(W, H, d, 6)),
  ],
}
