// Slider and mixer kinds (canon «Tile sizing» §01): one fat-fader family for every volume tile.
import { type Kind, L } from './kind'
import { fitName, R, shortName, T, type TileNode } from './nodes'
import { btn, type Channel, dots, fader, faderLab } from './parts'

export interface SliderData extends Channel {}

const name = (d: SliderData) => d.title ?? d.name
const glyph = (d: SliderData) => (d.muted ? 'volume_off' : d.g)

export const SLIDER: Kind<SliderData> = {
  name: 'Slider',
  d: { name: 'Spotify', g: 'music_note', v: 0.64, val: '64' },
  layouts: [
    L('col', 'tall', 52, 114, (W, H, d, c) =>
      faderLab(6, 6, W - 12, H - 12, d.v, d, { r: c.R - 6, hw: W, hit: 'v', mute: 'mute' }),
    ),
    L('col-name', 'tall', 74, 163, (W, H, d, c) => [
      T(6, 6, W - 12, 34, fitName(name(d), W - 12, 2), { lc: 2, ta: 'center', fw: 700 }),
      ...faderLab(6, 46, W - 12, H - 52, d.v, d, { r: c.R - 6, hw: W, hit: 'v', mute: 'mute' }),
    ]),
    L('tall', 'tall', 114, 176, (W, H, d, c) => [
      T(10, 8, W - 20, 34, fitName(name(d), W - 20, 2), { lc: 2, fw: 700 }),
      ...faderLab(8, 48, W - 16, H - 56, d.v, d, { r: c.R - 8, iz: 24, vfs: 18, hit: 'v', mute: 'mute' }),
    ]),
    L('col', 'column', 52, 176, (W, H, d, c) =>
      faderLab(6, 6, W - 12, H - 12, d.v, d, { r: c.R - 6, hw: W, hit: 'v', mute: 'mute' }),
    ),
    L('square', 'square', 114, 114, (W, H, d, c) => [
      ...btn(8, 8, 40, glyph(d), { hit: 'mute' }),
      T(52, 8, W - 60, 40, d.val, { mono: true, fs: 26, fw: 700, ta: 'right' }),
      T(10, 50, W - 20, 36, fitName(name(d), W - 20, 2), { fw: 700, lc: 2, ai: 'flex-start' }),
      ...faderLab(8, H - 44, W - 16, 36, d.v, d, { dir: 'h', r: c.R - 8, val: false, hit: 'v' }),
    ]),
    L('wide', 'wide', 114, 52, (W, H, d, c) =>
      faderLab(6, 6, W - 12, H - 12, d.v, d, { dir: 'h', r: c.R - 6, hw: H, hit: 'v', mute: 'mute' }),
    ),
    L('wide-name', 'wide', 163, 74, (W, H, d, c) => [
      T(12, 2, W - 80, 32, fitName(name(d), W - 80, 2), { fw: 700, lc: 2, lh: 1.05 }),
      T(W - 66, 6, 54, 24, d.val, { mono: true, fs: 16, fw: 700, ta: 'right' }),
      ...faderLab(6, 34, W - 12, H - 40, d.v, d, { dir: 'h', r: c.R - 6, val: false, hit: 'v', mute: 'mute' }),
    ]),
    L('strip', 'strip', 176, 52, (W, _H, d, c) => [
      ...btn(6, 6, 40, glyph(d), { hit: 'mute' }),
      T(52, 2, 64, 34, fitName(name(d), 64, 2), { fw: 700, lc: 2, lh: 1.05 }),
      T(52, 34, 64, 16, d.val, { mono: true, fw: 700, c: 'var(--on-var)' }),
      ...fader(120, 6, W - 126, 40, d.v, { dir: 'h', r: c.R - 6, hit: 'v' }).nodes,
    ]),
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
}

/** The channels of the current page (zone ids keep their index in the whole list), and its page dots — tapping the
 * dots row turns the page (`tap:page`). */
function paged(d: MixerData, per: number) {
  const pages = Math.max(1, Math.ceil(d.channels.length / per))
  const cur = (((d.page ?? 0) % pages) + pages) % pages
  return { pages, cur, items: d.channels.slice(cur * per, cur * per + per).map((ch, i) => ({ ch, i: cur * per + i })) }
}
const pageDots = (W: number, y: number, pages: number, cur: number): TileNode[] => [
  ...dots(W, y, pages, cur),
  R(0, y - 8, W, 22, 'transparent', 0, { hit: 'tap:page' }),
]

/** Rows of horizontal faders, `cols` across; pages when they don't fit. Names are carried by the icons. */
function mixRows(W: number, H: number, d: MixerData, R0: number, cols: number): TileNode[] {
  const p = 7
  const g = 6
  const rh = 40
  const n0 = d.channels.length
  let rows = Math.max(1, Math.floor((H - 2 * p + g) / (rh + g)))
  let per = rows * cols
  let dh = 0
  if (n0 > per) {
    rows = Math.max(1, Math.floor((H - 2 * p - 14 + g) / (rh + g)))
    per = rows * cols
    dh = 14
  }
  const cw = (W - 2 * p - (cols - 1) * 8) / cols
  const used = Math.min(rows, Math.ceil(Math.min(n0, per) / cols)) * (rh + g) - g
  const y0 = p + (H - 2 * p - dh - used) / 2
  const out: TileNode[] = []
  const pg = paged(d, per)
  pg.items.forEach(({ ch, i }, k) => {
    const cx = p + (k % cols) * (cw + 8)
    const cy = y0 + Math.floor(k / cols) * (rh + g)
    out.push(
      ...faderLab(cx, cy, cw, rh, ch.v, ch, {
        dir: 'h',
        r: Math.min(R0 - p, rh / 2),
        hit: String(i),
        mute: `mute.${i}`,
      }),
    )
  })
  if (dh) out.push(...pageDots(W, H - p - 6, pg.pages, pg.cur))
  return out
}

/** Vertical faders side by side (≥ 40 wide), names under them when asked; pages when they don't fit. */
function mixCols(W: number, H: number, d: MixerData, R0: number, names: boolean): TileNode[] {
  const p = 8
  const g = 8
  const n0 = d.channels.length
  let n = Math.max(1, Math.floor((W - 2 * p + g) / (40 + g)))
  const pg = n0 > n
  n = Math.min(n, n0)
  const cw = Math.min(72, (W - 2 * p - (n - 1) * g) / n)
  const x0 = (W - (n * cw + (n - 1) * g)) / 2
  const nh = names ? 22 : 0
  const dh = pg ? 14 : 0
  const fh = H - 2 * p - nh - dh
  const out: TileNode[] = []
  const pgs = paged(d, n)
  pgs.items.forEach(({ ch, i }, k) => {
    const x = x0 + k * (cw + g)
    out.push(
      ...faderLab(x, p, cw, fh, ch.v, ch, {
        r: Math.min(R0 - p, cw / 2),
        hw: cw + g - 2,
        vfs: cw >= 56 ? 16 : 13,
        hit: String(i),
        mute: `mute.${i}`,
      }),
    )
    if (names) {
      const nm = fitName(ch.name, cw + 6)
      const ini = nm === nm.toUpperCase() && nm.length <= 3
      out.push(T(x - 3, p + fh + 2, cw + 6, 20, nm, { ta: 'center', fw: 700, mono: ini }))
    }
  })
  if (pg) out.push(...pageDots(W, H - p - 6, pgs.pages, pgs.cur))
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
    L('rows', 'square', 114, 114, (W, H, d, c) => mixRows(W, H, d, c.R, 1)),
    L('cols', 'square', 238, 176, (W, H, d, c) => mixCols(W, H, d, c.R, false)),
    L('cols-names', 'square', 238, 238, (W, H, d, c) => mixCols(W, H, d, c.R, true)),
    L('rows-2', 'wide', 238, 114, (W, H, d, c) => mixRows(W, H, d, c.R, 2)),
    L('rows-strip', 'strip', 238, 52, (W, H, d, c) =>
      mixRows(W, H, d, c.R, Math.max(1, Math.floor((W - 14 + 8) / 108))),
    ),
    L('cols', 'tall', 114, 176, (W, H, d, c) => mixCols(W, H, d, c.R, false)),
    L('cols-names', 'tall', 163, 300, (W, H, d, c) => mixCols(W, H, d, c.R, true)),
    L('cols', 'column', 52, 176, (W, H, d, c) => mixCols(W, H, d, c.R, false)),
  ],
}
