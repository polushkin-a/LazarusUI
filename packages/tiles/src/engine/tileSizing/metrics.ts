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

/** A metric with nothing to show yet: a kind's neutral data. */
export const NO_METRIC: MetricData = { label: '', val: '', u: '' }

// Room only: these kinds draw in real px; a size is offered when one of these boxes fits it at s ≥ 0.8.
export const VALUE: Kind<MetricData> = {
  name: 'Value',
  d: NO_METRIC,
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
  d: NO_METRIC,
  real: graphB,
  layouts: [L('square', 'square', 114, 114), L('tall', 'tall', 114, 176), L('wide', 'wide', 176, 114)],
}

export const BAR: Kind<MetricData> = {
  name: 'Bar',
  d: NO_METRIC,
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
