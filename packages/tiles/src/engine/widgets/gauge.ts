// The gauge (canon isGauge): a 270° arc opening at the bottom, the value (and unit) centred in it, the label under. A
// short tile (2×1 / 3×1) runs inline: a 54-px arc beside the value over the label. The arc takes the status colour past
// warn / crit; a crit tile sits on --crit-c.
import { type FlowNode, G, type Ink, root, SV, X } from '../tileSizing/flow'
import type { Paint, TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { cellsOf, fraction, levelFill, levelInk, levelOf, whole, widget } from './kit'

export interface GaugeData {
  label: string
  value: number | null
  max?: number
  /** Where the arc starts (default 0). */
  min?: number
  warn?: number
  crit?: number
  unit?: string
  /** The value's colour, over its status colour. */
  textColor?: Paint
}

/** 270° of an r = 42 circle (viewBox 100): the canon arc length. */
const ARC_FULL = 197.9

export function gaugeNodes(W: number, H: number, d: GaugeData, tx: TileText): TileNode[] {
  const { value, max = 100, min = 0, warn = 75, crit = 85, unit = '' } = d
  const lv = levelOf(value, warn, crit)
  // With no reading the value arc has zero length — its round cap leaves the canon's start dot.
  const arcC = value === null ? 'var(--primary)' : levelFill(lv)
  // No reading is level 0: --on, like an ok one.
  const valueC = d.textColor ?? (lv === 0 ? 'var(--on)' : levelInk(lv))
  const sweep = value === null ? 0 : fraction(value, min, max) * ARC_FULL
  const display = value === null ? tx.noValue : String(whole(value))
  const ring = (c: Paint, dash: number, sw: number) => ({
    el: 'circle' as const,
    a: {
      cx: '50',
      cy: '50',
      r: '42',
      fill: 'none',
      stroke: c,
      strokeWidth: sw,
      strokeLinecap: 'round',
      strokeDasharray: `${dash} 999`,
      transform: 'rotate(135 50 50)',
    },
  })
  const arc = (size: number, sw: number) =>
    SV('0 0 100 100', { position: 'absolute', left: 0, top: 0, width: size, height: size }, [
      ring('var(--track)', ARC_FULL, sw),
      ring(arcC, sweep, sw),
    ])
  const val = (fs: number, ur: number): FlowNode =>
    X(display, { ff: 'monoBold', fs, fw: 700, ls: -0.06 * fs, lh: fs, c: valueC } as Ink, {
      sp: unit ? [{ txt: unit, ink: { fs: fs * ur, fw: 600, ls: 0, c: 'var(--on-var)' } }] : undefined,
    })

  if (cellsOf(H) <= 1) {
    // The reading column holds the widest value (the max), so the centred group doesn't slide as a digit comes.
    const digits = Math.max(display.length, String(whole(max)).length)
    const valueW = Math.ceil(digits * 0.58 * 24 + unit.length * 0.6 * 12)
    return [
      root(W, H, {}, [
        G({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }, [
          G({ width: 54, height: 54 }, [arc(54, 11)]),
          G({ minWidth: Math.min(valueW, W - 96), gap: 3 }, [
            val(24, 0.5),
            X(d.label, { ff: 'uiMed', fs: 13, fw: 600, c: 'var(--on)' }, { lc: 1 }),
          ]),
        ]),
      ]),
    ]
  }
  // 2×2 and up: the arc fills the short side (less 12 px each side); the reading sits inside it.
  const s = Math.min(W, H) - 24
  const sw = s > 200 ? 8 : 10
  const ls = Math.round(Math.min(22, Math.max(13, 13 + (s - 140) * 0.078)))
  return [
    root(W, H, {}, [
      G({ flex: 1, alignItems: 'center', justifyContent: 'center' }, [
        G({ width: s, height: s }, [
          arc(s, sw),
          G({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }, [
            val(Math.round(s * 0.3), 0.45),
            X(d.label, { ff: 'uiMed', fs: ls, fw: 600, c: 'var(--on-var)' }, { lc: 1 }),
          ]),
        ]),
      ]),
    ]),
  ]
}

export const GAUGE_TILE = widget<GaugeData>(
  'Gauge',
  { label: '', value: 0 },
  (W, H, d, c) => gaugeNodes(W, H, d, c.tx),
  (d) => (levelOf(d.value, d.warn ?? 75, d.crit ?? 85) === 2 ? { tint: 'var(--crit-c)' } : {}),
)
