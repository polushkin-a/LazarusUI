// Value: a number with its unit (canon isMetric / isFps), by footprint:
//  · 1 wide (1×1, 1×2) — the label (two lines) over a 24-px value, its unit stacked under it;
//  · N×1 — the label top-left, a 36-px value right-aligned under it, both centred in the tile;
//  · 2×2+ — the label, a big left-aligned value, a sparkline of the recent readings and a secondary row.
// A value steps down to fit the tile's width, so a long reading never clips.
import { type FlowNode, G, type Ink, root, SV, X } from '../tileSizing/flow'
import type { Paint, TileNode } from '../tileSizing/nodes'
import { cellsOf, levelInk, levelOf, widget } from './kit'

export interface ValueData {
  label: string
  value: number | null
  unit: string
  warn?: number
  crit?: number
  digits?: number
  /** Recent readings: the 2×2 tile draws them as a sparkline (and reads their max). */
  history?: number[]
  /** The 2×2 secondary row; default the history's max. null: no row. */
  sub?: { label: string; value: string | number | null } | null
  /** The value's colour when the metric is its own accent (an FPS under target). */
  accent?: Paint
  /** The widest reading shown so far, in characters: the size is fitted to it, so a live value crossing a digit
   * (99 → 100) doesn't resize on every tick. Default: this reading's. */
  chars?: number
}

const SPARK_H = 20
/** The unit as it trails a compact secondary figure ("66°", "88%"). */
const shortUnit = (u: string) => (u === '°C' ? '°' : u === '%' ? '%' : '')

/** A min…max polyline over the 20-px band (2-px pad top and bottom), x in 0–100. */
export function sparkPoints(data: number[]): string {
  const lo = Math.min(...data)
  const hi = Math.max(...data)
  const range = hi - lo || 1
  return data
    .map(
      (v, i) =>
        `${((i / (data.length - 1)) * 100).toFixed(1)},${(SPARK_H - 2 - ((v - lo) / range) * (SPARK_H - 4)).toFixed(1)}`,
    )
    .join(' ')
}

/** The sparkline band: the readings as a 2-px --primary line stretched to the width. */
export const spark = (pts: string, c: Paint = 'var(--primary)'): FlowNode =>
  SV(
    `0 0 100 ${SPARK_H}`,
    { width: '100%', height: SPARK_H },
    [
      {
        el: 'polyline',
        a: {
          points: pts,
          fill: 'none',
          stroke: c,
          strokeWidth: 2,
          strokeLinejoin: 'round',
          vectorEffect: 'non-scaling-stroke',
        },
      },
    ],
    { par: 'none' },
  )

/** Neutral data for sizing (`Kind.d`): no words of its own. */
export const VALUE_SAMPLE: ValueData = { label: '', value: 0, unit: '' }

export function valueNodes(W: number, H: number, d: ValueData, noValue: string, maxLabel: string): TileNode[] {
  const lv = levelOf(d.value, d.warn, d.crit)
  const color = d.accent ?? (lv > 0 ? levelInk(lv) : 'var(--on)')
  const digits = d.digits ?? 0
  const display = d.value === null ? noValue : d.value.toFixed(digits)
  const unit = d.unit
  const cw = cellsOf(W)
  const ch = cellsOf(H)
  const chars = Math.max(d.chars ?? 0, display.length)
  /** The largest size ≤ `max` at which value + unit (the unit at `uScale`) fit `avail` px — the unit in the mono face
   * (0.6 em a glyph, its leading space too) and the number's box with its tracking given back (0.07 em). */
  const fit = (max: number, avail: number, uScale: number, space = false) => {
    const em = chars * 0.58 + 0.07 + (unit ? (unit.length + (space ? 1 : 0)) * 0.6 * uScale : 0)
    return Math.max(14, Math.min(max, Math.floor(avail / Math.max(1, em))))
  }
  const num = (fs: number, ls = -0.06): Ink => ({ ff: 'monoBold', fs, fw: 700, ls: ls * fs, lh: fs, c: color })
  // The negative tracking ends the text box short of the last glyph: give it back, or a lone value loses its edge.
  const pad = (fs: number, ls = -0.06) => ({ paddingRight: Math.ceil(-ls * fs) })
  const unitInk = (fs: number): Ink => ({ fs, fw: 600, ls: 0, c: 'var(--on-var)' })

  if (cw <= 1) {
    const fs = Math.min(24, Math.floor((W - 12) / Math.max(1, chars * 0.58)))
    return [
      root(
        W,
        H,
        { paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', gap: 4 },
        [
          X(d.label, { ff: 'uiMed', fs: 12.5, fw: 600, lh: 14.4, ta: 'center', c: 'var(--on)' }, { lc: 2 }),
          G({ alignItems: 'center' }, [
            X(display, num(fs), { css: pad(fs) }),
            unit ? X(unit, unitInk(12), { css: { marginTop: 3 } }) : null,
          ]),
        ],
      ),
    ]
  }

  if (ch <= 1) {
    const fs = fit(cw === 2 ? 36 : 42, W - 28, 0.55)
    return [
      root(
        W,
        H,
        { paddingVertical: 10, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'flex-end', gap: 4 },
        [
          X(d.label, { ff: 'uiMed', fs: 13, fw: 600, c: 'var(--on)' }, { lc: 1, css: { alignSelf: 'flex-start' } }),
          X(display, num(fs), {
            lc: 1,
            css: pad(fs),
            sp: unit ? [{ txt: unit, ink: { fs: fs * 0.55, fw: 600, ls: 0, c: 'var(--on-var)' } }] : undefined,
          }),
        ],
      ),
    ]
  }

  const fs = fit(60, W - 32, 0.38, true)
  const trend = d.history && d.history.length > 1 ? d.history : null
  const max = trend ? Math.max(...trend) : null
  // The secondary row: the caller's (FPS's 1% low), else the window's max — "max —" with no reading.
  const second =
    d.sub === null
      ? null
      : (d.sub ??
        (max !== null
          ? { label: maxLabel, value: `${max.toFixed(digits)}${shortUnit(unit)}` }
          : d.value === null
            ? { label: maxLabel, value: null }
            : null))
  return [
    root(W, H, { paddingVertical: 14, paddingHorizontal: 16 }, [
      X(d.label, { ff: 'uiBold', fs: 14, fw: 700, c: 'var(--on)' }, { lc: 1 }),
      G({ flex: 1, minHeight: 0, flexDirection: 'row', alignItems: 'center' }, [
        X(display, num(fs, -0.07), {
          lc: 1,
          css: pad(fs, -0.07),
          sp: unit ? [{ txt: ` ${unit}`, ink: { fs: fs * 0.38, fw: 600, ls: 0, c: 'var(--on-var)' } }] : undefined,
        }),
      ]),
      trend ? spark(sparkPoints(trend)) : null,
      second
        ? G({ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }, [
            X(second.label, { ff: 'uiMed', fs: 12, fw: 600, c: 'var(--on-var)' }),
            X(second.value === null ? noValue : String(second.value), {
              ff: 'monoBold',
              fs: 14,
              fw: 700,
              c: 'var(--on)',
            }),
          ])
        : null,
    ]),
  ]
}

export const VALUE_TILE = widget<ValueData>(
  'Value',
  VALUE_SAMPLE,
  (W, H, d, c) => valueNodes(W, H, d, c.tx.noValue, c.tx.max),
  (d) => (levelOf(d.value, d.warn, d.crit) === 2 ? { tint: 'var(--crit-c)' } : {}),
)
