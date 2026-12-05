// A text block (canon round 13 `tb`): items in display order, each a text (or a progress bar). When the block is taller
// than `hMax`, the highest-`p` item first loses lines, then leaves; required items (p 0) lose lines last; null when even
// that fails. A text shows whole: it steps down to 11 and, still too wide, stays on one line for `T` to scroll.
import { EF, nLines, type Paint, R, T, type TileNode } from './nodes'

export interface BlockItem {
  txt?: string | number
  /** A progress bar instead of a text: its fill 0–1, height (6) and colour (--primary). */
  bar?: number
  bh?: number
  bc?: Paint
  fs?: number
  fw?: number
  c?: Paint
  mono?: boolean
  op?: number
  lcMax?: number
  /** 0 = required; higher leaves first. */
  p?: number
}
interface Fit {
  txt: string
  fs: number
  lc: number
}
type Item = Omit<BlockItem, 'txt' | 'fs'> &
  Fit & {
    txt0: string
    fs0: number
    fw: number
    lcMax: number
    p: number
  }
export interface BlockOpts {
  /** Gap between items (3). */
  g?: number
  ta?: 'left' | 'center' | 'right'
  /** Vertical placement in `hMax`: top (default), centre, bottom. */
  va?: 'c' | 'b'
  /** Fail unless every item stays (required ones always do, or the block is null — the canon's `min` is a no-op). */
  all?: boolean
}

/** The largest size from `fs0` down to 11 at which the text takes ≤ `lcMax` lines and ≤ `hMax`; else one line at 11. */
function fitForm(i: Item, w: number, lcMax: number, hMax = 1e9): Fit | null {
  for (let fs = i.fs0; fs >= Math.min(i.fs0, 11) - 0.01; fs -= 0.5) {
    const n = nLines(i.txt0, w * 0.88, EF(fs), i.mono)
    if (n <= lcMax && n * EF(fs) * 1.2 <= hMax + 0.5) return { txt: i.txt0, fs, lc: n }
  }
  const f = Math.min(i.fs0, 11)
  return EF(f) * 1.2 <= hMax + 0.5 ? { txt: i.txt0, fs: f, lc: 1 } : null
}

const present = (i: BlockItem | null | undefined): i is BlockItem => !!i && (!!i.txt || i.bar != null)

export function tb(x: number, y: number, w: number, hMax: number, items0: (BlockItem | null)[], o: BlockOpts = {}) {
  const G = o.g ?? 3
  const its: Item[] = []
  for (const i0 of items0) {
    if (!present(i0)) continue
    const i = {
      lcMax: 1,
      p: 1,
      fw: 600,
      ...i0,
      txt: '',
      fs: 14,
      lc: 1,
      txt0: String(i0.txt ?? ''),
      fs0: i0.fs ?? 14,
    } as Item
    if (i.bar == null) {
      const f = fitForm(i, w, i.lcMax, hMax)
      if (!f) {
        if (i.p > 0) continue
        return null
      }
      Object.assign(i, f)
    }
    its.push(i)
  }
  const hOf = (i: Item) => (i.bar != null ? (i.bh ?? 6) : i.lc * EF(i.fs) * 1.2)
  const tot = () => its.reduce((t, i) => t + hOf(i), 0) + Math.max(0, its.length - 1) * G
  while (its.length && tot() > hMax + 0.5) {
    const opt = its.filter((i) => i.p > 0)
    const m = opt.length ? opt.reduce((a, b) => (b.p >= a.p ? b : a)) : its.find((i) => i.lc > 1)
    if (!m) return null
    const f = m.bar == null && m.lc > 1 ? fitForm(m, w, m.lc - 1) : null
    // A required item here has lines to lose (`fitForm` always finds fewer), so only an optional one leaves.
    if (f) Object.assign(m, f)
    else its.splice(its.indexOf(m), 1)
  }
  if (o.all && its.length < items0.filter(present).length) return null
  const h = tot()
  let yy = y + (o.va === 'c' ? Math.max(0, (hMax - h) / 2) : o.va === 'b' ? Math.max(0, hMax - h) : 0)
  const y0 = yy
  const out: TileNode[] = []
  for (const i of its) {
    if (i.bar != null)
      out.push(
        R(x, yy, w, i.bh ?? 6, 'var(--track)', 3),
        R(x, yy, w * Math.max(0, Math.min(1, i.bar)), i.bh ?? 6, i.bc ?? 'var(--primary)', 3),
      )
    else
      out.push(
        T(x, yy, w, hOf(i), i.txt, { fs: i.fs, fw: i.fw, c: i.c, ta: o.ta, lc: i.lc, mono: i.mono, op: i.op, lh: 1.2 }),
      )
    yy += hOf(i) + G
  }
  return { out, h, n: its.length, y0 }
}

/** A block of optional items only: never null — they leave instead. */
export const tbOpt = (...a: Parameters<typeof tb>) => tb(...a) as NonNullable<ReturnType<typeof tb>>
