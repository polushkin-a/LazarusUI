// Flow nodes: a box laid out by flex instead of absolute coordinates. A layout builder can return a group (`k: 'g'`)
// whose children sit in its flow — a row, a column, wrapped, scrolling — the way a tile's own views would. Text,
// icons and vector drawings in a group take their size from their content or from their `css`. The renderer maps
// one node to one RN View / Text / Icon / Svg; colours are theme tokens written `var(--token)`, as everywhere in the
// engine. Pure data: the engine never measures anything; flex does, at draw time.
import type { FaderIn } from '../waveFader'
import type { Paint } from './nodes'

type Len = number | `${number}%` | 'auto'
/** The flex style of a node in a group: React Native's style keys (lengths in px or percent). */
export interface Css {
  position?: 'absolute' | 'relative'
  left?: Len
  top?: Len
  right?: Len
  bottom?: Len
  width?: Len
  height?: Len
  minWidth?: Len
  minHeight?: Len
  maxWidth?: Len
  maxHeight?: Len
  aspectRatio?: number
  flex?: number
  flexGrow?: number
  flexShrink?: number
  flexBasis?: Len
  alignSelf?: 'auto' | 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline'
  margin?: Len
  marginTop?: Len
  marginRight?: Len
  marginBottom?: Len
  marginLeft?: Len
  marginHorizontal?: Len
  marginVertical?: Len
  padding?: Len
  paddingTop?: Len
  paddingRight?: Len
  paddingBottom?: Len
  paddingLeft?: Len
  paddingHorizontal?: Len
  paddingVertical?: Len
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse'
  flexWrap?: 'wrap' | 'nowrap'
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline'
  alignContent?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'space-between' | 'space-around'
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly'
  gap?: number
  rowGap?: number
  columnGap?: number
  overflow?: 'hidden' | 'visible'
  backgroundColor?: Paint
  borderRadius?: number
  borderTopLeftRadius?: number
  borderTopRightRadius?: number
  borderBottomLeftRadius?: number
  borderBottomRightRadius?: number
  borderWidth?: number
  borderTopWidth?: number
  borderBottomWidth?: number
  borderLeftWidth?: number
  borderRightWidth?: number
  borderColor?: Paint
  borderStyle?: 'solid' | 'dashed' | 'dotted'
  opacity?: number
  zIndex?: number
  /** CSS filter (a faded game's desaturation; ignored where the platform has no filters). */
  filter?: string
  /** CSS box-shadow (rings); may hold `var(--token)`. */
  boxShadow?: string
  transform?: ({ rotate: string } | { scale: number } | { translateX: number } | { translateY: number })[]
  transformOrigin?: string
}

/** A text's look: the font (a FONT key, or a family name), its size, weight, colour, spacing (px) and line height (px). */
export interface Ink {
  ff?: string
  fs: number
  fw?: number
  c: Paint
  /** Letter spacing, px. */
  ls?: number
  /** Line height, px (unset: the font's own). */
  lh?: number
  ta?: 'left' | 'center' | 'right'
  op?: number
  /** Tabular figures. */
  tab?: boolean
  /** Upper-cased (a badge). */
  up?: boolean
  /** A shadow under the letters (a title over art): colour, blur radius, drop (px). */
  tsh?: [string, number, number]
}

/** What a node may animate: a spinner turning, a dot blinking, a soft pulse, a skeleton shimmering, an equaliser, a
 * loading placeholder breathing (opacity .45 ↔ 1, 1.4 s; it keeps breathing under Reduce Motion, as it says
 * "loading"), a status dot breathing the same way (`live`: "playing", "in game"; under Reduce Motion it rests lit). */
export type Anim = 'spin' | 'pulse' | 'blink' | 'shimmer' | 'eq' | 'skel' | 'live'

interface Flow {
  css?: Css
  anim?: Anim
  /** The animation starts this many ms late (staggered placeholders). */
  delay?: number
  /** A placeholder's full breath, ms (default 1400). */
  dur?: number
}
/** A box: its children in its flow. Top level, it sits at x / y / w / h of the tile and its `css` adds the rest. */
export interface GroupNode extends Flow {
  k: 'g'
  /** A touch zone: `tap:<id>` (a long press reports the same id as a hold), `fader:<id>` (dragged, 0–1 along it),
   * `seek:<id>` (a tap at a point along it). */
  hit?: string
  /** What a screen reader calls the zone. */
  lbl?: string
  /** A tap zone's style while pressed, or `spring`: it springs down to .9 and its corners square off (a bare one
   * dims) — the canon's transport buttons. */
  pr?: Css | 'spring'
  /** A scrolling group's content style. */
  scrollCss?: Css
  x: number
  y: number
  w: number
  h: number
  op: number
  kids: FlowNode[]
  /** It scrolls along this axis (a drag on the web). */
  scroll?: 'x' | 'y'
  /** A picture filling it (a URL / data URI). */
  img?: string
  /** `cover` (default) or `contain`. */
  fit?: 'cover' | 'contain'
  /** SVG markup drawn over its whole box (a face a plugin rendered). */
  xml?: string
  /** Its picture washed out (blurred to the song's colours). */
  wash?: boolean
  /** A column that follows a child: it keeps child `i` at `anchor` of the tile's height, gliding when `i` changes
   * (jumping on a new `key`), and a finger can drag it (it drifts back a moment later). `pad`: its bottom room. */
  follow?: { i: number; anchor: number; key: string; pad: number }
  /** It scrolls under a finger (and the PC wheel) along `axis`, rubber-banding at the ends: a list inside a tile
   * that the grid's page swipe mustn't take. `reset` changing scrolls it back; `end`: extra room after the content;
   * `fade`: the size of the fade on the edge it can still scroll towards (start, end). */
  drag?: { axis: 'x' | 'y'; reset?: string; end?: number; fade?: [number, number] }
  /** Its kids are pages one tile-width apart, `page` showing: a finger slides them (rubber-banding at the ends) and
   * turns a page on a flick or past 18 % of the width; the PC wheel turns them too. A turn reports `tap:page:<n>`;
   * `wait`: how long the host has to draw it (ms, default 500), else the strip slides back. */
  pager?: { page: number; count: number; wait?: number }
  /** A tap zone's press shows only after this many ms (a finger starting a swipe never lights it up). */
  pd?: number
  /** Inside a pressed tap zone: it springs down to this scale. */
  sink?: number
  /** Inside a pressed tap zone: its style. */
  prIn?: Css
  /** Inside a pressed tap zone: drawn over it (a cover's scrim with a play button). */
  pv?: FlowNode
  /** Where a `contain` picture sits in its box (web `object-position`, e.g. `left bottom`). */
  imgAt?: string
  /** Drawn instead of its picture when the picture fails to load. */
  imgAlt?: FlowNode[]
  /** A gradient filling it: the colours, from the start point to the end point (0–1 of the box). */
  grad?: { c: Paint[]; s?: [number, number]; e?: [number, number]; at?: number[] }
}
/** A text in a group: one RN Text, whole (`lc` lines, then an ellipsis), with inline spans after it. */
export interface FlowText extends Flow {
  k: 'x'
  txt: string
  ink: Ink
  /** Lines it may take before it ends in an ellipsis (unset: as many as it needs). */
  lc?: number
  /** Spans that follow in the same line box (a unit after a number). */
  sp?: { txt: string; ink: Partial<Ink> }[]
  /** Too long for its box: scrolls (or ends in an ellipsis with Scrolling text off). */
  mq?: boolean
}
/** An icon glyph (or a picture in its place). */
export interface FlowIcon extends Flow {
  k: 'ic'
  g: string
  z: number
  c: Paint
  src?: string
}
/** SVG elements: a path, a polyline, a circle, a line or a rect, by their own attributes. */
export interface SvgItem {
  /** An element, or `grad`: a linear gradient (its stops in `stops`) that a fill names as `url(#<its id>)`. */
  el: 'path' | 'polyline' | 'polygon' | 'circle' | 'line' | 'rect' | 'grad'
  a: Record<string, string | number>
  stops?: { offset: number; color: Paint; op?: number }[]
}
/** A vector drawing sized by its `css`, in its own viewBox. */
export interface FlowSvg extends Flow {
  k: 'sv'
  vb: string
  /** preserveAspectRatio ('none' stretches the drawing to the box). */
  par?: string
  items: SvgItem[]
}
/** A moving mark drawn by the renderer: the playing equaliser (three bars), the "starting…" spinner (a rounded square
 * that turns and breathes). */
export interface FlowPart extends Flow {
  k: 'pt'
  /** `wfader`: the Wave Link fader (`fd`), reporting its stepped values as `set` under `id`. */
  part: 'eq' | 'spinner' | 'wfader'
  c: Paint
  /** The spinner's side. */
  z?: number
  fd?: FaderIn
  id?: string
  locked?: boolean
  /** What a screen reader calls the fader (its channel). */
  lbl?: string
}
export type FlowNode = GroupNode | FlowText | FlowIcon | FlowSvg | FlowPart

type FlowOpts = Pick<Flow, 'anim' | 'delay' | 'dur'>
/** A group. */
export const G = (
  css: Css,
  kids: (FlowNode | null | false | undefined)[],
  o: Partial<Omit<GroupNode, 'k' | 'kids' | 'css'>> = {},
): GroupNode => ({
  k: 'g',
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  op: 1,
  css,
  kids: kids.filter((n): n is FlowNode => !!n),
  ...o,
})
/** The tile's root: a group filling the W×H box. */
export const root = (
  W: number,
  H: number,
  css: Css,
  kids: (FlowNode | null | false | undefined)[],
  o: Partial<Omit<GroupNode, 'k' | 'kids' | 'css'>> = {},
) => G(css, kids, { ...o, x: 0, y: 0, w: W, h: H })
/** A text. */
export const X = (
  txt: string | number,
  ink: Ink,
  o: { lc?: number; css?: Css; sp?: FlowText['sp']; mq?: boolean } & FlowOpts = {},
): FlowText => ({ k: 'x', txt: String(txt), ink, ...o })
/** An icon. */
export const IC = (g: string, z: number, c: Paint, o: { css?: Css; src?: string } & FlowOpts = {}): FlowIcon => ({
  k: 'ic',
  g,
  z,
  c,
  ...o,
})
/** A vector drawing. */
export const SV = (vb: string, css: Css, items: SvgItem[], o: { par?: string } & FlowOpts = {}): FlowSvg => ({
  k: 'sv',
  vb,
  css,
  items,
  ...o,
})
/** A moving mark (the equaliser, the spinner). */
export const PT = (part: FlowPart['part'], c: Paint, z?: number, o: Partial<FlowPart> = {}): FlowPart => ({
  k: 'pt',
  part,
  c,
  z,
  ...o,
})
/** A plain box (a bar, a dot, a spacer). */
export const BX = (css: Css, o: Partial<Omit<GroupNode, 'k' | 'kids' | 'css'>> = {}) => G(css, [], o)
