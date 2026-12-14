// Wave Link Mic in real px (canon round 13 `micO`, the old WV mic): 1-high mute + gain · 1-wide mute, gain, lock ·
// flat: header, gain, Mic/PC · tall: name, Mute, gain and balance side by side, effects. 1×1 / 2×1 / 2×2 keep the
// round-12 layouts (`micRoute`). A mic without a balance (`mix` absent) gives gain its room.
import { fader, fm } from './fader'
import type { Ctx } from './kind'
import { ch, gainF, type MicData } from './mic'
import { I, R, T, type TileNode, tw } from './nodes'
import { two } from './sliderReal'
import { txt as words } from '../text'

export const micRoute = (fw: number, fh: number) => (fw <= 2 && fh <= 2 && !(fw === 1 && fh === 2) ? 'r12' : null)

const lockO = (x: number, y: number, z: number, d: MicData): TileNode[] => [
  R(x, y, z, z, d.locked ? 'var(--pc)' : 'var(--s2)', z / 2, { hit: 'tap:lock' }),
  I(x + z * 0.25, y + z * 0.25, z * 0.5, d.locked ? 'lock' : 'lock_open', d.locked ? 'var(--on-pc)' : 'var(--on)'),
]
/** The mute button; `txt`: with "Mute" / "Muted" beside the glyph. */
function muteO(x: number, y: number, w: number, h: number, d: MicData, txt: boolean, r = 18): TileNode[] {
  const m = d.muted
  const iz = Math.min(26, h * 0.55)
  const tx = txt ? (m ? words().muted : words().mute) : ''
  const tw0 = tx ? tw(tx, 14) + 6 : 0
  const x0 = x + (w - iz - (tx ? 6 + tw0 : 0)) / 2
  const fg = m ? 'var(--on-status)' : 'var(--on)'
  return [
    R(x, y, w, h, m ? 'var(--crit)' : 'var(--s2)', r, { hit: 'tap:mute' }),
    I(x0, y + (h - iz) / 2, iz, m ? 'mic_off' : 'mic', fg),
    ...(tx ? [T(x0 + iz + 6, y, tw0, h, tx, { fs: 14, fw: 700, c: fg })] : []),
  ]
}
/** A label on the left, its value on the right. */
const tl = (x: number, y: number, w: number, a: string, b: string, fs = 11.5, mono = true): TileNode[] => {
  const bw = tw(b, fs, mono) + 4
  return [
    T(x, y, w - bw - 6, fs * 1.2, a, { fs, fw: 700 }),
    T(x + w - bw, y, bw, fs * 1.2, b, { fs, fw: 600, mono, c: 'var(--on-var)', ta: 'right' }),
  ]
}
const LAB = { fs: 11.5, fw: 600, c: 'var(--on-var)', ta: 'center' } as const
const VAL = { mono: true, fs: 13, fw: 700, ta: 'center' } as const

export function micB(W: number, H: number, d: MicData, c: Ctx): TileNode[] {
  const cd = ch(d)
  const m = d.muted
  const dB = `${d.gain} dB`
  const G = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') =>
    fm(x, y, w, h, cd.v, cd, { dir, icon: false, val: false, met: c.met, hit: 'gain' }).nodes
  const Bf = (x: number, y: number, w: number, h: number, mix: number, dir: 'h' | 'v') =>
    fader(x, y, w, h, mix, { dir, fillC: 'var(--tertiary)', detent: true, hit: 'mix' })
  if (W < 100 && H < 100) {
    // The whole tile mutes.
    const fg = m ? 'var(--on-status)' : 'var(--on)'
    const iz = Math.min(36, H - 34)
    return [
      ...(m ? [R(0, 0, W, H, 'var(--crit)', c.R)] : []),
      I((W - iz) / 2, (H - iz - 18) / 2, iz, m ? 'mic_off' : 'mic', fg),
      T(4, (H + iz - 12) / 2, W - 8, 15, m ? words().muted : words().mic, { fs: 12.5, fw: 600, ta: 'center', c: fg }),
      R(0, 0, W, H, 'transparent', c.R, { hit: 'tap:mute' }),
    ]
  }
  if (H < 100) {
    const tight = W < 230
    const z = Math.max(40, Math.min(54, H - 12))
    const x0 = tight ? 4 : 10
    const x1 = x0 + z + (tight ? 6 : 10)
    const w1 = W - x1 - (tight ? 4 : 12)
    const blk = Math.min(H - 12, 12 * 1.2 + 36)
    const y0 = (H - blk) / 2
    return [
      ...muteO(x0, (H - z) / 2, z, z, d, false),
      ...tl(x1, y0, w1, words().gain, dB, 12),
      ...G(x1, y0 + blk - 28, w1, 28, 'h'),
    ]
  }
  if (W < 100) return column(W, H, d, c, dB, G)
  const p = 12
  const w1 = W - 2 * p
  if (H < 230 || W >= 1.3 * H) {
    const bl = 11.5 * 1.2
    const mix = d.mix
    const both = mix !== undefined && H >= 2 * bl + 132
    let y = 10
    const out = [
      ...muteO(p, y, 40, 40, d, false, 20),
      ...(w1 - 96 >= 40 ? two(p + 48, y, w1 - 96, 40, d.name, m ? words().muted : words().waveHardware, 13, 11) : []),
      ...lockO(W - p - 40, y, 40, d),
    ]
    y += 45
    const gl = both ? 28 : Math.max(28, Math.min(40, H - y - bl - 13))
    out.push(...tl(p, y, w1, words().gain, dB), ...G(p, y + bl + 3, w1, gl, 'h'))
    y += bl + 8 + gl
    if (both) out.push(...tl(p, y, w1, words().mic, words().pc, 11.5, false), ...Bf(p, y + bl + 3, w1, 28, mix, 'h'))
    return out
  }
  return tall(W, H, d, dB, G, Bf)
}

type Fd = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') => TileNode[]

/** 1-wide: mute, "Gain", the fader, its dB, lock — the lock, the label, a big mute, the value leave in that order. */
function column(W: number, H: number, d: MicData, c: Ctx, dB: string, G: Fd): TileNode[] {
  const p = 4
  const th = Math.min(32, W - 2 * p)
  const need = H >= 170 ? 120 : 40
  let mz = 52
  let lab = true
  let lock = true
  let val = true
  const fl = () => H - 2 * p - mz - 4 - (lab ? 18.2 : 0) - (val ? 20 : 0) - (lock ? 46 : 0)
  if (fl() < need) lock = false
  if (fl() < need) lab = false
  if (fl() < need) mz = 40
  if (fl() < need) val = false
  let y = p
  const out = muteO(p, y, W - 2 * p, mz, d, false)
  y += mz + 4
  if (lab) {
    out.push(T(2, y, W - 4, 13.2, words().gain, { ...LAB, fs: 11 }))
    y += 18.2
  }
  const L = fl()
  if (!val) return [...out, ...gainF((W - th) / 2, y, th, L, d, c, true)]
  out.push(...G((W - th) / 2, y, th, L, 'v'), T(2, y + L + 5, W - 4, 15, dB, { ...VAL, fs: 12.5 }))
  return lock ? [...out, ...lockO((W - 40) / 2, H - p - 40, 40, d)] : out
}

/** Tall: name + lock, a wide Mute, gain and Mic · PC side by side with their values, the effects along the bottom. */
function tall(
  W: number,
  H: number,
  d: MicData,
  dB: string,
  G: Fd,
  Bf: (x: number, y: number, w: number, h: number, mix: number, dir: 'h' | 'v') => TileNode[],
): TileNode[] {
  const p = 12
  const w1 = W - 2 * p
  const need = 120 // tall is ≥ 230 high
  const lab = 11.5 * 1.2
  const vh = 13 * 1.2
  const fz = 40
  const fx = d.fx
  // Named toggles when every name fits its share, else glyphs.
  const nT = Math.min(fx.length, Math.floor((w1 + 6) / (Math.max(40, ...fx.map((f) => tw(f[0], 12) + 16)) + 6)))
  let nShow = nT || Math.min(fx.length, Math.floor((w1 + 6) / 46))
  let bigM = true
  let vals = true
  const fhOf = () => H - p - (nShow ? fz + 10 : 0) - (p + 50 + (bigM ? 58 : 0)) - lab - 6 - (vals ? 6 + vh : 0)
  if (fhOf() < need) nShow = 0
  if (fhOf() < need) bigM = false
  if (fhOf() < need) vals = false
  const out = bigM
    ? two(p, p, w1 - 48, 40, d.name, words().waveHardware, 14, 11.5)
    : [
        ...muteO(p, p, 40, 40, d, false, 20),
        ...(w1 - 96 >= 40
          ? two(p + 48, p, w1 - 96, 40, d.name, d.muted ? words().muted : words().waveHardware, 13, 11)
          : []),
      ]
  out.push(...lockO(W - p - 40, p, 40, d))
  let y = p + 50
  if (bigM) {
    out.push(...muteO(p, y, w1, 48, d, true))
    y += 58
  }
  const mix = d.mix
  const cw = mix === undefined ? w1 : (w1 - 10) / 2
  const fh = fhOf()
  const th = Math.min(40, cw)
  const fy = y + lab + 6
  out.push(
    T(p, y, cw, lab, words().gain, LAB),
    ...G(p + (cw - th) / 2, fy, th, fh, 'v'),
    ...(vals ? [T(p, fy + fh + 6, cw, vh, dB, VAL)] : []),
  )
  if (mix !== undefined) {
    const bx = p + cw + 10
    const bv = Math.round((mix - 0.5) * 200)
    const bt = bv === 0 ? words().balCentre : bv < 0 ? words().balMic(-bv) : words().balPc(bv)
    out.push(
      T(bx, y, cw, lab, words().micPc, LAB),
      ...Bf(bx + (cw - th) / 2, fy, th, fh, mix, 'v'),
      ...(vals ? [T(bx, fy + fh + 6, cw, vh, bt, VAL)] : []),
    )
  }
  const bw = (w1 - (nShow - 1) * 6) / nShow
  const fyB = H - p - fz
  fx.slice(0, nShow).forEach(([nm, gl, on], i) => {
    const x = p + i * (bw + 6)
    const fg = on ? 'var(--on-pc)' : 'var(--on)'
    out.push(
      R(x, fyB, bw, fz, on ? 'var(--pc)' : 'var(--s2)', on ? 12 : 20, { hit: `tap:fx.${i}` }),
      nT
        ? T(x + 4, fyB, bw - 8, fz, nm, { fs: 12, fw: 700, ta: 'center', c: fg })
        : I(x + (bw - 20) / 2, fyB + 10, 20, gl, fg),
    )
  })
  return out
}
