'use client'
// v2 progress (canon: Ref - Components §24): a determinate / indeterminate bar, a skeleton block, a flowing wave
// line, and a loader that spins and morphs circle → diamond → star. Tokens: --lz-progress-width 240 · --lz-progress-height 6 · --lz-progress-color (--primary)
// · --lz-progress-track; --lz-skeleton-width / -height / -radius; --lz-wave-width 150 · --lz-wave-color;
// --lz-loader-size 20 · --lz-loader-color. Parts: .lz-progress · __fill · __indeterminate; .lz-skeleton;
// .lz-wave-progress · __wave · __line; .lz-loader[data-container] · __shape · __morph · __still.
import { clamp, LOADER_SHAPES, morphPath, wavePath } from '@lazarus-ui/core'
import type { HTMLAttributes, Ref } from 'react'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, sc, toCss } from '../system'
import './progress.css'

export interface ProgressProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** 0–1; leave out for an indeterminate bar. */
  value?: number
  /** Track width (px or CSS). Default 240, or the `--lz-progress-width` token. */
  width?: Size
  /** Track thickness (px or CSS). Default 6. */
  thickness?: Size
  /** Fill colour (any CSS colour). */
  color?: string
  /** Accessible name for screen readers. Default `'Progress'`; `aria-labelledby` wins when you pass it. */
  label?: string
  ref?: Ref<HTMLDivElement>
}
export function Progress({ value, width, thickness, color, label = 'Progress', ...props }: ProgressProps) {
  const vars: CSSVars = {
    '--lz-progress-width': toCss(width),
    '--lz-progress-height': toCss(thickness),
    '--lz-progress-color': color,
  }
  const { className, style, rest } = rootProps('lz-progress', props, vars)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value == null ? undefined : Math.round(value * 100)}
      {...rest}
      className={className}
      style={style}
    >
      {value == null ? (
        <div className="lz-progress__indeterminate" />
      ) : (
        <div className="lz-progress__fill" style={{ '--_pct': `${clamp(value * 100, 0, 100)}%` } as CSSVars} />
      )}
    </div>
  )
}

export interface SkeletonProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** px or CSS. Default `100%` (`--lz-skeleton-width`). In px, a flex row keeps it (no shrinking, at most 100%). */
  width?: Size
  /** px or CSS. Default 16 (`--lz-skeleton-height`). */
  height?: Size
  /** px or CSS (`'50%'` = a circle). Default 8 (`--lz-skeleton-radius`). */
  radius?: Size
  ref?: Ref<HTMLDivElement>
}
export function Skeleton({ width, height, radius, ...props }: SkeletonProps) {
  const vars: CSSVars = {
    '--lz-skeleton-width': toCss(width),
    '--lz-skeleton-height': toCss(height),
    '--lz-skeleton-radius': toCss(radius),
    // An absolute width is the shape (a 40×40 avatar circle): a flex row must not squeeze it into an oval. A
    // relative one (`100%`, `80%`) still shares the row.
    '--lz-skeleton-shrink': typeof width === 'number' || /^\d+(\.\d+)?px$/.test(width ?? '') ? 0 : undefined,
  }
  const { className, style, rest } = rootProps('lz-skeleton', props, vars)
  return <div aria-hidden {...rest} className={className} style={style} />
}

// A flowing wave line (28px period, drawn 1:1 so the wavelength reads gently) — used while streaming.
const WAVELEN = 476
const WAVE = wavePath(WAVELEN)
export interface WaveProgressProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** px or CSS. Default 150 (`--lz-wave-width`). */
  width?: Size
  /** Line colour (any CSS colour). Default `--primary` (`--lz-wave-color`). */
  color?: string
  /** Accessible name for screen readers. Default `'Loading'`. */
  label?: string
  ref?: Ref<HTMLDivElement>
}
export function WaveProgress({ width, color, label = 'Loading', ...props }: WaveProgressProps) {
  const vars: CSSVars = { '--lz-wave-width': toCss(width), '--lz-wave-color': color }
  const { className, style, rest } = rootProps('lz-wave-progress', props, vars)
  return (
    <div role="progressbar" aria-label={label} {...rest} className={className} style={style}>
      <svg className="lz-wave-progress__wave" viewBox={`0 0 ${WAVELEN} 10`} aria-hidden="true">
        <path className="lz-wave-progress__line" d={WAVE} />
      </svg>
    </div>
  )
}

// Loader — a shape that spins and morphs circle → diamond → star → circle (the Android expressive loading
// indicator). `container` sits it on a --pc tile. The morph is SMIL on the path's `d` (every shape has the same
// commands, see core `morphPath`), the spin a CSS rotation; with reduced motion a still circle shows instead.
const SHAPES = LOADER_SHAPES.map((s) => morphPath(s))
const MORPH = [...SHAPES, SHAPES[0]].join(';')
const EASE = '0.65 0 0.35 1'
export interface LoaderProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  /** Shape size (px or CSS; a number follows `--lz-scale`). Default 20 (`--lz-loader-size`). */
  size?: Size
  /** Sit it on a 44px --pc tile. */
  container?: boolean
  /** Shape colour (any CSS colour, `--lz-loader-color`). Default `--primary`, or `--on-pc` on the tile. */
  color?: string
  /** Accessible name. Default `Loading`. */
  label?: string
  ref?: Ref<HTMLSpanElement>
}
export function Loader({ size, container, color, label = 'Loading', ...props }: LoaderProps) {
  const vars: CSSVars = {
    '--lz-loader-size': typeof size === 'number' ? sc(size) : size,
    '--lz-loader-color': color,
  }
  const { className, style, rest } = rootProps('lz-loader', props, vars)
  const shape = (
    <svg className="lz-loader__shape" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path className="lz-loader__morph" d={SHAPES[0]}>
        <animate
          attributeName="d"
          dur="2.4s"
          repeatCount="indefinite"
          values={MORPH}
          keyTimes="0;0.3333;0.6667;1"
          calcMode="spline"
          keySplines={`${EASE};${EASE};${EASE}`}
        />
      </path>
      <path className="lz-loader__still" d={SHAPES[0]} />
    </svg>
  )
  return (
    <span
      role="status"
      aria-label={label}
      data-container={container || undefined}
      {...rest}
      className={className}
      style={style}
    >
      {shape}
    </span>
  )
}
