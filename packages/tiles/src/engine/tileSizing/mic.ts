// Wave Link Mic (canon «Tile sizing» `tile-sizing.js` round 11): mute, gain (0–max dB, lock), the mic/PC mix (a
// centre-detented balance) and effects. Faders first: effects get only what's left once gain and balance keep
// ≥ 120 real; otherwise they live in the tile's sheet. Zones: `tap:mute`, `tap:lock`, `fader:gain`, `fader:mix`,
// `tap:fx.<i>`.
import { type Channel, fader, fm } from './fader'
import { type Ctx, type Kind, L } from './kind'
import { micB, micRoute } from './micReal'
import { EF, fitName, fits, I, minT, R, T, type TileNode, TZ, tw } from './nodes'

export interface MicData {
  name: string
  /** Gain, dB, 0–gmax. */
  gain: number
  gmax: number
  /** Mic / PC mix, 0 (all mic) – 1 (all PC); absent = no balance (the tile hides it): gain takes its room. */
  mix?: number
  locked: boolean
  muted: boolean
  lv?: [number, number]
  /** Effects: name, glyph, on. */
  fx: [string, string, boolean][]
}

export const ch = (d: MicData): Channel => ({
  name: d.name,
  g: d.muted ? 'mic_off' : 'mic',
  v: d.gain / d.gmax,
  val: `${d.gain} dB`,
  valS: String(d.gain),
  muted: d.muted,
  lv: d.lv,
})

const muteBtn = (x: number, y: number, z: number, d: MicData): TileNode[] => [
  R(x, y, z, z, d.muted ? 'var(--crit)' : 'var(--s2)', z / 2, { hit: 'tap:mute' }),
  I(x + (z - 24) / 2, y + (z - 24) / 2, 24, d.muted ? 'mic_off' : 'mic', d.muted ? 'var(--on-status)' : 'var(--on)'),
]
const lockBtn = (x: number, y: number, z: number, d: MicData): TileNode[] => [
  R(x, y, z, z, d.locked ? 'var(--pc)' : 'var(--s2)', z / 2, { hit: 'tap:lock' }),
  I(
    x + (z - 20) / 2,
    y + (z - 20) / 2,
    20,
    d.locked ? 'lock' : 'lock_open',
    d.locked ? 'var(--on-pc)' : 'var(--on-var)',
  ),
]

/** Header row: mute · [name / value] · lock. `shown`: the value is here (so the gain fader needn't carry it). */
// Only the square layouts (≥ 176 wide) have it: the name and "32 dB" / "Muted" always fit.
function micHead(W: number, p: number, z: number, d: MicData) {
  const x1 = p + z + 8
  const w1 = W - p - z - 8 - x1
  const to = { mono: !d.muted, fs: d.muted ? 14 : 16, fw: 700, ta: 'center' } as const
  const out = [
    ...muteBtn(p, p, z, d),
    ...lockBtn(W - p - z, p, z, d),
    T(x1, p, w1, 18, fitName(d.name, w1), { fw: 700, c: 'var(--on-var)', ta: 'center' }),
    T(x1, p + 18, w1, z - 18, d.muted ? 'Muted' : ch(d).val, to),
  ]
  return { out, shown: !d.muted }
}

/** The flat balance's label band. */
const BLH = () => EF(14) * 1.2 + 4
/** The flat balance: --tertiary fill from the Mic end to the handle, a centre detent; "Mic" / "PC" above its two ends
 * (or beside them when `side`). */
function bal(x: number, y: number, w: number, h: number, f: number, side: boolean): TileNode[] {
  const fs = EF(14)
  const c = 'var(--on-var)'
  const lh = fs * 1.2
  const o = { fillC: 'var(--tertiary)', detent: true, hit: 'mix' }
  const lw = Math.max(tw('Mic', fs), tw('PC', fs)) + 6
  if (side)
    return [
      T(x, y, lw, h, 'Mic', { fw: 700, c }),
      T(x + w - lw, y, lw, h, 'PC', { fw: 700, ta: 'right', c }),
      ...fader(x + lw + 6, y, w - 2 * lw - 12, h, f, { ...o, dir: 'h' }),
    ]
  return [
    T(x + 2, y, lw, lh, 'Mic', { fw: 700, c }),
    T(x + w - lw - 2, y, lw, lh, 'PC', { fw: 700, ta: 'right', c }),
    ...fader(x, y + BLH(), w, h - BLH(), f, { ...o, dir: 'h' }),
  ]
}

/** The gain fader: the dB value always shows — inside when it fits clear of the handle, else just outside. */
export function gainF(x: number, y: number, w: number, h: number, d: MicData, c: Ctx, V: boolean): TileNode[] {
  const cd = ch(d)
  const o = { met: c.met, icon: false, dir: V ? 'v' : 'h', hit: 'gain' } as const
  const f = fm(x, y, w, h, cd.v, cd, o)
  if (f.shown.v) return f.nodes
  const vt = String(d.gain)
  const fs = EF(14)
  const col = d.muted ? 'var(--on-var)' : 'var(--on)'
  if (V) {
    const lh = fs * 1.3
    return [
      T(x, y, w, lh, vt, { mono: true, fw: 700, ta: 'center', c: col }),
      ...fm(x, y + lh + 4, w, h - lh - 4, cd.v, cd, { ...o, val: false }).nodes,
    ]
  }
  const vw = tw(vt, fs, true) + 6
  return [
    T(x, y, vw, h, vt, { mono: true, fw: 700, ta: 'center', c: col }),
    ...fm(x + vw + 6, y, w - vw - 6, h, cd.v, cd, { ...o, val: false }).nodes,
  ]
}
const gainOr = (x: number, y: number, w: number, h: number, d: MicData, c: Ctx, valIn: boolean) =>
  valIn
    ? gainF(x, y, w, h, d, c, false)
    : fm(x, y, w, h, d.gain / d.gmax, ch(d), { dir: 'h', met: c.met, icon: false, val: false, hit: 'gain' }).nodes

/** Effects: named toggles when every name fits one line, else icon-only (name on long-press). Rows of 40, gap 6. */
function fxGrid(x: number, y: number, w: number, h: number, d: MicData) {
  const n = d.fx.length
  const g = 6
  const z = TZ()
  const grid = (cols: number) => ({ cols, cw: (w - (cols - 1) * g) / cols, rows: Math.ceil(n / cols) })
  const tall = (rows: number) => rows * z + (rows - 1) * g <= h
  const named = (cols: number) => {
    const l = grid(cols)
    return tall(l.rows) && d.fx.every(([nm]) => fits(nm, l.cw - 40, z, 14, 1)) ? l : null
  }
  let lay = named(2) ?? named(1)
  const icon = !lay
  if (!lay) lay = [4, 2, 1].map(grid).find((l) => l.cw >= z && tall(l.rows)) ?? null
  if (!lay) return { out: [] as TileNode[], h: 0 }
  const { cols, cw, rows } = lay
  const out: TileNode[] = []
  d.fx.forEach(([nm, gl, on], i) => {
    const cx = x + (i % cols) * (cw + g)
    const cy = y + Math.floor(i / cols) * (z + g)
    const fg = on ? 'var(--on-pc)' : 'var(--on-var)'
    out.push(
      R(cx, cy, cw, z, on ? 'var(--pc)' : 'transparent', 14, {
        sh: on ? undefined : 'inset 0 0 0 1.5px var(--outline)',
        hit: `tap:fx.${i}`,
      }),
    )
    if (icon) out.push(I(cx + (cw - 22) / 2, cy + (z - 22) / 2, 22, gl, fg))
    else out.push(I(cx + 10, cy + (z - 20) / 2, 20, gl, fg), T(cx + 36, cy, cw - 42, z, nm, { fw: 700, c: fg }))
  })
  return { out, h: rows * z + (rows - 1) * g }
}
const down = (ns: TileNode[], dy: number) => ns.map((n) => ({ ...n, y: n.y + dy }))

/** Gain over the balance (its labels beside it when it's short). */
function micFaders(x: number, y: number, w: number, h: number, d: MicData, c: Ctx, valIn: boolean) {
  if (d.mix === undefined) return gainOr(x, y, w, h, d, c, valIn)
  const av = h - 10 - BLH()
  const mt = minT()
  const side = av < 2 * mt
  const gh = side ? Math.round((h - 10) * 0.55) : Math.max(mt, Math.min(av - mt, Math.round(av * 0.55)))
  return [...gainOr(x, y, w, gh, d, c, valIn), ...bal(x, y + gh + 10, w, h - 10 - gh, d.mix, side)]
}

export const MIC: Kind<MicData> = {
  name: 'Wave Link Mic',
  real: micB,
  route: micRoute,
  d: {
    name: 'Wave:XLR',
    gain: 32,
    gmax: 75,
    mix: 0.4,
    locked: true,
    muted: false,
    lv: [0.64, 0.6],
    fx: [
      ['Noise removal', 'noise_aware', true],
      ['Compressor', 'compress', true],
      ['Low cut', 'filter_alt', false],
      ['Clipguard', 'shield', true],
    ],
  },
  layouts: [
    // Tall and column footprints draw with the engine (`micB`): these only size them.
    L('mute-gain', 'tall', 52, 114),
    L('mute', 'square', 52, 52, (W, H, d) => {
      const z = Math.min(W - 8, Math.max(44, TZ()))
      return muteBtn((W - z) / 2, (H - z) / 2, z, d)
    }),
    L('gain', 'wide', 114, 52, (W, H, d, c) => {
      const cd = ch(d)
      return fm(5, 6, W - 10, H - 12, cd.v, cd, { dir: 'h', met: c.met, hit: 'gain', mute: 'mute' }).nodes
    }),
    L(
      'mute-gain',
      'strip',
      176,
      52,
      (W, H, d, c) => {
        const p = 5
        const z = TZ()
        const x0 = p + z + 6
        return [...muteBtn(p, (H - z) / 2, z, d), ...gainF(x0, 6, W - p - x0, H - 12, d, c, false)]
      },
      { cap: 1 },
    ),
    L('gain-lock', 'square', 114, 114, (W, H, d, c) => {
      const p = 7
      const z = TZ()
      const x0 = p + z + 8
      return [
        ...muteBtn(p, p, z, d),
        ...lockBtn(p, H - p - z, z, d),
        ...gainF(x0, p, W - p - x0, H - 2 * p, d, c, true),
      ]
    }),
    L('gain-col', 'column', 52, 176),
    L('gain-mix-w', 'wide', 176, 114, (W, H, d, c) => {
      const p = 5
      const z = TZ()
      const x0 = p + z + 6
      return [
        ...muteBtn(p, p, z, d),
        ...lockBtn(p, H - p - z, z, d),
        ...micFaders(x0, p, W - p - x0, H - 2 * p, d, c, true),
      ]
    }),
    L('gain-mix', 'tall', 114, 176),
    L('gain-mix-sq', 'square', 176, 176, (W, H, d, c) => {
      const p = 9
      const z = TZ()
      const hd = micHead(W, p, z, d)
      const y0 = p + z + 10
      return [...hd.out, ...micFaders(p, y0, W - 2 * p, H - p - y0, d, c, !hd.shown)]
    }),
    L('full', 'tall', 114, 238),
    L('full-sq', 'square', 238, 238, (W, H, d, c) => {
      const p = 10
      const z = TZ()
      const hd = micHead(W, p, z, d)
      const y0 = p + z + 10
      const fxh = Math.min((H - 2 * p) * 0.4, H - p - y0 - 12 - (2 * minT() + 10 + BLH()))
      const fx = fxGrid(p, 0, W - 2 * p, fxh, d)
      const fy = H - p - fx.h
      return [...hd.out, ...micFaders(p, y0, W - 2 * p, fy - 12 - y0, d, c, !hd.shown), ...down(fx.out, fy)]
    }),
  ],
}
