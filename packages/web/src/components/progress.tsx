// v2 progress (canon: Ref - Components §24): a determinate / indeterminate bar, a skeleton block, a flowing wave
// line, and a morphing loader. Tokens: --lz-progress-height 6 · --lz-progress-color (--primary) · --lz-progress-track.
import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import styled from 'styled-components'
import { type NativeProps, rootProps, rtok, sc, type Size, type StyleProps, tok, toCss } from '../system'

// ── Progress: a determinate/indeterminate bar, a spinner, and a skeleton block. ──
const BarTrack = styled.div<{ $w: string }>`
  width: ${(p) => p.$w};
  max-width: 100%;
  height: ${tok('progress-height', 6)};
  border-radius: 999px;
  background: var(--lz-progress-track, var(--track));
  overflow: hidden;
  position: relative;
`
const BarFill = styled.div<{ $pct: number }>`
  height: 100%;
  width: ${(p) => p.$pct}%;
  border-radius: inherit;
  background: var(--lz-progress-color, var(--primary));
  transition: width 0.3s var(--fx, ease);
`
const BarIndet = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 35%;
  border-radius: inherit;
  background: var(--lz-progress-color, var(--primary));
  animation: lzIndet 1.3s ease-in-out infinite;
`
export interface ProgressProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** 0–1; leave out for an indeterminate bar. */
  value?: number
  /** Track width (px or CSS). Default 240. */
  width?: Size
  /** Track thickness (px or CSS). Default 6. */
  thickness?: Size
  /** Fill colour (any CSS colour). */
  color?: string
  /** Accessible name for screen readers. Default `'Progress'`; `aria-labelledby` wins when you pass it. */
  label?: string
  ref?: Ref<HTMLDivElement>
}
export function Progress({ value, width = 240, thickness, color, label = 'Progress', ...props }: ProgressProps) {
  const { className, style, rest } = rootProps('lz-Progress', props, {
    ...(thickness != null ? { height: toCss(thickness) } : null),
    ...(color ? ({ '--lz-progress-color': color } as CSSProperties) : null),
  })
  return (
    <BarTrack
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value == null ? undefined : Math.round(value * 100)}
      $w={toCss(width) as string}
      {...rest}
      className={className}
      style={style}
    >
      {value == null ? <BarIndet /> : <BarFill $pct={Math.max(0, Math.min(100, value * 100))} />}
    </BarTrack>
  )
}

const Shimmer = styled.div<{ $w: string; $h: string; $r: string }>`
  width: ${(p) => p.$w};
  height: ${(p) => p.$h};
  border-radius: ${(p) => p.$r};
  background: linear-gradient(90deg, var(--s2) 25%, var(--s3) 50%, var(--s2) 75%);
  background-size: 200% 100%;
  animation: lzShimmer 1.3s linear infinite;
`
export interface SkeletonProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** px or CSS. Default `100%`. */
  width?: Size
  /** px or CSS. Default 16. */
  height?: Size
  /** px or CSS (`'50%'` = a circle). Default 8. */
  radius?: Size
  ref?: Ref<HTMLDivElement>
}
export function Skeleton({ width = '100%', height = 16, radius = 8, ...props }: SkeletonProps) {
  const { className, style, rest } = rootProps('lz-Skeleton', props)
  return (
    <Shimmer
      aria-hidden
      $w={toCss(width) as string}
      $h={toCss(height) as string}
      $r={toCss(radius) as string}
      {...rest}
      className={className}
      style={style}
    />
  )
}

// A flowing wave line (28px period, drawn 1:1 so the wavelength reads gently) — used while streaming.
const WAVELEN = 476
const WAVE = (() => {
  let d = 'M 0 5'
  for (let x = 0; x <= WAVELEN; x += 1) d += ` L ${x} ${(5 + Math.sin((x / 28) * Math.PI * 2) * 1.9).toFixed(2)}`
  return d
})()
const WaveBox = styled.div<{ $w: string }>`
  width: ${(p) => p.$w};
  max-width: 100%;
  height: ${sc(10)};
  border-radius: 999px;
  overflow: hidden;
  position: relative;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 ${sc(3)}, #000 calc(100% - ${sc(3)}), transparent);
  mask-image: linear-gradient(90deg, transparent 0, #000 ${sc(3)}, #000 calc(100% - ${sc(3)}), transparent);
`
export interface WaveProgressProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** px or CSS. Default 150. */
  width?: Size
  color?: string
  /** Accessible name for screen readers. Default `'Loading'`. */
  label?: string
  ref?: Ref<HTMLDivElement>
}
export function WaveProgress({
  width = 150,
  color = 'var(--primary)',
  label = 'Loading',
  ...props
}: WaveProgressProps) {
  const { className, style, rest } = rootProps('lz-WaveProgress', props)
  return (
    <WaveBox
      role="progressbar"
      aria-label={label}
      $w={toCss(width) as string}
      {...rest}
      className={className}
      style={style}
    >
      <svg
        viewBox={`0 0 ${WAVELEN} 10`}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: WAVELEN,
          height: 10,
          animation: 'lzWave 1.4s linear infinite',
        }}
      >
        <path d={WAVE} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </WaveBox>
  )
}

// Morph loader — a blob that liquid-morphs its corners (lzMorph). `container` sits it on a --pc tile.
const Morph = styled.span<{ $size: string; $c: string }>`
  display: inline-block;
  flex: none;
  width: ${(p) => p.$size};
  height: ${(p) => p.$size};
  background: ${(p) => p.$c};
  animation: lzMorph 2s ease-in-out infinite;
`
const PcTile = styled.span`
  width: ${sc(44)};
  height: ${sc(44)};
  flex: none;
  border-radius: ${rtok('field-radius', 14)};
  background: var(--pc);
  display: grid;
  place-items: center;
`
export interface LoaderProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  /** Blob size (px or CSS). Default 20. */
  size?: Size
  /** Sit it on a 44px --pc tile. */
  container?: boolean
  color?: string
  /** Accessible name. Default `Loading`. */
  label?: string
  ref?: Ref<HTMLSpanElement>
}
export function Loader({ size = 20, container, color, label = 'Loading', ...props }: LoaderProps) {
  const sz = typeof size === 'number' ? sc(size) : size
  const { className, style, rest } = rootProps('lz-Loader', props)
  const a11y = { role: 'status', 'aria-label': label }
  if (container) {
    return (
      <PcTile {...a11y} {...rest} className={className} style={style}>
        <Morph $size={sz} $c={color ?? 'var(--on-pc)'} />
      </PcTile>
    )
  }
  return <Morph {...a11y} $size={sz} $c={color ?? 'var(--primary)'} {...rest} className={className} style={style} />
}
