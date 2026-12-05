// Sliders in real px (canon rounds 13–15 `sliderO`, `K.slider.old`, `K.slider.route`): Media volume as the old
// isFader tile, Wave Link channels / mix / output as the old WV fader. The fader keeps ≥ 28 thick and ≥ 120 long where
// the tile is ≥ 170 along it: what's around it leaves first. A Wave Link plate takes the channel's hue.
import { type Channel, fader, fm } from './fader'
import type { Ctx } from './kind'
import { I, R, T, type TileNode, tw } from './nodes'

/** Where a slider's value comes from: it picks the look per footprint (`sliderRoute`). */
export type SliderSource = 'media.volume' | 'spotify.volume' | 'wl.channel' | 'wl.mix' | 'wl.out'
export interface SliderData extends Channel {
  id?: SliderSource
  /** The second line (a Wave Link mix: "Personal"). */
  sub?: string
}

const wl = (d: SliderData) => !!d.id?.startsWith('wl.')
const valC = (d: Channel) => (d.muted ? 'var(--on-var)' : 'var(--on)')
const VAL = { mono: true, fw: 700, ta: 'center', ls: -0.05 } as const
/** A fader this long only when the tile is ≥ 170 along it. */
const minL = (L: number) => (L >= 170 ? 120 : 0)

/**
 * The look per footprint: a Wave Link 1×2 the pill over the fader ('old'); any 1×2 / 2×1 the fader filling the tile
 * ('inside'); Media 3×1 / 4×1 the value under the icon; a Wave Link channel N×1 and the mix 1×4 the old tile.
 * «Icons outside» keeps the round-12 layouts (their icon buttons).
 */
export function sliderRoute(fw: number, fh: number, d: SliderData, o: { iconsOut?: boolean } = {}): string | null {
  if (o.iconsOut) return 'r12'
  const k = `${fw}x${fh}`
  if (k === '1x2' && wl(d)) return 'old'
  if (k === '1x2' || k === '2x1') return 'inside'
  if (fh === 1 && fw >= 3) return d.id === 'media.volume' ? 'valUnder' : d.id === 'wl.channel' ? 'old' : null
  return d.id === 'wl.mix' && k === '1x4' ? 'old' : null
}

/** The channel's plate: a Wave Link one in its own colours, any other a grey chip. */
function plate(x: number, y: number, z: number, d: SliderData): TileNode[] {
  const iz = Math.round(z * 0.56)
  const h = d.hue === undefined ? undefined : Math.round(d.hue)
  const [bg, fg] = !wl(d)
    ? ['var(--s2)', 'var(--on)']
    : d.id === 'wl.mix'
      ? ['var(--pc)', 'var(--on-pc)']
      : d.id === 'wl.out'
        ? ['var(--s3)', 'var(--on)']
        : h !== undefined
          ? [`var(--hue-${h}-pc)`, `var(--hue-${h}-on-pc)`]
          : ['var(--s2)', 'var(--on)']
  const g = { ...I(x + (z - iz) / 2, y + (z - iz) / 2, iz, d.g, fg), ...(d.src ? { src: d.src } : {}) }
  return [R(x, y, z, z, bg, Math.round(z * 0.3)), g]
}
const muteB = (x: number, y: number, z: number, d: Channel): TileNode[] => [
  R(x, y, z, z, d.muted ? 'var(--crit)' : 'var(--s2)', z / 2, { hit: 'tap:mute' }),
  I(
    x + z * 0.25,
    y + z * 0.25,
    z * 0.5,
    d.muted ? 'volume_off' : 'volume_up',
    d.muted ? 'var(--on-status)' : 'var(--on)',
  ),
]
/** The value on a pill that mutes (muted: the crossed speaker). */
const valB = (x: number, y: number, w: number, h: number, d: Channel, fs = 14): TileNode[] => [
  R(x, y, w, h, d.muted ? 'var(--crit)' : 'var(--s2)', h / 2, { hit: 'tap:mute' }),
  d.muted
    ? I(x + (w - 18) / 2, y + (h - 18) / 2, 18, 'volume_off', 'var(--on-status)')
    : T(x + 2, y, w - 4, h, d.val, { ...VAL, fs }),
]
/** Name over sub, centred in `h` (canon `wtt2`). */
export function two(x: number, y: number, w: number, h: number, t1: string, t2: string, f1 = 13.5, f2 = 11.5) {
  const h1 = f1 * 1.15
  const h2 = t2 ? f2 * 1.2 + 1 : 0
  const y0 = y + (h - h1 - h2) / 2
  return [
    T(x, y0, w, h1, t1, { fs: f1, fw: 700, ls: -0.015 }),
    ...(t2 ? [T(x, y0 + h1 + 1, w, f2 * 1.2, t2, { fs: f2, fw: 500, c: 'var(--on-var)' })] : []),
  ]
}

/** The current look (round 13+). */
export function sliderB(W: number, H: number, d: SliderData, c: Ctx): TileNode[] {
  const nm = d.title ?? d.name
  const sub = d.sub ?? ''
  const vc = valC(d)
  const bare = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') =>
    fm(x, y, w, h, d.v, d, { dir, icon: false, val: false, met: c.met, hit: 'v' }).nodes
  const full = (x: number, y: number, w: number, h: number, dir: 'h' | 'v', vfs?: number) =>
    fm(x, y, w, h, d.v, d, { dir, met: c.met, hit: 'v', mute: 'mute', ...(vfs ? { vfs } : {}) }).nodes
  if (c.rt === 'inside' && c.cell <= 96) {
    const V = H > W
    const th = Math.max(28, (V ? W : H) - 24)
    return full(V ? (W - th) / 2 : 12, V ? 12 : (H - th) / 2, V ? th : W - 24, V ? H - 24 : th, V ? 'v' : 'h', 14)
  }
  if (c.rt === 'valUnder' && H < 100 && W - 124 >= minL(W)) {
    // Media 3×1 / 4×1: the value under the icon, as the old tile.
    const x1 = 64
    const y0 = (H - 22 - 2 - 16.8) / 2
    return [
      I(23, y0, 22, d.muted ? 'volume_off' : d.g, vc),
      T(12, y0 + 24, 44, 16.8, d.val, { ...VAL, fs: 14, c: vc }),
      ...bare(x1, (H - 28) / 2, W - x1 - 60, 28, 'h'),
      ...muteB(W - 52, (H - 40) / 2, 40, d),
    ]
  }
  if (W < 100) return column(W, H, d, nm, sub, bare, full)
  if (H < 100) return row(W, H, d, nm, sub, bare, full)
  const p = 12
  const tall = H >= 1.4 * W && H >= 230
  const ch = W >= 150
  const out: TileNode[] = ch ? plate(p, p + 4, 32, d) : []
  out.push(...two(p + (ch ? 42 : 0), p, W - 2 * p - (ch ? 42 : 0) - 48, 40, nm, sub), ...muteB(W - p - 40, p, 40, d))
  const vfs = Math.min(30, Math.max(18, H - 122))
  const vy = p + 48
  if (!tall && vy + vfs * 1.15 + 6 > H - p - 36) {
    // No room for the big value: it goes inside the fader.
    const th = Math.max(28, Math.min(36, H - p - vy))
    return [
      ...out,
      ...fm(p, H - p - th, W - 2 * p, th, d.v, d, { dir: 'h', icon: false, met: c.met, vfs: 14, hit: 'v' }).nodes,
    ]
  }
  const vw = tw(d.val, vfs, true)
  out.push(
    T(p, vy, vw + 2, vfs * 1.15, d.val, { ...VAL, ta: 'left', fs: vfs, c: vc, big: true, tight: true, fit: false }),
    T(p + vw + 4, vy + vfs * 1.15 - 13 * 1.25 - 2, 20, 13 * 1.25, '%', { fs: 13, fw: 600, c: 'var(--on-var)' }),
  )
  if (!tall) return [...out, ...bare(p, H - p - 36, W - 2 * p, 36, 'h')]
  const fy = vy + vfs * 1.15 + 10
  const th = Math.min(40, W - 2 * p)
  return [...out, ...bare((W - th) / 2, fy, th, H - p - fy, 'v')]
}

type Fd = (x: number, y: number, w: number, h: number, dir: 'h' | 'v', vfs?: number) => TileNode[]

/** 1-wide: plate, name, sub, the fader, value, mute — the extras leave first (plate, sub, name, value). */
function column(W: number, H: number, d: SliderData, nm: string, sub: string, bare: Fd, full: Fd): TileNode[] {
  const p = 8
  const th = Math.min(W - 2 * p, 36)
  const fx = (W - th) / 2
  let its = (
    [
      ['chip', 40],
      ['name', 11.5 * 1.2 + 4],
      ['sub', sub ? 11 * 1.2 + 6 : 0],
      ['val', 16 * 1.2 + 6],
      ['mute', 46],
    ] as [string, number][]
  ).filter((i) => i[1])
  const fixed = () => 22 + its.reduce((t, i) => t + i[1], 0)
  for (const drop of ['chip', 'sub', 'name', 'val']) {
    if (H - fixed() >= Math.max(minL(H), 60)) break
    its = its.filter((i) => i[0] !== drop)
  }
  if (H - fixed() < Math.max(minL(H), 40)) {
    if (H - 2 * p - 48 >= Math.max(minL(H), 40))
      return [...valB(p, p, W - 2 * p, 40, d), ...bare(fx, p + 48, th, H - 2 * p - 48, 'v')]
    // The fader alone, icon and value inside it.
    return full(fx, p, th, H - 2 * p, 'v')
  }
  const has = (k: string) => its.some((i) => i[0] === k)
  const out: TileNode[] = []
  let y = 12
  if (has('chip')) {
    out.push(...plate((W - 34) / 2, y, 34, d))
    y += 40
  }
  if (has('name')) {
    out.push(T(4, y, W - 8, 11.5 * 1.2, nm, { fs: 11.5, fw: 700, ta: 'center' }))
    y += 11.5 * 1.2 + 4
  }
  if (has('sub')) {
    out.push(T(4, y, W - 8, 11 * 1.2, sub, { fs: 11, fw: 600, c: 'var(--on-var)', ta: 'center' }))
    y += 11 * 1.2 + 6
  }
  // The mute button never leaves.
  const yb = H - 50 - (has('val') ? 16 * 1.2 + 6 : 0)
  out.push(...bare(fx, y, th, yb - y - 6, 'v'))
  if (has('val')) out.push(T(4, yb, W - 8, 16 * 1.2, d.val, { ...VAL, fs: 16, c: valC(d) }))
  return [...out, ...muteB((W - 40) / 2, H - 50, 40, d)]
}

/** 1-high: [plate] · name / sub over the fader · value (+ mute when wide). */
function row(W: number, H: number, d: SliderData, nm: string, sub: string, bare: Fd, full: Fd): TileNode[] {
  const px = 12
  const need = minL(W)
  let chip = W >= 230
  let wide = W >= 300
  const midW = () => W - 2 * px - (chip ? 46 : 0) - (wide ? 98 : 60)
  if (midW() < need) chip = false
  if (midW() < need) wide = false
  const lh = 12 * 1.2
  if (W - 2 * px - 60 < need) {
    const nmOk = H - 12 >= lh + 32
    const blk = nmOk ? lh + 32 : Math.min(H - 12, 40)
    const y0 = (H - blk) / 2
    const f = full(px, y0 + blk - (nmOk ? 28 : blk), W - 2 * px, nmOk ? 28 : blk, 'h')
    return nmOk ? [T(px, y0, W - 2 * px, lh, nm, { fs: 12, fw: 700 }), ...f] : f
  }
  const x1 = px + (chip ? 46 : 0)
  const mw = midW()
  const blk = Math.min(H - 12, lh + 35)
  const y0 = (H - blk) / 2
  const out: TileNode[] = chip ? plate(px, (H - 36) / 2, 36, d) : []
  const sw = sub ? Math.min(mw * 0.45, tw(sub, 12) + 4) : 0
  out.push(T(x1, y0, mw - sw - 8, lh, nm, { fs: 12, fw: 700 }))
  if (sub) out.push(T(x1 + mw - sw, y0, sw, lh, sub, { fs: 12, fw: 600, c: 'var(--on-var)', ta: 'right' }))
  out.push(...bare(x1, y0 + blk - 28, mw, 28, 'h'))
  const xr = x1 + mw + 10
  if (!wide) return [...out, ...valB(xr, (H - 40) / 2, 50, 40, d)]
  return [...out, T(xr, 0, 38, H, d.val, { ...VAL, fs: 16, c: valC(d) }), ...muteB(xr + 48, (H - 40) / 2, 40, d)]
}

/** The previous Wave Link tile ('old'): 1×2 the pill over the fader · 1×4 the column · N×1 the row. */
export function sliderOld(W: number, H: number, d: SliderData, c: Ctx): TileNode[] {
  const F = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') =>
    fader(x, y, w, h, d.v, { dir, muted: d.muted, s200: d.s200, hue: d.hue, hit: 'v' })
  if (c.fw === 1 && c.fh === 2) {
    const p = 8
    const pw = W - 2 * p
    const th = Math.min(30, pw)
    if (pw < 60) {
      // Too narrow for plate + value in one pill: the plate alone on top, the value inside the fader.
      const z = Math.min(36, pw)
      return [
        ...plate((W - z) / 2, p, z, d),
        R(0, 0, W, p + z + 4, 'transparent', 0, { hit: 'tap:mute' }),
        ...fm((W - th) / 2, p + z + 8, th, H - 2 * p - z - 8, d.v, d, { icon: false, vfs: 13, hit: 'v' }).nodes,
      ]
    }
    return [
      R(p, p, pw, 40, d.muted ? 'var(--crit)' : 'var(--s2)', 20),
      R(0, p, W, 40, 'transparent', 0, { hit: 'tap:mute' }),
      ...plate(p + 8, p + 8, 24, d),
      d.muted
        ? I(p + pw - 26, p + 11, 18, 'volume_off', 'var(--on-status)')
        : T(p + 36, p, pw - 44, 40, d.val, { ...VAL, ta: 'right', fs: 13 }),
      ...F((W - th) / 2, p + 48, th, H - 2 * p - 48, 'v'),
    ]
  }
  if (c.fw === 1) return oldColumn(W, H, d, F)
  return oldRow(W, H, d, c, F)
}

function oldColumn(
  W: number,
  H: number,
  d: SliderData,
  F: (x: number, y: number, w: number, h: number, dir: 'v') => TileNode[],
) {
  const need = 120 // 1×4 only: never under 170 high
  let pl = true
  let nm = true
  let sb = !!d.sub
  let vl = true
  const L0 = () => H - 74 - (pl ? 40 : 0) - (nm ? 19.8 : 0) - (sb ? 19.2 : 0) - (vl ? 25.2 : 0)
  if (L0() < need) sb = false
  if (L0() < need) nm = false
  if (L0() < need) pl = false
  if (L0() < need) vl = false
  const out: TileNode[] = []
  let y = 12
  if (pl) {
    out.push(...plate((W - 34) / 2, y, 34, d))
    y += 40
  }
  if (nm) {
    out.push(T(4, y, W - 8, 13.8, d.name, { fs: 11.5, fw: 700, ta: 'center' }))
    y += 19.8
  }
  if (sb) {
    out.push(T(4, y, W - 8, 13.2, d.sub as string, { fs: 11, fw: 600, c: 'var(--on-var)', ta: 'center' }))
    y += 19.2
  }
  const L = L0()
  const th = Math.min(36, W - 16)
  out.push(...F((W - th) / 2, y, th, L, 'v'))
  if (vl) out.push(T(2, y + L + 6, W - 4, 19.2, d.val, { ...VAL, fs: 16, c: valC(d) }))
  return [...out, ...muteB((W - 40) / 2, H - 50, 40, d)]
}

function oldRow(
  W: number,
  H: number,
  d: SliderData,
  c: Ctx,
  F: (x: number, y: number, w: number, h: number, dir: 'h') => TileNode[],
) {
  const need = W >= 170 ? 120 : 40
  const px = 12
  let pl = c.fw >= 3
  let wide = c.fw >= 4
  const mw = () => W - 2 * px - (pl ? 46 : 0) - (wide ? 98 : 60)
  if (mw() < need) pl = false
  if (mw() < need) wide = false
  const lh = 12 * 1.2
  const blk = Math.min(H - 8, lh + 32)
  const y0 = (H - blk) / 2
  if (mw() < need)
    return [
      T(px, y0, W - 2 * px, lh, d.name, { fs: 12, fw: 700 }),
      ...fm(px, y0 + blk - 28, W - 2 * px, 28, d.v, d, { dir: 'h', met: c.met, hit: 'v', mute: 'mute' }).nodes,
    ]
  const x1 = px + (pl ? 46 : 0)
  const w1 = mw()
  const out: TileNode[] = pl ? plate(px, (H - 36) / 2, 36, d) : []
  const sw = d.sub ? Math.min(w1 * 0.45, tw(d.sub, 12) + 4) : 0
  out.push(T(x1, y0, w1 - sw - 8, lh, d.name, { fs: 12, fw: 700 }))
  if (d.sub) out.push(T(x1 + w1 - sw, y0, sw, lh, d.sub, { fs: 12, c: 'var(--on-var)', ta: 'right' }))
  out.push(...F(x1, y0 + blk - 28, w1, 28, 'h'))
  const xr = x1 + w1 + 10
  if (wide)
    return [...out, T(xr, 0, 38, H, d.val, { ...VAL, fs: 16, c: valC(d) }), ...muteB(xr + 48, (H - 40) / 2, 40, d)]
  return [
    ...out,
    R(xr, (H - 40) / 2, 50, 40, d.muted ? 'var(--crit)' : 'var(--s2)', 20, { hit: 'tap:mute' }),
    d.muted
      ? I(xr + 16, (H - 18) / 2, 18, 'volume_off', 'var(--on-status)')
      : T(xr, (H - 40) / 2, 50, 40, d.val, { ...VAL, fs: 14 }),
  ]
}
