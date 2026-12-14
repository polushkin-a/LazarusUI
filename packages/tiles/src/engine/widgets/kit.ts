// Shared pieces of the widget kinds: the ported tiles that lay themselves out with flex (flow nodes) at any size.
import { level, RADII } from '@lazarus-ui/core'
import type { Kind, Layout, Shell } from '../tileSizing/kind'
import type { TileNode } from '../tileSizing/nodes'
import type { Ctx } from '../tileSizing/kind'
import type { TileText } from '../text'

/** A theme colour as the engine writes it: `onVar` → `var(--on-var)`. */
export const tok = (k: string) => `var(--${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)})`

/** The footprint the widgets read back from a box at the 74-px reference cell (90 px a step). */
export const cellsOf = (px: number) => Math.round((px + 16) / 90)

/** Every shape at any size: a widget kind draws whatever box it gets (it is never blocked). */
const ANY: Layout<never>[] = (['square', 'wide', 'strip', 'tall', 'column'] as const).map((shape) => ({
  id: 'flow',
  shape,
  W0: 1,
  H0: 1,
}))

/** A widget kind: one builder for every size, the classic tile radius, its own shell. */
export function widget<D>(
  name: string,
  d: D,
  build: (W: number, H: number, d: D, c: Ctx) => TileNode[],
  shell?: (d: D, W: number, H: number, tx: TileText) => Shell,
): Kind<D> {
  return {
    name,
    d,
    layouts: ANY as Layout<D>[],
    real: build,
    shell: (dd, W, H, tx) => ({ rad: RADII.widget, ...shell?.(dd, W, H, tx) }),
  }
}

/** A reading's alert level against its limits: 0 ok, 1 warn, 2 crit (no reading: 0). */
export const levelOf = (v: number | null, warn = Infinity, crit = Infinity) => (v === null ? 0 : level(v, warn, crit))
/** The colour of a level: --on (ok), --warn, --crit. */
export const levelInk = (l: number) => (l === 2 ? 'var(--crit)' : l === 1 ? 'var(--warn)' : 'var(--on)')
/** A level's fill (bars, arcs): --primary when ok. */
export const levelFill = (l: number) => (l === 2 ? 'var(--crit)' : l === 1 ? 'var(--warn)' : 'var(--primary)')

type Style = Record<string, unknown>
const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const
/** One style object with its padding / margin shorthands spelled out per side, a side's own key winning over its axis,
 * its axis over the shorthand (React Native's order within one object). */
function sides(o: Style): Style {
  const out: Style = {}
  for (const [k, v] of Object.entries(o)) {
    const m = k.match(/^(padding|margin)(Horizontal|Vertical)?$/)
    if (!m) out[k] = v
  }
  for (const p of ['padding', 'margin'] as const)
    for (const side of SIDES) {
      const axis = side === 'Top' || side === 'Bottom' ? 'Vertical' : 'Horizontal'
      const v = o[`${p}${side}`] ?? o[`${p}${axis}`] ?? o[p]
      if (v !== undefined) out[`${p}${side}`] = v
    }
  return out
}
/** Styles applied in order, as a style array is: a later one's padding / margin wins whatever form either takes. */
export const css = (...layers: Style[]) => Object.assign({}, ...layers.map(sides))

/** `padding: Npx` as a styled sheet spells it: four longhands (they win over an axis key in the same object). */
const pad = (n: number) => ({ paddingTop: n, paddingRight: n, paddingBottom: n, paddingLeft: n })
/** The classic column tile's own style (the old TileBase + TileCol in one sheet): padding 8, a centred column, gap 8. */
export const COL = css(
  {
    ...pad(10),
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    justifyContent: 'flex-start',
  },
  { flexDirection: 'column', ...pad(8), gap: 8 },
)
/** The classic row tile's own style (TileBase): padding 10, a centred row, gap 12. */
export const ROW = css({
  ...pad(10),
  paddingHorizontal: 14,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
  justifyContent: 'flex-start',
})
/** The classic label (13 / 600, full contrast; `bold` 700). */
export const label = (size = 13, c = 'var(--on)', bold = false) =>
  ({ ff: bold ? 'uiBold' : 'uiMed', fs: size, fw: bold ? 700 : 600, c }) as const
/** The classic unit (12 / 600). */
export const unitInk = (size = 12, c = 'var(--on-var)') => ({ ff: 'uiMed', fs: size, fw: 600, c }) as const
/** The classic mono value: 700, −6 % tracking, line height 1.05 × the size. */
export const mono = (size = 24, c = 'var(--on)', o: { lh?: number; ls?: number } = {}) =>
  ({ ff: 'monoBold', fw: 700, fs: size, lh: o.lh ?? size * 1.05, ls: (o.ls ?? -0.06) * size, c }) as const
/** A value as a whole number. */
export const whole = (v: number) => Math.round(v)
/** Where `v` sits on min…max, 0–1 (clamped; an empty scale reads 0). */
export const fraction = (v: number, min: number, max: number) =>
  max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0
