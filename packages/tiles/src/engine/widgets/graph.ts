// The graph (canon isGraph): the label and value on top; a thin trace between faint top / bottom gridlines with the
// domain's bounds as Y labels; an optional dashed budget line; the sub labels (avg / max) under it, with the unit from
// four cells wide. Strokes don't scale with the tile.
import { G, root, SV, type SvgItem, X } from '../tileSizing/flow'
import type { Paint, TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { cellsOf, label, mono, ROW, unitInk, widget } from './kit'

export interface GraphData {
  label: string
  value: number | null
  history: number[]
  chartType?: 'line' | 'area'
  strokeColor?: Paint
  unit?: string
  budgetVal?: number
  digits?: number
  subLabels?: { label: string; value: string | number | null }[]
  /** A fixed value axis [min, max] (0–100 %) instead of fitting the data. */
  range?: [number, number]
}

const VW = 100
const VH = 32
/** The left gutter the Y labels sit in. */
const GUTTER = 24

/** The chart's value domain: 15 % headroom over the max and under the min, outward whatever their sign (below zero a
 * reading grows by shrinking). With a budget it starts at 0 and leaves the budget at ~70 % height, so the frame-time
 * budget reads the same everywhere. */
export function domain(data: number[], budget?: number, range?: [number, number]): [number, number] {
  if (range && range[1] > range[0]) return range
  if (budget !== undefined) return [0, Math.max(Math.max(...data) * 1.15, budget * 1.44)]
  const max = Math.max(...data)
  const min = Math.min(...data)
  const hi = max * (max < 0 ? 0.85 : 1.15)
  const lo = min * (min < 0 ? 1.15 : 0.85)
  return [lo, hi > lo ? hi : lo + 1]
}
const yOf = (v: number, [lo, hi]: [number, number]) => VH - ((v - lo) / (hi - lo)) * VH
/** An axis figure: the value's own precision, trailing zeros dropped ("24", "16.7"). */
const axis = (v: number, digits: number) => String(Number(v.toFixed(digits)))
/** A series as polyline points over the domain. */
export function polyPoints(data: number[], dom: [number, number]): string {
  if (data.length < 2) return ''
  return data.map((v, i) => `${((i / (data.length - 1)) * VW).toFixed(1)},${yOf(v, dom).toFixed(1)}`).join(' ')
}

export function graphNodes(W: number, H: number, d: GraphData, tx: TileText): TileNode[] {
  const { history, chartType = 'area', unit = '', budgetVal, digits = 0, subLabels = [], range } = d
  const stroke = d.strokeColor ?? 'var(--primary)'
  const has = history.length > 1
  const dom = has ? domain(history, budgetVal, range) : (range ?? ([0, 1] as [number, number]))
  const pts = polyPoints(history, dom)
  const compact = !(H > 100)
  const wide = cellsOf(W) >= 4
  const budgetPct = budgetVal !== undefined && has ? (yOf(budgetVal, dom) / VH) * 100 : null
  const areaPath =
    chartType === 'area' && pts
      ? `M${pts.split(' ')[0]} ${pts
          .split(' ')
          .slice(1)
          .map((q) => `L${q}`)
          .join(' ')} L${VW},${VH} L0,${VH} Z`
      : ''
  const display = d.value === null ? tx.noValue : d.value.toFixed(digits)
  const ns = { vectorEffect: 'non-scaling-stroke' }
  const line = (y: number, c: Paint, o: object = {}): SvgItem => ({
    el: 'line',
    a: { x1: 0, y1: y, x2: VW, y2: y, stroke: c, strokeWidth: 1, ...ns, ...o },
  })
  const yl = (txt: string, c: Paint, css: object, bold = false) =>
    X(
      txt,
      { ff: 'monoBold', fs: 10, lh: 10, fw: bold ? 700 : 600, c },
      { css: { position: 'absolute', left: 0, ...css } },
    )
  return [
    root(
      W,
      H,
      {
        ...ROW,
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'space-between',
        gap: 0,
      },
      [
        G({ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }, [
          X(d.label, label(14, 'var(--on)', true), { lc: 1, css: { flexShrink: 1 } }),
          G({ flexDirection: 'row', alignItems: 'baseline' }, [
            X(display, mono(24)),
            unit ? X(unit, { ...unitInk(12), ff: 'monoBold', ls: 0 }, { css: { marginLeft: 4 } }) : null,
          ]),
        ]),
        G({ flex: 1, marginTop: 8, marginBottom: 6, minHeight: 0 }, [
          pts
            ? SV(
                `0 0 ${VW} ${VH}`,
                {
                  position: 'absolute',
                  left: GUTTER,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  overflow: 'visible',
                  width: '100%',
                  height: '100%',
                },
                [
                  ...(areaPath
                    ? [
                        {
                          el: 'grad' as const,
                          a: { id: 'area', x1: '0', y1: '0', x2: '0', y2: '1' },
                          stops: [
                            { offset: 0, color: stroke, op: 0.28 },
                            { offset: 1, color: stroke, op: 0.01 },
                          ],
                        },
                        { el: 'path' as const, a: { d: areaPath, fill: 'url(#area)' } },
                      ]
                    : []),
                  line(0, 'var(--outline)'),
                  line(VH, 'var(--outline)'),
                  ...(budgetPct !== null
                    ? [line(yOf(budgetVal as number, dom), 'var(--warn)', { strokeDasharray: '3 4' })]
                    : []),
                  {
                    el: 'polyline',
                    a: { points: pts, fill: 'none', stroke, strokeWidth: 2, strokeLinejoin: 'round', ...ns },
                  },
                ],
                { par: 'none' },
              )
            : null,
          has && !compact
            ? G({ position: 'absolute', left: 0, top: 0, bottom: 0, width: GUTTER - 4 }, [
                yl(axis(dom[1], digits), 'var(--on-var)', { top: -5 }),
                budgetPct !== null
                  ? yl(axis(budgetVal as number, 1), 'var(--warn)', { top: `${budgetPct}%`, marginTop: -5 }, true)
                  : null,
                yl(axis(dom[0], digits), 'var(--on-var)', { bottom: -5 }),
              ])
            : null,
        ]),
        subLabels.length
          ? G(
              { flexDirection: 'row', justifyContent: 'space-between' },
              subLabels.map((s) =>
                X(
                  `${s.label} ${s.value === null ? tx.noValue : s.value}${wide && unit && s.value !== null ? ` ${unit}` : ''}`,
                  { ff: 'monoBold', fs: 12, fw: 600, c: 'var(--on-var)' },
                ),
              ),
            )
          : null,
      ],
    ),
  ]
}

export const GRAPH_TILE = widget<GraphData>('Graph', { label: '', value: 0, history: [] }, (W, H, d, c) =>
  graphNodes(W, H, d, c.tx),
)
