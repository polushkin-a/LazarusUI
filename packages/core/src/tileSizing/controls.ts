// Slider and mixer kinds (canon «Tile sizing» §01, `tile-sizing.js` round 11): one canon-fader family for every volume
// tile. Touch zones: the fader `fader:v` (mixer `fader:<i>`), mute `tap:mute` (`tap:mute.<i>`), pages `tap:page`.
import { type Channel, type FmOpts, fm, iconOut, METER_ONE, metSpace } from './fader'
import { type Ctx, type Kind, L } from './kind'
import { EF, fitName, fits, I, kk, minT, nLines, R, shortName, T, type TileNode, TZ, tw } from './nodes'
import { btn, PH, paged, pager, pagerV } from './parts'

export interface SliderData extends Channel {}

const nmOf = (d: Channel) => d.title ?? d.name
const glyph = (d: Channel) => (d.muted ? 'volume_off' : d.g)
const valC = (d: Channel) => (d.muted ? 'var(--on-var)' : 'var(--on)')
const zones = { hit: 'v', mute: 'mute' }
/**
 * A labelled fader. With «Icons outside» (tile setting) and room for a fader ≥ 120 real upright / 140 flat after it, the
 * icon is a round mute button before it — above an upright fader, left of a flat one.
 */
function lane(x: number, y: number, w: number, h: number, d: Channel, c: Ctx, o: FmOpts & { mute: string }) {
  const V = o.dir !== 'h'
  const z = Math.min(V ? w : h, TZ())
  if (!c.iconsOut || (V ? h : w) - z - 8 < (V ? 120 : 140) * kk()) return fm(x, y, w, h, d.v, d, o).nodes
  const f = V
    ? fm(x, y + z + 8, w, h - z - 8, d.v, d, { ...o, icon: false })
    : fm(x + z + 8, y, w - z - 8, h, d.v, d, { ...o, icon: false })
  return [...iconOut(V ? x + w / 2 : x + z / 2, V ? y + z / 2 : y + h / 2, z, d, o.mute), ...f.nodes]
}
/** The fader alone, flat, under a header that holds the mute button and the value. */
const bare = (c: Ctx) => ({ dir: 'h', met: c.met, icon: false, val: false, hit: 'v' }) as const

// Names never get initials; they drop to the short form or disappear.
export const SLIDER: Kind<SliderData> = {
  name: 'Slider',
  d: { name: 'Spotify', g: 'music_note', v: 0.64, val: '64' },
  layouts: [
    L('col', 'tall', 52, 114, (W, H, d, c) => lane(5, 5, W - 10, H - 10, d, c, { met: c.met, ...zones })),
    // Fader length first (≥ 120 real); one name line joins only while the fader keeps ≥ 80 % of the height.
    L('tall', 'tall', 114, 176, (W, H, d, c) => {
      const p = 8
      const minL = Math.max(120 * kk(), 0.8 * (H - 2 * p))
      const out: TileNode[] = []
      const nm = fitName(nmOf(d), W - 2 * p, 1, 14, false)
      const nh = EF(14) * 1.2
      let y = p
      if (nm && H - 2 * p - nh - 6 >= minL) {
        out.push(T(p, y, W - 2 * p, nh, nm, { fw: 700, ta: 'center' }))
        y += nh + 6
      }
      const tt = Math.min(W - 2 * p, 64)
      return [...out, ...lane((W - tt) / 2, y, tt, H - p - y, d, c, { met: c.met, ...zones })]
    }),
    L('col', 'column', 52, 176, (W, H, d, c) => lane(5, 5, W - 10, H - 10, d, c, { met: c.met, ...zones })),
    L('square', 'square', 114, 114, (W, H, d, c) => {
      const p = 7
      const z = TZ()
      const x1 = p + z + 8
      const w1 = W - p - x1
      const nm = fitName(nmOf(d), w1, 1, 14, false)
      const vh = nm ? z - 18 : z
      const out = [
        ...btn(p, p, z, glyph(d), { hit: 'mute' }),
        T(x1, p, w1, vh, d.val, { mono: true, fs: nm ? 18 : 22, fw: 700, ta: 'right', c: valC(d) }),
      ]
      if (nm) out.push(T(x1, p + vh, w1, 18, nm, { fw: 700, c: 'var(--on-var)', ta: 'right' }))
      const y0 = p + z + 8
      return [...out, ...fm(p, y0, W - 2 * p, H - p - y0, d.v, d, bare(c)).nodes]
    }),
    L('square-l', 'square', 176, 176, (W, H, d, c) => {
      const p = 10
      const z = TZ()
      const out = [
        ...btn(p, p, z, glyph(d), { hit: 'mute' }),
        T(p + z + 8, p, W - 2 * p - z - 8, z, d.val, { mono: true, fs: 30, fw: 700, ta: 'right', c: valC(d) }),
      ]
      const y1 = p + z + 8
      const th = Math.min(64, Math.max(minT(), H - p - y1 - 44))
      const fy = H - p - th
      const nm = fitName(nmOf(d), W - 2 * p, 2, 16, false, fy - 8 - y1)
      if (nm) {
        const nl = nLines(nm, W - 2 * p, EF(16))
        out.push(T(p, y1, W - 2 * p, nl * EF(16) * 1.15, nm, { fs: 16, fw: 700, lc: nl }))
      }
      return [...out, ...fm(p, fy, W - 2 * p, th, d.v, d, bare(c)).nodes]
    }),
    L('wide', 'wide', 114, 52, (W, H, d, c) => lane(5, 6, W - 10, H - 12, d, c, { dir: 'h', met: c.met, ...zones })),
    L('wide-name', 'wide', 163, 74, (W, H, d, c) => {
      const p = 6
      const vw = tw(d.val, 16, true) + 6
      const nw = W - 2 * p - 8 - vw - 6
      const nm = fitName(nmOf(d), nw, 1, 14, false)
      const out: TileNode[] = []
      if (nm) out.push(T(p + 4, 2, nw, 26, nm, { fw: 700 }))
      out.push(T(W - p - 4 - vw, 2, vw, 26, d.val, { mono: true, fs: 16, fw: 700, ta: 'right', c: valC(d) }))
      return [...out, ...fm(p, 32, W - 2 * p, H - 38, d.v, d, { dir: 'h', met: c.met, val: false, ...zones }).nodes]
    }),
    L('wide-rich', 'wide', 176, 114, (W, H, d, c) => {
      const p = 8
      const z = TZ()
      const vw = tw(d.val, 22, true) + 6
      const out = [
        ...btn(p, p, z, glyph(d), { hit: 'mute' }),
        T(W - p - vw, p, vw, z, d.val, { mono: true, fs: 22, fw: 700, ta: 'right', c: valC(d) }),
      ]
      const x1 = p + z + 8
      const w1 = W - p - vw - 8 - x1
      const nm = fitName(nmOf(d), w1, 2, 14, false, z)
      if (nm) out.push(T(x1, p, w1, z, nm, { fw: 700, lc: nLines(nm, w1, EF(14)) }))
      const y0 = p + z + 8
      return [...out, ...fm(p, y0, W - 2 * p, H - p - y0, d.v, d, bare(c)).nodes]
    }),
    // Strips build at s ≤ 1: the free length goes to the fader, never to bigger text. Icon and value inside it.
    L('strip', 'strip', 176, 52, (W, H, d, c) => lane(5, 6, W - 10, H - 12, d, c, { dir: 'h', met: c.met, ...zones }), {
      cap: 1,
    }),
    L(
      'strip-name',
      'strip',
      238,
      52,
      (W, H, d, c) => {
        const p = 5
        const fl = Math.max(140 * kk(), 0.6 * (W - 2 * p))
        const nw = Math.min(110, W - 2 * p - 6 - fl)
        const nm = fitName(nmOf(d), nw - 4, 2, 14, false, H - 8)
        const out: TileNode[] = []
        let fx = p
        if (nm) {
          out.push(T(p + 4, 4, nw - 4, H - 8, nm, { fw: 700, lc: nLines(nm, nw - 4, EF(14)) }))
          fx = p + nw + 6
        }
        return [...out, ...lane(fx, 6, W - p - fx, H - 12, d, c, { dir: 'h', met: c.met, ...zones })]
      },
      { cap: 1 },
    ),
  ],
}

/** A Windows output device as slider data: the device is the title. */
export const deviceSlider = (raw: string, g: string, v: number): SliderData => ({
  ...shortName(raw),
  name: raw,
  g,
  v,
  val: String(Math.round(v * 100)),
})

export interface MixerData {
  channels: Channel[]
  /** The page shown when they don't all fit (wraps). */
  page?: number
  /** A header chip (`tap:mix`) — Wave Link's mix switch: its glyph and name; `alert` = that mix is muted. Drawn
   * only while the faders keep ≥ 120 real below it. */
  head?: { txt: string; g: string; alert?: boolean }
}

/** The header chip: glyph + name on a pill as wide as the name needs. */
function mixHead(x: number, y: number, w: number, z: number, h: NonNullable<MixerData['head']>): TileNode[] {
  const nm = fitName(h.txt, w - z - 12, 1, 13, false)
  const cw = nm ? Math.min(w, tw(nm, 13) + z + 12) : z
  const fg = h.alert ? 'var(--on-status)' : 'var(--on)'
  return [
    R(x, y, cw, z, h.alert ? 'var(--crit)' : 'var(--s2)', z / 2, { hit: 'tap:mix' }),
    I(x + (z - 18) / 2, y + (z - 18) / 2, 18, h.g, fg),
    ...(nm ? [T(x + z - 4, y, cw - z - 4, z, nm, { fs: 13, fw: 700, c: fg })] : []),
  ]
}

/** Upright columns at least 28 real thick (+ meters); names under them all at one size (14 → the 11 floor) or none. */
function mixCols(W: number, H: number, d: MixerData, c: Ctx, names: boolean): TileNode[] {
  const p = W < 80 ? 5 : 8
  const g = 8
  const N0 = d.channels.length
  const minC = Math.max(34, minT() + 6) + (c.met ? METER_ONE : 0)
  let n = Math.max(1, Math.floor((W - 2 * p + g) / (minC + g)))
  const pg = N0 > n
  n = Math.min(n, N0)
  const cw = Math.min(72, (W - 2 * p - (n - 1) * g) / n)
  const x0 = (W - (n * cw + (n - 1) * g)) / 2
  const sw = cw + g - 4 // 4 between neighbouring names
  const page = paged(d.channels, n, d.page)
  let nfs = 0
  if (names)
    for (let fs = 14; fs >= Math.min(14, Math.ceil(11 * kk())); fs--)
      if (page.items.every(({ it }) => fits(it.name, sw * 0.9, fs * 1.3, fs, 1))) {
        nfs = fs
        break
      }
  const nh = nfs ? EF(nfs) * 1.2 + 4 : 0
  const fh0 = H - 2 * p - nh - (pg ? PH + 4 : 0)
  const z = TZ()
  const hh = d.head && fh0 - z - 6 >= 120 * kk() ? z + 6 : 0
  const fh = fh0 - hh
  const out: TileNode[] = d.head && hh ? mixHead(p, p, W - 2 * p, z, d.head) : []
  page.items.forEach(({ it: ch, i }, k) => {
    const x = x0 + k * (cw + g)
    out.push(...lane(x, p + hh, cw, fh, ch, c, { met: c.met, iz: 18, hit: String(i), mute: `mute.${i}` }))
    if (nfs) out.push(T(x + cw / 2 - sw / 2, p + hh + fh + 4, sw, nh - 4, ch.name, { fs: nfs, ta: 'center', fw: 700 }))
  })
  if (pg) out.push(...pager(p, H - p - PH, W - 2 * p, page.pages, page.cur))
  return out
}

/** Flat rows, each fader ≥ 140 long; extra channels page — dots under them, else down the edge, else a counter. */
function mixRows(W: number, H: number, d: MixerData, c: Ctx): TileNode[] {
  const p = 6
  const g = 8
  const N0 = d.channels.length
  const rh0 = Math.max(36, minT() + metSpace(99, c.met))
  const minL = Math.max(140, 140 * kk())
  const fitC = (sd: number) => Math.max(1, Math.floor((W - 2 * p - sd + g) / (minL + g)))
  let cols = fitC(0)
  let rows = Math.max(1, Math.floor((H - 2 * p + g) / (rh0 + g)))
  let side = 0
  let dh = 0
  let vd = false
  if (N0 > rows * cols) {
    if (H - 2 * p - rows * (rh0 + g) + g >= PH + 2) {
      dh = PH
      rows = Math.max(1, Math.floor((H - 2 * p - dh + g) / (rh0 + g)))
    } else {
      cols = fitC(10)
      const pg = Math.ceil(N0 / (rows * cols))
      if (pg * 4 + (pg - 1) * 3 <= H - 2 * p) {
        side = 10
        vd = true
      } else {
        side = 36
        cols = fitC(36)
      }
    }
  }
  const per = rows * cols
  const cw = (W - 2 * p - side - (cols - 1) * g) / cols
  const nr = Math.min(rows, Math.ceil(Math.min(N0, per) / cols))
  const rh = Math.max(rh0, Math.min(64, (H - 2 * p - dh - (nr - 1) * g) / nr))
  const y0 = p + (H - 2 * p - dh - (nr * (rh + g) - g)) / 2
  const page = paged(d.channels, per, d.page)
  const out: TileNode[] = []
  page.items.forEach(({ it: ch, i }, k) => {
    const x = p + (k % cols) * (cw + g)
    const y = y0 + Math.floor(k / cols) * (rh + g)
    out.push(...lane(x, y, cw, rh, ch, c, { dir: 'h', met: c.met, hit: String(i), mute: `mute.${i}` }))
  })
  if (page.pages > 1) {
    const counter = () => [
      T(W - p - side, 0, side, H, `${page.cur + 1}/${page.pages}`, {
        mono: true,
        fw: 700,
        ta: 'center',
        c: 'var(--on-var)',
      }),
      R(W - p - side, 0, side, H, 'transparent', 0, { hit: 'tap:page' }),
    ]
    out.push(
      ...(vd
        ? pagerV(W - p - 4, p, H - 2 * p, page.pages, page.cur)
        : side
          ? counter()
          : pager(p, H - p - PH, W - 2 * p, page.pages, page.cur)),
    )
  }
  return out
}

const CH: [string, string, number, boolean?][] = [
  ['System', 'desktop_windows', 0.72],
  ['Mic', 'mic', 0.55],
  ['Game', 'sports_esports', 0.8],
  ['Music', 'music_note', 0.35],
  ['Browser', 'public', 0.6, true],
  ['Voice chat', 'forum', 0.9],
]

export const MIXER: Kind<MixerData> = {
  name: 'Mixer',
  d: { channels: CH.map(([n, g, v, m]) => ({ name: n, g, v, val: String(Math.round(v * 100)), muted: !!m })) },
  layouts: [
    L('cols', 'square', 114, 114, (W, H, d, c) => mixCols(W, H, d, c, false)),
    L('cols', 'square', 176, 176, (W, H, d, c) => mixCols(W, H, d, c, false)),
    L('cols-names', 'square', 238, 238, (W, H, d, c) => mixCols(W, H, d, c, true)),
    L('cols', 'wide', 176, 114, (W, H, d, c) => mixCols(W, H, d, c, false)),
    L('cols-names', 'wide', 238, 163, (W, H, d, c) => mixCols(W, H, d, c, true)),
    L('rows-strip', 'strip', 176, 52, (W, H, d, c) => mixRows(W, H, d, c), { cap: 1 }),
    L('cols', 'tall', 114, 176, (W, H, d, c) => mixCols(W, H, d, c, false)),
    L('cols-names', 'tall', 163, 300, (W, H, d, c) => mixCols(W, H, d, c, true)),
    L('cols', 'column', 52, 176, (W, H, d, c) => mixCols(W, H, d, c, false)),
  ],
}
