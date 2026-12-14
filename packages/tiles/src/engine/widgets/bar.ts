// Bar and vertical bar (canon isBar / isTBar / isVbar). The fill is --primary when ok (not the green status); the value
// turns warn / crit only past its limits.
import { BX, G, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { COL, cellsOf, css, fraction, label, levelFill, levelInk, levelOf, mono, unitInk, whole, widget } from './kit'

export interface BarData {
  label: string
  value: number | null
  max?: number
  /** The empty end of the track (default 0). */
  min?: number
  warn?: number
  crit?: number
  unit?: string
  /** A detent: true = at 90 % (load / usage), a number = at that value. */
  mark?: boolean | number
}

/** Where a bar's detent sits, in % of the track — null for none. */
export function markAt(mark: boolean | number | undefined, max: number, min = 0): number | null {
  if (mark === true) return 90
  if (typeof mark !== 'number' || !(max > min)) return null
  return fraction(mark, min, max) * 100
}

/** The reading's colours, fill share and text. */
function read(d: BarData, tx: TileText) {
  const { value, max = 100, min = 0, warn = 90, crit = Infinity } = d
  const lv = levelOf(value, warn, crit)
  return {
    lv,
    valueC: value === null || lv === 0 ? 'var(--on)' : levelInk(lv),
    fillC: value === null ? 'var(--track)' : levelFill(lv),
    pct: value === null ? 0 : fraction(value, min, max),
    display: value === null ? tx.noValue : String(whole(value)),
    markPct: markAt(d.mark, max, min),
  }
}

/** The 8-px inline track with its fill and notch. */
const track = (pct: number, fillC: string, markPct: number | null) =>
  G({ width: '100%', height: 8, borderRadius: 4, backgroundColor: 'var(--track)' }, [
    BX({
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: `${pct * 100}%`,
      borderRadius: 4,
      backgroundColor: fillC,
    }),
    markPct !== null
      ? BX({
          position: 'absolute',
          left: `${markPct}%`,
          top: -3,
          bottom: -3,
          width: 2,
          borderRadius: 1,
          backgroundColor: 'var(--on)',
          opacity: 0.45,
          transform: [{ translateX: -1 }],
        })
      : null,
  ])

export function barNodes(W: number, H: number, d: BarData, tx: TileText): TileNode[] {
  const { valueC, fillC, pct, display, markPct } = read(d, tx)
  const unit = d.unit ?? '%'
  const cw = cellsOf(W)
  const ch = cellsOf(H)
  const val = (fs: number, u: string, o: { css?: object } = {}) =>
    X(display, mono(fs, valueC), {
      lc: 1,
      css: o.css,
      sp: u ? [{ txt: u, ink: unitInk(Math.round(fs * 0.55)) }] : undefined,
    })

  // One column (1×2–1×4): the inline bar turned a quarter anticlockwise — the label reads upward, the fill grows from
  // the bottom — with only the value turned back upright at the end of the label row. Sized across the column.
  if (cw === 1 && H > W * 1.5) {
    const L = H
    const S = W
    const across = S - 20 - 7 - 8
    const chars = display.length * 0.6 + (unit ? unit.length * 0.6 * 0.55 : 0)
    const sfs = Math.max(11, Math.min(26, Math.floor(across / chars)))
    return [
      root(W, H, css(COL, { padding: 0 }), [
        G(
          {
            position: 'absolute',
            left: (S - L) / 2,
            top: (L - S) / 2,
            width: L,
            height: S,
            paddingHorizontal: 14,
            paddingVertical: 10,
            justifyContent: 'center',
            gap: 7,
            transform: [{ rotate: '-90deg' }],
          },
          [
            G({ width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, [
              X(d.label, label(), { lc: 1, css: { flexShrink: 1 } }),
              val(sfs, unit, { css: { transform: [{ rotate: '90deg' }] } }),
            ]),
            track(pct, fillC, markPct),
          ],
        ),
      ]),
    ]
  }

  if (ch >= 2) {
    const uRaw = unit
    // A long unit ("/ 16 GB") drops off the big value and moves to the sub line.
    const long = uRaw.includes('/') || uRaw.trim().length > 3
    const uu = long ? '' : uRaw
    const lw = d.label.length * 9.8 + 8
    // Sized for the widest value the bar can show (its max): else the layout flips as the reading gains a digit.
    const digits = Math.max(display.length, String(whole(d.max ?? 100)).length)
    const vch = digits * 0.56 + uu.length * 0.55 * 0.62 + 0.1
    const inl = Math.floor((W - 36 - lw - 8) / vch)
    const stack = inl < 30
    const tvfs = stack ? Math.max(22, Math.min(40, Math.floor((W - 36) / vch))) : Math.min(40, inl)
    const sub = long
      ? tx.barOf(display, uRaw.replace('/', '').trim())
      : d.mark === true
        ? tx.barMark90
        : typeof d.mark === 'number'
          ? tx.barMarkAt(String(whole(d.mark)))
          : ''
    return [
      root(
        W,
        H,
        css(COL, {
          paddingHorizontal: 18,
          paddingVertical: 0,
          justifyContent: 'center',
          alignItems: 'stretch',
          gap: 10,
        }),
        [
          G(
            {
              flexDirection: stack ? 'column' : 'row',
              justifyContent: 'space-between',
              alignItems: stack ? 'stretch' : 'baseline',
              gap: stack ? 4 : 8,
            },
            [
              X(d.label, label(17), { lc: 1, css: { flexShrink: 1 } }),
              val(tvfs, uu, { css: stack ? { alignSelf: 'flex-end' } : undefined }),
            ],
          ),
          G({ width: '100%', height: 16, flexDirection: 'row', position: 'relative' }, [
            BX({
              width: `${pct * 100}%`,
              borderTopLeftRadius: 8,
              borderBottomLeftRadius: 8,
              borderTopRightRadius: 3,
              borderBottomRightRadius: 3,
              backgroundColor: fillC,
            }),
            BX({
              flex: 1,
              marginLeft: 3,
              borderTopLeftRadius: 3,
              borderBottomLeftRadius: 3,
              borderTopRightRadius: 8,
              borderBottomRightRadius: 8,
              backgroundColor: 'var(--track)',
            }),
            markPct !== null
              ? BX({
                  position: 'absolute',
                  left: `${markPct}%`,
                  top: -4,
                  bottom: -4,
                  width: 3,
                  borderRadius: 2,
                  opacity: 0.7,
                  backgroundColor: 'var(--on-var)',
                })
              : null,
          ]),
          sub ? X(sub, { ...label(13, 'var(--on-var)'), fw: 500 }, { lc: 1 }) : null,
        ],
      ),
    ]
  }

  const vfs = cw >= 3 ? 30 : 26
  return [
    root(W, H, css(COL, { paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center', gap: 7 }), [
      G({ width: '100%', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 }, [
        X(d.label, label(), { lc: 1, css: { flexShrink: 1, maxWidth: '100%' } }),
        val(vfs, unit),
      ]),
      track(pct, fillC, markPct),
    ]),
  ]
}

/** The vertical bar (canon isVbar): the label on top, a 22-px rounded column filling bottom-up, the value, the unit. */
export function vbarNodes(W: number, H: number, d: BarData, tx: TileText): TileNode[] {
  const { valueC, fillC, pct, display, markPct } = read(d, tx)
  const unit = d.unit ?? '%'
  return [
    root(
      W,
      H,
      {
        ...COL,
        paddingHorizontal: 0,
        paddingTop: 12,
        paddingBottom: 10,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      },
      [
        X(d.label, { ...label(12, 'var(--on)', true), ta: 'center' }, { lc: 2, css: { paddingHorizontal: 4 } }),
        G({ flex: 1, width: 22, borderRadius: 11, backgroundColor: 'var(--track)' }, [
          BX({
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: `${pct * 100}%`,
            borderRadius: 11,
            backgroundColor: fillC,
          }),
          markPct !== null
            ? BX({
                position: 'absolute',
                left: -2,
                right: -2,
                bottom: `${markPct}%`,
                height: 2,
                backgroundColor: 'var(--on)',
                opacity: 0x73 / 255,
              })
            : null,
        ]),
        X(display, mono(20, valueC, { lh: 20 })),
        unit ? X(unit, unitInk(11), { css: { marginTop: -5 } }) : null,
      ],
    ),
  ]
}

const SAMPLE: BarData = { label: '', value: 0 }
const shell = (d: BarData) =>
  levelOf(d.value, d.warn ?? 90, d.crit ?? Infinity) === 2 ? { tint: 'var(--crit-c)' } : {}
export const BAR_TILE = widget<BarData>('Bar', SAMPLE, (W, H, d, c) => barNodes(W, H, d, c.tx), shell)
export const VBAR_TILE = widget<BarData>('Vertical bar', SAMPLE, (W, H, d, c) => vbarNodes(W, H, d, c.tx), shell)
