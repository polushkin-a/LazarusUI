// Metric kinds (canon «Tile sizing», rounds 13–16): Value, Graph and Bar draw in real px (`metricsReal.ts`), their
// layouts only decide which sizes have room; the Speedometer is `speedo.ts`. Labels are never shortened; the number
// keeps its unit right after it.
import { type Kind, L } from './kind'
import { barB, graphB, valueB } from './metricsReal'
import type { Labelled, Paint } from './nodes'

export interface MetricData extends Labelled {
  val: string
  /** Unit after the number. */
  u: string
  /** Secondary read-out: its label and value (`max` 14.2). */
  sub?: string
  sv?: string
  /** Recent values, 0–1, for the sparkline / graph. */
  hist?: number[]
  /** Fill 0–1 (bar, gauge). */
  f?: number
  /** Budget line on the graph, 0–1 from the bottom (none when absent), and its value for the axis. */
  warnAt?: number
  warnTxt?: string
  /** The graph's axis: its top and bottom values (none when absent). */
  axis?: [string, string]
  /** The history's average, for the graph's footer. */
  avg?: string
  /** The value's colour (its alert zone, an FPS under target); default --on. Also the bar / gauge fill. */
  c?: Paint
  /** A bar's tick, 0–1 along it (the 90 % detent); none when absent. */
  mark?: number
}

const SPK = [0.42, 0.5, 0.46, 0.58, 0.55, 0.63, 0.6, 0.7, 0.62, 0.68, 0.66, 0.74, 0.7, 0.78]
const FTG = [0.28, 0.3, 0.27, 0.33, 0.29, 0.31, 0.62, 0.3, 0.28, 0.34, 0.3, 0.29, 0.32, 0.3, 0.27, 0.52, 0.31, 0.29]

export const FRAMETIME: MetricData = { label: 'Frametime', val: '6.9', u: 'ms', sub: 'max', sv: '14.2', hist: SPK }

// Room only: these kinds draw in real px; a size is offered when one of these boxes fits it at s ≥ 0.8.
export const VALUE: Kind<MetricData> = {
  name: 'Value',
  d: FRAMETIME,
  real: (W, H, d) => valueB(W, H, d),
  layouts: [
    L('compact', 'square', 52, 52),
    L('full', 'square', 114, 114),
    L('wide', 'wide', 114, 52),
    L('wide-full', 'wide', 163, 74),
    L('strip', 'strip', 176, 52),
    L('column', 'tall', 52, 114),
    L('column', 'column', 52, 176),
    L('tall', 'tall', 114, 176),
  ],
}

export const GRAPH: Kind<MetricData> = {
  name: 'Graph',
  d: { ...FRAMETIME, hist: FTG, warnAt: 16.7 / 24, warnTxt: '16.7', axis: ['24', '0'], avg: '7.1' },
  real: graphB,
  layouts: [L('square', 'square', 114, 114), L('tall', 'tall', 114, 176), L('wide', 'wide', 176, 114)],
}

export const GPU_LOAD: MetricData = {
  label: 'GPU load',
  val: '71',
  u: '%',
  f: 0.71,
  mark: 0.9,
  sub: 'Mark at 90%, no alert',
}

export const BAR: Kind<MetricData> = {
  name: 'Bar',
  d: GPU_LOAD,
  real: barB,
  layouts: [
    L('wide', 'wide', 114, 52),
    L('square', 'square', 114, 114),
    L('strip', 'strip', 176, 52),
    // 1×2: the small value over its thin bar (round 13).
    L('tall-s', 'tall', 52, 114),
    L('tall', 'tall', 114, 176),
    L('column', 'column', 52, 176),
  ],
}
