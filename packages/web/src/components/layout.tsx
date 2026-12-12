// Layout and typography primitives: View (any element with layout props, the DOM twin of RN's View), Stack (a flex container), Grid (a CSS grid)
// and Text (the type scale). Spacing numbers are pixels scaled by `--lz-scale`; strings are any CSS value.
import type { CSSProperties, ElementType, HTMLAttributes, ReactNode, Ref } from 'react'
import { fs, type NativeProps, rootProps, sc, type Size, type StyleProps, toCss } from '../system'

type Tag = keyof HTMLElementTagNameMap
/** A spacing value: a number is pixels × `--lz-scale`, a string is any CSS length. */
const space = (v: Size | undefined) => (v == null ? undefined : typeof v === 'number' ? sc(v) : v)

/** Surface roles from the theme (or any CSS colour). */
export type Surface = 'bg' | 's1' | 's2' | 's3' | 'pc' | 'tc' | (string & {})
const SURF: Record<string, string> = {
  bg: 'var(--bg)',
  s1: 'var(--s1)',
  s2: 'var(--s2)',
  s3: 'var(--s3)',
  pc: 'var(--pc)',
  tc: 'var(--tc)',
}

export interface ViewProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>> {
  /** The element to render (default `div`). */
  as?: Tag
  /** Inner spacing: number (px × scale) or CSS (`'1rem 2rem'`). */
  padding?: Size
  /** Background: a surface role (`s1`, `s2`, `pc`…) or any CSS colour. */
  bg?: Surface
  /** Text colour (any CSS colour or `var(--…)`). */
  color?: string
  /** Corner radius: number (px × scale × radius-scale) or CSS. */
  radius?: Size
  /** `display` override. */
  display?: CSSProperties['display']
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

function boxStyle({
  padding,
  bg,
  color,
  radius,
  display,
}: Pick<ViewProps, 'padding' | 'bg' | 'color' | 'radius' | 'display'>) {
  const s: CSSProperties = {}
  if (padding != null) s.padding = space(padding)
  if (bg) s.background = SURF[bg] ?? bg
  if (color) s.color = color
  if (radius != null)
    s.borderRadius = typeof radius === 'number' ? `calc(${sc(radius)} * var(--lz-radius-scale, 1))` : radius
  if (display) s.display = display
  return s
}

/** Any element with layout, spacing and surface props — the DOM twin of React Native's View. */
export function View({ as = 'div', padding, bg, color, radius, display, children, ...props }: ViewProps) {
  const { className, style, rest } = rootProps('lz-View', props, boxStyle({ padding, bg, color, radius, display }))
  const El = as as ElementType
  return (
    <El {...rest} className={className} style={style}>
      {children}
    </El>
  )
}

export interface StackProps extends ViewProps {
  /** `column` (default) or `row`; `row-reverse` / `column-reverse` too. */
  direction?: CSSProperties['flexDirection']
  /** Gap between children: number (px × scale) or CSS. Default 8. */
  gap?: Size
  /** `align-items`. */
  align?: CSSProperties['alignItems']
  /** `justify-content`. */
  justify?: CSSProperties['justifyContent']
  /** Wrap children onto new lines. */
  wrap?: boolean | CSSProperties['flexWrap']
  /** `inline-flex` instead of `flex`. */
  inline?: boolean
}

/** A flex container: `direction`, `gap`, `align`, `justify`, `wrap`. */
export function Stack({
  direction = 'column',
  gap = 8,
  align,
  justify,
  wrap,
  inline,
  as = 'div',
  padding,
  bg,
  color,
  radius,
  display,
  children,
  ...props
}: StackProps) {
  const { className, style, rest } = rootProps('lz-Stack', props, {
    display: display ?? (inline ? 'inline-flex' : 'flex'),
    flexDirection: direction,
    gap: space(gap),
    alignItems: align,
    justifyContent: justify,
    flexWrap: wrap === true ? 'wrap' : wrap === false ? undefined : wrap,
    ...boxStyle({ padding, bg, color, radius }),
  })
  const El = as as ElementType
  return (
    <El {...rest} className={className} style={style}>
      {children}
    </El>
  )
}

/** A horizontal Stack (`direction="row"`, centred). */
export function Row(props: StackProps) {
  return <Stack direction="row" align="center" {...props} />
}

export interface GridProps extends ViewProps {
  /** A count (equal columns), or any `grid-template-columns` value (`'200px 1fr'`). */
  columns?: number | string
  /** Responsive: as many columns of at least this width as fit (`repeat(auto-fill, minmax(min, 1fr))`). */
  minColumnWidth?: Size
  gap?: Size
  rowGap?: Size
  columnGap?: Size
  align?: CSSProperties['alignItems']
  justify?: CSSProperties['justifyItems']
}

/** A CSS grid: fixed `columns`, or auto-fitting ones with `minColumnWidth`. */
export function Grid({
  columns,
  minColumnWidth,
  gap = 8,
  rowGap,
  columnGap,
  align,
  justify,
  as = 'div',
  padding,
  bg,
  color,
  radius,
  children,
  ...props
}: GridProps) {
  const cols =
    minColumnWidth != null
      ? `repeat(auto-fill, minmax(min(${toCss(minColumnWidth)}, 100%), 1fr))`
      : typeof columns === 'number'
        ? `repeat(${columns}, minmax(0, 1fr))`
        : columns
  const { className, style, rest } = rootProps('lz-Grid', props, {
    display: 'grid',
    gridTemplateColumns: cols,
    gap: space(gap),
    rowGap: space(rowGap),
    columnGap: space(columnGap),
    alignItems: align,
    justifyItems: justify,
    ...boxStyle({ padding, bg, color, radius }),
  })
  const El = as as ElementType
  return (
    <El {...rest} className={className} style={style}>
      {children}
    </El>
  )
}

/** The type scale. `display` / `value` / `metric` are mono read-outs (Geist Mono); the rest are UI text (Onest). */
export type TextVariant =
  | 'display'
  | 'value'
  | 'metric'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'label'
  | 'caption'
  | 'overline'
  | 'code'
const VARIANT: Record<
  TextVariant,
  { size: number; weight: number; mono?: boolean; track?: string; upper?: boolean; lh?: number }
> = {
  display: { size: 58, weight: 800, mono: true, track: '-0.03em', lh: 1 },
  value: { size: 26, weight: 800, mono: true, track: '-0.01em', lh: 1.1 },
  metric: { size: 20, weight: 700, mono: true, lh: 1.2 },
  title: { size: 20, weight: 800, track: '-0.02em', lh: 1.25 },
  subtitle: { size: 16, weight: 700, lh: 1.35 },
  body: { size: 14, weight: 400, lh: 1.5 },
  label: { size: 13.5, weight: 600, lh: 1.35 },
  caption: { size: 12, weight: 400, lh: 1.4 },
  overline: { size: 10, weight: 700, track: '0.18em', upper: true, lh: 1.3 },
  code: { size: 13, weight: 500, mono: true, lh: 1.45 },
}
const TEXT_TAG: Record<TextVariant, Tag> = {
  display: 'div',
  value: 'span',
  metric: 'span',
  title: 'h3',
  subtitle: 'h4',
  body: 'p',
  label: 'span',
  caption: 'span',
  overline: 'span',
  code: 'code',
}
/** Text colour roles. */
export type TextTone = 'default' | 'muted' | 'primary' | 'tertiary' | 'ok' | 'warn' | 'crit' | (string & {})
const TONE: Record<string, string> = {
  default: 'var(--on)',
  muted: 'var(--on-var)',
  primary: 'var(--primary)',
  tertiary: 'var(--tertiary)',
  ok: 'var(--ok)',
  warn: 'var(--warn)',
  crit: 'var(--crit)',
}

export interface TextProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>> {
  variant?: TextVariant
  /** Element override (default per variant: `p`, `h3`, `span`…). */
  as?: Tag
  /** Size override: number (px × scale × font-scale) or CSS (`'1.25rem'`, `'clamp(2rem, 5vw, 4rem)'`). */
  size?: Size
  weight?: CSSProperties['fontWeight']
  /** A colour role (`muted`, `primary`, `crit`…) or any CSS colour. */
  tone?: TextTone
  /** Force the mono / UI face. */
  mono?: boolean
  align?: CSSProperties['textAlign']
  /** Letter-spacing override. */
  tracking?: string
  lineHeight?: CSSProperties['lineHeight']
  /** One line with an ellipsis (`true`), or clamp to N lines. */
  truncate?: boolean | number
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

/** Typography on the theme's type scale. Everything is overridable per instance. */
export function Text({
  variant = 'body',
  as,
  size,
  weight,
  tone = 'default',
  mono,
  align,
  tracking,
  lineHeight,
  truncate,
  children,
  ...props
}: TextProps) {
  const v = VARIANT[variant]
  const clamp = typeof truncate === 'number' && truncate > 1
  const base: CSSProperties = {
    margin: 0,
    fontFamily: (mono ?? v.mono) ? 'var(--font-mono)' : 'var(--font-ui)',
    fontSize: size == null ? fs(v.size) : typeof size === 'number' ? fs(size) : size,
    fontWeight: weight ?? v.weight,
    letterSpacing: tracking ?? v.track,
    lineHeight: lineHeight ?? v.lh,
    textTransform: v.upper ? 'uppercase' : undefined,
    color: TONE[tone] ?? tone,
    textAlign: align,
    ...(truncate && !clamp
      ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }
      : null),
    ...(clamp
      ? { display: '-webkit-box', WebkitLineClamp: truncate as number, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
      : null),
  }
  const { className, style, rest } = rootProps(`lz-Text lz-Text--${variant}`, props, base)
  const El = (as ?? TEXT_TAG[variant]) as ElementType
  return (
    <El {...rest} className={className} style={style}>
      {children}
    </El>
  )
}

/** A thin rule between blocks. */
export function Divider({
  vertical,
  margin,
  ...props
}: StyleProps & NativeProps<HTMLAttributes<HTMLHRElement>> & { vertical?: boolean }) {
  const { className, style, rest } = rootProps(
    'lz-Divider',
    { ...props, margin },
    {
      border: 'none',
      background: 'var(--lz-divider, var(--outline))',
      flex: 'none',
      alignSelf: 'stretch',
      ...(vertical ? { width: 1, margin: `0 ${sc(4)}` } : { height: 1, margin: `${sc(4)} 0` }),
    },
  )
  return <hr aria-orientation={vertical ? 'vertical' : undefined} {...rest} className={className} style={style} />
}
