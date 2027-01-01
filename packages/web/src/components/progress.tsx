'use client'
// progress: a determinate / indeterminate bar, a skeleton block, a flowing wave
// line, and a loader that spins and morphs circle → diamond → star. Tokens: --vsl-progress-width 240 ·
// --vsl-progress-height 6 · --vsl-progress-color (--vsl-primary) · --vsl-progress-track; --vsl-skeleton-width /
// -height / -radius; --vsl-wave-width 150 · --vsl-wave-color; --vsl-loader-size 20 (26 on the tile) ·
// --vsl-loader-color. Parts: .vsl-progress · __fill · __indeterminate; .vsl-skeleton;
// .vsl-wave-progress · __wave · __line; .vsl-loader[data-container] · __shape · __morph · __still.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import { LOADER_SHAPES, morphPath, percent, wavePath } from '@unspoken/vessel-ui-core/internal'
import type { HTMLAttributes, Ref } from 'react'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, sc, toCss } from '../system'
import './progress.css'

export interface ProgressProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** 0–1; leave out for an indeterminate bar. */
  value?: number
  /** Track width (px or CSS). Default 240, or the `--vsl-progress-width` token. */
  width?: Size
  /** Track thickness (px or CSS). Default 6. */
  thickness?: Size
  /** Fill colour (any CSS colour). */
  color?: string
  /** Names it for screen readers. Default: `labels.progress.name` of the VesselProvider. */
  'aria-label'?: string
  ref?: Ref<HTMLDivElement>
}
export function Progress({ value, width, thickness, color, ...props }: ProgressProps) {
  const { name } = useLabels('progress')
  const pct = percent(value)
  const vars: CSSVars = {
    '--vsl-progress-width': toCss(width),
    '--vsl-progress-height': toCss(thickness),
    '--vsl-progress-color': color,
  }
  const { className, style, rest } = rootProps('vsl-progress', props, vars)
  return (
    <div
      role="progressbar"
      aria-label={name}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct === undefined ? undefined : Math.round(pct)}
      {...rest}
      className={className}
      style={style}
    >
      {pct === undefined ? (
        <div className="vsl-progress__indeterminate" />
      ) : (
        <div className="vsl-progress__fill" style={{ '--_pct': `${pct}%` } as CSSVars} />
      )}
    </div>
  )
}

export interface SkeletonProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** px or CSS. Default `100%` (`--vsl-skeleton-width`). In px, a flex row keeps it (no shrinking, at most 100%). */
  width?: Size
  /** px or CSS. Default 16 (`--vsl-skeleton-height`). */
  height?: Size
  /** px or CSS (`'50%'` = a circle). Default 8 (`--vsl-skeleton-radius`). */
  radius?: Size
  ref?: Ref<HTMLDivElement>
}
export function Skeleton({ width, height, radius, ...props }: SkeletonProps) {
  const vars: CSSVars = {
    '--vsl-skeleton-width': toCss(width),
    '--vsl-skeleton-height': toCss(height),
    '--vsl-skeleton-radius': toCss(radius),
    // An absolute width is the shape (a 40×40 avatar circle): a flex row must not squeeze it into an oval. A
    // relative one (`100%`, `80%`) still shares the row.
    '--vsl-skeleton-shrink': typeof width === 'number' || /^\d+(\.\d+)?px$/.test(width ?? '') ? 0 : undefined,
  }
  const { className, style, rest } = rootProps('vsl-skeleton', props, vars)
  return <div aria-hidden {...rest} className={className} style={style} />
}

// A flowing wave line (28px period, drawn 1:1 so the wavelength reads gently) — used while streaming.
const WAVELEN = 476
const WAVE = wavePath(WAVELEN)
export interface WaveProgressProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** px or CSS. Default 150 (`--vsl-wave-width`). */
  width?: Size
  /** Line colour (any CSS colour). Default `--vsl-primary` (`--vsl-wave-color`). */
  color?: string
  /** Names it for screen readers. Default: `labels.loader.name` of the VesselProvider. */
  'aria-label'?: string
  ref?: Ref<HTMLDivElement>
}
export function WaveProgress({ width, color, ...props }: WaveProgressProps) {
  const { name } = useLabels('loader')
  const vars: CSSVars = { '--vsl-wave-width': toCss(width), '--vsl-wave-color': color }
  const { className, style, rest } = rootProps('vsl-wave-progress', props, vars)
  return (
    <div role="progressbar" aria-label={name} {...rest} className={className} style={style}>
      <svg className="vsl-wave-progress__wave" viewBox={`0 0 ${WAVELEN} 10`} aria-hidden="true">
        <path className="vsl-wave-progress__line" d={WAVE} />
      </svg>
    </div>
  )
}

// Loader — a shape that spins and morphs circle → diamond → star → circle (the Android expressive loading
// indicator). `container` sits it on a --vsl-pc tile. The morph is SMIL on the path's `d` (every shape has the same
// commands, see core `morphPath`), the spin a CSS rotation; with reduced motion a still circle shows instead.
const SHAPES = LOADER_SHAPES.map((s) => morphPath(s))
const MORPH = [...SHAPES, SHAPES[0]].join(';')
const EASE = '0.65 0 0.35 1'
export interface LoaderProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  /** Shape size (px or CSS; a number follows `--vsl-scale`). Default 20, or 26 on the tile (`--vsl-loader-size`). */
  size?: Size
  /** Sit it on a 44px --vsl-pc tile. */
  container?: boolean
  /** Shape colour (any CSS colour, `--vsl-loader-color`). Default `--vsl-primary`. */
  color?: string
  /** Names it for screen readers. Default: `labels.loader.name` of the VesselProvider. */
  'aria-label'?: string
  ref?: Ref<HTMLSpanElement>
}
export function Loader({ size, container, color, ...props }: LoaderProps) {
  const { name } = useLabels('loader')
  const vars: CSSVars = {
    '--vsl-loader-size': typeof size === 'number' ? sc(size) : size,
    '--vsl-loader-color': color,
  }
  const { className, style, rest } = rootProps('vsl-loader', props, vars)
  const shape = (
    <svg className="vsl-loader__shape" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path className="vsl-loader__morph" d={SHAPES[0]}>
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
      <path className="vsl-loader__still" d={SHAPES[0]} />
    </svg>
  )
  return (
    <span
      role="status"
      aria-label={name}
      data-container={container || undefined}
      {...rest}
      className={className}
      style={style}
    >
      {shape}
    </span>
  )
}
