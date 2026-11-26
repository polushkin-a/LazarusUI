// Slider and mixer kinds (canon «Tile sizing» §01): one fat-fader family for every volume tile.
import { type Kind, L } from './kind'
import { fitName, shortName, T, type TileNode } from './nodes'
import { btn, type Channel, dots, fader, faderLab } from './parts'

export interface SliderData extends Channel {}

const name = (d: SliderData) => d.title ?? d.name
const glyph = (d: SliderData) => (d.muted ? 'volume_off' : d.g)

export const SLIDER: Kind<SliderData> = {
  name: 'Slider',
  d: { name: 'Spotify', g: 'music_note', v: 0.64, val: '64' },
  layouts: [
    L('col', 'tall', 52, 114, (W, H, d, c) => faderLab(6, 6, W - 12, H - 12, d.v, d, { r: c.R - 6, hw: W, hit: 'v' })),
    L('col-name', 'tall', 74, 163, (W, H, d, c) => [
      T(6, 6, W - 12, 34, fitName(name(d), W - 12, 2), { lc: 2, ta: 'center', fw: 700 }),
      ...faderLab(6, 46, W - 12, H - 52, d.v, d, { r: c.R - 6, hw: W, hit: 'v' }),
    ]),
    L('tall', 'tall', 114, 176, (W, H, d, c) => [
      T(10, 8, W - 20, 34, fitName(name(d), W - 20, 2), { lc: 2, fw: 700 }),
      ...faderLab(8, 48, W - 16, H - 56, d.v, d, { r: c.R - 8, iz: 24, vfs: 18, hit: 'v' }),
    ]),
    L('col', 'column', 52, 176, (W, H, d, c) =>
      faderLab(6, 6, W - 12, H - 12, d.v, d, { r: c.R - 6, hw: W, hit: 'v' }),
    ),
    L('square', 'square', 114, 114, (W, H, d, c) => [
      ...btn(8, 8, 40, glyph(d), { hit: 'mute' }),
      T(52, 8, W - 60, 40, d.val, { mono: true, fs: 26, fw: 700, ta: 'right' }),
      T(10, 50, W - 20, 36, fitName(name(d), W - 20, 2), { fw: 700, lc: 2, ai: 'flex-start' }),
      ...faderLab(8, H - 44, W - 16, 36, d.v, d, { dir: 'h', r: c.R - 8, val: false, hit: 'v' }),
    ]),
    L('wide', 'wide', 114, 52, (W, H, d, c) =>
      faderLab(6, 6, W - 12, H - 12, d.v, d, { dir: 'h', r: c.R - 6, hw: H, hit: 'v' }),
    ),
    L('wide-name', 'wide', 163, 74, (W, H, d, c) => [
      T(12, 2, W - 80, 32, fitName(name(d), W - 80, 2), { fw: 700, lc: 2, lh: 1.05 }),
      T(W - 66, 6, 54, 24, d.val, { mono: true, fs: 16, fw: 700, ta: 'right' }),
      ...faderLab(6, 34, W - 12, H - 40, d.v, d, { dir: 'h', r: c.R - 6, val: false, hit: 'v' }),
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

/** Rows of horizontal faders, `cols` across; pages when they don't fit. Names are carried by the icons. */
function mixRows(W: number, H: number, d: Channel[], R0: number, cols: number): TileNode[] {
  const p = 7
  const g = 6
  const rh = 40
  const n0 = d.length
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
  d.slice(0, per).forEach((ch, i) => {
    const cx = p + (i % cols) * (cw + 8)
    const cy = y0 + Math.floor(i / cols) * (rh + g)
    out.push(...faderLab(cx, cy, cw, rh, ch.v, ch, { dir: 'h', r: Math.min(R0 - p, rh / 2), hit: String(i) }))
  })
  if (dh) out.push(...dots(W, H - p - 6, Math.ceil(n0 / per), 0))
  return out
}

/** Vertical faders side by side (≥ 40 wide), names under them when asked; pages when they don't fit. */
function mixCols(W: number, H: number, d: Channel[], R0: number, names: boolean): TileNode[] {
  const p = 8
  const g = 8
  const n0 = d.length
  let n = Math.max(1, Math.floor((W - 2 * p + g) / (40 + g)))
  const pg = n0 > n
  n = Math.min(n, n0)
  const cw = Math.min(72, (W - 2 * p - (n - 1) * g) / n)
  const x0 = (W - (n * cw + (n - 1) * g)) / 2
  const nh = names ? 22 : 0
  const dh = pg ? 14 : 0
  const fh = H - 2 * p - nh - dh
  const out: TileNode[] = []
  d.slice(0, n).forEach((ch, i) => {
    const x = x0 + i * (cw + g)
    out.push(
      ...faderLab(x, p, cw, fh, ch.v, ch, {
        r: Math.min(R0 - p, cw / 2),
        hw: cw + g - 2,
        vfs: cw >= 56 ? 16 : 13,
        hit: String(i),
      }),
    )
    if (names) {
      const nm = fitName(ch.name, cw + 6)
      const ini = nm === nm.toUpperCase() && nm.length <= 3
      out.push(T(x - 3, p + fh + 2, cw + 6, 20, nm, { ta: 'center', fw: 700, mono: ini }))
    }
  })
  if (pg) out.push(...dots(W, H - p - 6, Math.ceil(n0 / n), 0))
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

export const MIXER: Kind<Channel[]> = {
  name: 'Mixer',
  d: CH.map(([n, g, v, m]) => ({ name: n, g, v, val: String(Math.round(v * 100)), muted: !!m })),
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
