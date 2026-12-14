// The Discord voice grid on the sizing engine (canon round 16 `voiceOld`: the previous tile, every size), real px.
import type { Ctx } from './kind'
import { I, R, T, type TileNode, tw } from './nodes'
import { GR, type Member } from './parts'
import { txt as words } from '../text'

export interface VoiceData {
  /** The header: who's speaking, else the channel (the caller words it). */
  channel: string
  members: Member[]
  /** Out of voice: the channel a "Join <name>" pill connects to. */
  join?: string
}

const tap0 = (W: number, H: number, c: Ctx, id = 'tap') => R(0, 0, W, H, 'transparent', c.R, { hit: `tap:${id}` })
const VAR = 'var(--on-var)'

/** A member: their picture or initials on a gradient; the speaker squarer with an --ok ring, muted at .5. */
function face(
  x: number,
  y: number,
  a: number,
  [ini, hue, spk, mu, img]: Member,
  hit?: string,
  fs = Math.min(18, Math.round(a * 0.4)),
): TileNode[] {
  const op = mu ? 0.5 : 1
  return [
    R(x, y, a, a, GR(hue), spk ? a * 0.34 : a / 2, { sh: spk ? '0 0 0 3px var(--ok)' : undefined, op, hit, img }),
    ...(img
      ? []
      : [
          T(x, y, a, a, ini, {
            fs,
            fw: 700,
            ta: 'center',
            c: '#fff',
            fit: false,
            deco: true,
            op,
          }),
        ]),
  ]
}
/** The "+N" chip for the members that didn't fit. */
const more = (x: number, y: number, a: number, n: number, fs: number) => [
  R(x, y, a, a, 'var(--s2)', a / 2, { hit: 'tap:more' }),
  T(x, y, a, a, `+${n}`, { mono: true, fs, fw: 700, ta: 'center', c: VAR }),
]
const joinPill = (W: number, y: number, p: number, ch: string): TileNode[] => {
  const lab = words().joinChannel(ch)
  const bw = Math.min(W - 2 * p, tw(lab, 13.5) + 48)
  const x = (W - bw) / 2
  return [
    R(x, y, bw, 44, 'var(--primary)', 22, { hit: 'tap:join' }),
    I(x + 16, y + 13, 18, 'call', 'var(--on-primary)'),
    T(x + 40, y, bw - 52, 44, lab, { fs: 13.5, fw: 700, c: 'var(--on-primary)' }),
  ]
}

/** One cell: the speaker (else the first member); out of voice a quiet headset. */
function tiny(W: number, H: number, d: VoiceData, c: Ctx): TileNode[] {
  const m0 = d.members.find((m) => m[2]) ?? d.members[0]
  if (!m0) return [I((W - 24) / 2, (H - 24) / 2, 24, 'headset_off', VAR)]
  const a = Math.min(W, H) - 16
  return [...face((W - a) / 2, (H - a) / 2, a, m0, undefined, Math.round(a * 0.4)), tap0(W, H, c)]
}

/** One cell thick: a row (or column) of faces, a "+N" chip for the rest. */
function strip(W: number, H: number, d: VoiceData, c: Ctx): TileNode[] {
  const n = d.members.length
  if (!n) return [I((W - 24) / 2, (H - 24) / 2, 24, 'headset_off', VAR), ...(d.join ? [tap0(W, H, c, 'join')] : [])]
  const row = H < 100
  const p = 8
  const a = Math.max(28, Math.min(44, (row ? H : W) - 16))
  const x0 = row ? p + 17 + 10 : (W - a) / 2
  const len = row ? W - x0 - p : H - 2 * p
  const per = Math.min(n, Math.max(1, Math.floor((len + 8) / (a + 8))))
  const show = n > per ? per - 1 : per
  const out: TileNode[] = row ? [I(p, (H - 17) / 2, 17, 'graphic_eq', 'var(--ok)')] : []
  for (let i = 0; i < per; i++) {
    const x = row ? x0 + i * (a + 8) : x0
    const y = row ? (H - a) / 2 : p + i * (a + 8)
    if (i >= show) out.push(...more(x, y, a, n - show, 12))
    else out.push(...face(x, y, a, d.members[i], a >= 40 ? `tap:${i}` : undefined))
  }
  return a < 40 ? [...out, tap0(W, H, c)] : out
}

/** The header plate (graphic_eq · who speaks · the count), the members as discs, as big as fit; out of voice the
 * Join pill. */
export function voiceB(W: number, H: number, d: VoiceData, c: Ctx): TileNode[] {
  if (W < 100 && H < 100) return tiny(W, H, d, c)
  if (W < 100 || H < 100) return strip(W, H, d, c)
  const n = d.members.length
  const p = 10
  const hc = n ? 'var(--ok)' : VAR
  const cnt = n ? String(n) : ''
  const cw = cnt ? tw(cnt, 12.5, true) + 4 : 0
  const out: TileNode[] = [
    R(p, p, W - 2 * p, 34, 'var(--s2)', 14),
    I(p + 12, p + 8.5, 17, n ? 'graphic_eq' : 'headset_off', hc),
    T(p + 37, p, W - 2 * p - 49 - (cw ? cw + 6 : 0), 34, n ? d.channel : words().voice, { fs: 13.5, fw: 700, c: hc }),
  ]
  if (cnt) out.push(T(W - p - 12 - cw, p, cw, 34, cnt, { mono: true, fs: 12.5, fw: 600, c: VAR, ta: 'right' }))
  const y0 = p + 38
  const aw = W - 2 * p - 6
  const ah = H - y0 - p - 3
  if (!n) {
    const pill = d.join ? 44 : 0
    const txt = !pill || ah >= 16.2 + 12 + 44
    const blk = (txt ? 16.2 + (pill ? 12 : 0) : 0) + pill
    const yy = y0 + (ah - blk) / 2
    if (txt) out.push(T(p, yy, W - 2 * p, 16.2, words().notInVoice, { fs: 13.5, c: VAR, ta: 'center' }))
    return d.join ? [...out, ...joinPill(W, yy + (txt ? 28 : 0), p, d.join)] : out
  }
  // The biggest disc that shows everyone, from 60 (50 past three, 42 / 56 past six) down to 28; then a "+N" chip.
  const gp = n > 6 ? (c.fh > 2 ? 10 : 8) : 14
  let a = n > 6 ? (c.fh > 2 ? 56 : 42) : n > 3 ? 50 : 60
  let cols = 1
  let rows = 1
  for (; a >= 28; a -= 2) {
    cols = Math.max(1, Math.floor((aw + gp) / (a + gp)))
    rows = Math.max(1, Math.floor((ah + gp) / (a + gp)))
    if (cols * rows >= n) break
  }
  a = Math.max(28, a)
  const per = Math.min(n, cols * rows)
  const show = n > per ? per - 1 : per
  const nr = Math.ceil(per / cols)
  const gy = y0 + 3 + (ah - (nr * a + (nr - 1) * gp)) / 2
  for (let i = 0; i < per; i++) {
    const r = Math.floor(i / cols)
    const inRow = Math.min(cols, per - r * cols)
    const x = p + 3 + (aw - (inRow * a + (inRow - 1) * gp)) / 2 + (i % cols) * (a + gp)
    const y = gy + r * (a + gp)
    if (i >= show) {
      out.push(...more(x, y, a, n - show, 13))
      break
    }
    const m = d.members[i]
    out.push(...face(x, y, a, m, a >= 40 ? `tap:${i}` : undefined))
    if (m[3])
      out.push(
        R(x + a - 17, y + a - 17, 19, 19, 'var(--crit)', 9.5, { sh: '0 0 0 2.5px var(--s1)' }),
        I(x + a - 13, y + a - 13, 11, 'mic_off', 'var(--on-status)'),
      )
  }
  return out
}
