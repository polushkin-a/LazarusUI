'use client'
// Layout and typography primitives: View (any element with layout props, the DOM twin of RN's View), Stack (a flex
// container), Grid (a CSS grid) and Text (the type scale). Spacing numbers are pixels scaled by `--vsl-scale`; strings
// are any CSS value. View / Stack / Grid props are style shorthands (inline, like `style`); their defaults and Text's
// scale live in layout.css. Parts: .vsl-view · .vsl-stack[data-inline] · .vsl-grid ·
// .vsl-text[data-variant][data-color][data-mono] [data-truncate][data-clamp] · .vsl-divider[data-vertical]. Tokens:
// --vsl-divider (--vsl-outline).
import type { CSSProperties, ElementType, HTMLAttributes, ReactNode, Ref } from 'react'
import { fs, type NativeProps, rootProps, sc, type Size, type StyleProps, toCss } from '../system'
import './layout.css'

type Tag = keyof HTMLElementTagNameMap
/** A spacing value: a number is pixels × `--vsl-scale`, a string is any CSS length. */
const space = (v: Size | undefined) => (v == null ? undefined : typeof v === 'number' ? sc(v) : v)

/** Surface roles from the theme (or any CSS colour). */
export type Surface = 'bg' | 's1' | 's2' | 's3' | 'pc' | 'tc' | (string & {})
const SURF: Record<string, string> = {
  bg: 'var(--vsl-bg)',
  s1: 'var(--vsl-s1)',
  s2: 'var(--vsl-s2)',
  s3: 'var(--vsl-s3)',
  pc: 'var(--vsl-pc)',
  tc: 'var(--vsl-tc)',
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
  /** The browser's own tooltip. */
  title?: string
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
    s.borderRadius = typeof radius === 'number' ? `calc(${sc(radius)} * var(--vsl-radius-scale, 1))` : radius
  if (display) s.display = display
  return s
}

/** Any element with layout, spacing and surface props — the DOM twin of React Native's View. */
export function View({ as = 'div', padding, bg, color, radius, display, children, ...props }: ViewProps) {
  const { className, style, rest } = rootProps('vsl-view', props, boxStyle({ padding, bg, color, radius, display }))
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
  /** Gap between children: number (px × scale) or CSS. Default 8 (scaled). */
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
  direction,
  gap,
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
  const { className, style, rest } = rootProps('vsl-stack', props, {
    display,
    flexDirection: direction,
    gap: space(gap),
    alignItems: align,
    justifyContent: justify,
    flexWrap: wrap === true ? 'wrap' : wrap === false ? undefined : wrap,
    ...boxStyle({ padding, bg, color, radius }),
  })
  const El = as as ElementType
  return (
    <El data-inline={inline || undefined} {...rest} className={className} style={style}>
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
  gap,
  rowGap,
  columnGap,
  align,
  justify,
  as = 'div',
  padding,
  bg,
  color,
  radius,
  display,
  children,
  ...props
}: GridProps) {
  const cols =
    minColumnWidth != null
      ? `repeat(auto-fill, minmax(min(${toCss(minColumnWidth)}, 100%), 1fr))`
      : typeof columns === 'number'
        ? `repeat(${columns}, minmax(0, 1fr))`
        : columns
  const { className, style, rest } = rootProps('vsl-grid', props, {
    gridTemplateColumns: cols,
    gap: space(gap),
    rowGap: space(rowGap),
    columnGap: space(columnGap),
    alignItems: align,
    justifyItems: justify,
    ...boxStyle({ padding, bg, color, radius, display }),
  })
  const El = as as ElementType
  return (
    <El {...rest} className={className} style={style}>
      {children}
    </El>
  )
}

/** The type scale. The `…Num` variants and `code` are Geist Mono; the rest are UI text (Onest). */
export type TextVariant =
  | 'displayNum'
  | 'metricNum'
  | 'barNum'
  | 'microNum'
  | 'display'
  | 'headline'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'label'
  | 'tileLabel'
  | 'button'
  | 'caption'
  | 'overline'
  | 'code'
const TEXT_TAG: Record<TextVariant, Tag> = {
  displayNum: 'div',
  metricNum: 'span',
  barNum: 'span',
  microNum: 'span',
  display: 'h1',
  headline: 'h2',
  title: 'h3',
  subtitle: 'h4',
  body: 'p',
  label: 'span',
  tileLabel: 'span',
  button: 'span',
  caption: 'span',
  overline: 'span',
  code: 'code',
}
/** Text colour roles. */
export type TextColor = 'default' | 'muted' | 'primary' | 'tertiary' | 'ok' | 'warn' | 'crit' | (string & {})
const ROLES = new Set(['default', 'muted', 'primary', 'tertiary', 'ok', 'warn', 'crit'])

export interface TextProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>> {
  variant?: TextVariant
  /** Element override (default per variant: `p`, `h3`, `span`…). */
  as?: Tag
  /** Size override: number (px × scale × font-scale) or CSS (`'1.25rem'`, `'clamp(2rem, 5vw, 4rem)'`). */
  size?: Size
  weight?: CSSProperties['fontWeight']
  /** A colour role (`muted`, `primary`, `crit`…) or any CSS colour. */
  color?: TextColor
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
  color = 'default',
  mono,
  align,
  tracking,
  lineHeight,
  truncate,
  children,
  ...props
}: TextProps) {
  const clamp = typeof truncate === 'number' && truncate > 1
  const role = ROLES.has(color)
  // Overrides are style shorthands: they land inline, only when given.
  const over: CSSProperties = {
    fontSize: size == null ? undefined : typeof size === 'number' ? fs(size) : size,
    fontWeight: weight,
    letterSpacing: tracking,
    lineHeight,
    color: role ? undefined : color,
    textAlign: align,
    WebkitLineClamp: clamp ? (truncate as number) : undefined,
  }
  const { className, style, rest } = rootProps('vsl-text', props, over)
  const El = (as ?? TEXT_TAG[variant]) as ElementType
  return (
    <El
      data-variant={variant}
      data-color={role && color !== 'default' ? color : undefined}
      data-mono={mono == null ? undefined : String(mono)}
      data-truncate={truncate && !clamp ? '' : undefined}
      data-clamp={clamp ? '' : undefined}
      {...rest}
      className={className}
      style={style}
    >
      {children}
    </El>
  )
}

/** A thin rule between blocks. */
export function Divider({
  vertical,
  ...props
}: StyleProps & NativeProps<HTMLAttributes<HTMLHRElement>> & { vertical?: boolean }) {
  const { className, style, rest } = rootProps('vsl-divider', props)
  return (
    <hr
      aria-orientation={vertical ? 'vertical' : undefined}
      data-vertical={vertical || undefined}
      {...rest}
      className={className}
      style={style}
    />
  )
}
