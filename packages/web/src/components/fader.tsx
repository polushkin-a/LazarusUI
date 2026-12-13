'use client'
// v2 Fader (canon: Ref - Components §14 "Fader · per-user volume on the phone"). Thick and squared for a
// thumb: 64 tall, outer r22 / inner r8, an 8px gap around a 6px --on handle that overhangs by 4. Ticks
// every 12.5%, a long detent at 100%. Fill turns --warn above 150% and --crit at 0. Pointer capture keeps
// the value when a finger drifts off.
// Parts: .lz-volume-fader[data-level][data-readonly][data-dragging] · __header · __name · __readonly · __value ·
// __percent · __track · __fill · __rest · __tick[data-over][data-detent] · __handle · __scale · __default.
import {
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
  useState,
} from 'react'
import { isRtl } from '../a11y'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './fader.css'

const TICKS = [12.5, 25, 37.5, 62.5, 75, 87.5]

export interface VolumeFaderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Title above the track (also the accessible name). */
  name: string
  /** Controlled value (percent); leave out (with `defaultValue`) for an uncontrolled fader. */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  /** Middle label of the scale row. */
  defaultLabel?: string
  /** Above this the value turns --warn (default 150). */
  warnAbove?: number
  readOnly?: boolean
  onChange?: (v: number) => void
  ref?: Ref<HTMLDivElement>
}

export function VolumeFader({
  name,
  value: valueProp,
  defaultValue = 100,
  min = 0,
  max = 200,
  step = 5,
  defaultLabel = '100 · default',
  warnAbove = 150,
  readOnly,
  onChange: onChangeProp,
  ...props
}: VolumeFaderProps) {
  const [value, set] = useControlled(valueProp, defaultValue, onChangeProp)
  const onChange = readOnly ? undefined : set
  const [drag, setDrag] = useState(false)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  // fill/value tone: --crit at the floor, --warn above `warnAbove`, else --primary.
  const level = value <= min ? 'floor' : value > warnAbove ? 'warn' : undefined
  const detentPct = max > min ? ((100 - min) / (max - min)) * 100 : 50
  const at = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = isRtl(e.currentTarget) ? r.right - e.clientX : e.clientX - r.left
    const f = Math.max(0, Math.min(1, x / r.width))
    onChange?.(Math.max(min, Math.min(max, Math.round((min + f * (max - min)) / step) * step)))
  }
  const handlers = readOnly
    ? {}
    : {
        onPointerDown: (e: PointerEvent) => {
          e.currentTarget.setPointerCapture?.(e.pointerId)
          setDrag(true)
          at(e)
        },
        onPointerMove: (e: PointerEvent) => drag && at(e),
        onPointerUp: () => setDrag(false),
        onPointerCancel: () => setDrag(false),
        // As a native range input: arrows by a step (← / → mirrored in RTL), Page keys by a tenth, Home / End.
        onKeyDown: (e: KeyboardEvent) => {
          const fwd = isRtl(e.currentTarget) ? -1 : 1
          const big = Math.max(step, (max - min) / 10)
          const d = {
            ArrowRight: step * fwd,
            ArrowLeft: -step * fwd,
            ArrowUp: step,
            ArrowDown: -step,
            PageUp: big,
            PageDown: -big,
            Home: -Infinity,
            End: Infinity,
          }[e.key]
          if (d === undefined) return
          e.preventDefault()
          onChange?.(Math.max(min, Math.min(max, value + d)))
        },
      }
  const { className, style, rest } = rootProps('lz-volume-fader', props, { '--_pct': `${pct}%` } as CSSProperties)
  const tick = (t: number, detent?: boolean) => (
    <div
      key={detent ? 'detent' : t}
      className="lz-volume-fader__tick"
      data-over={t < pct || undefined}
      data-detent={detent || undefined}
      style={{ '--_t': `${t}%` } as CSSProperties}
    />
  )
  return (
    <div
      data-level={level}
      data-readonly={readOnly || undefined}
      data-dragging={drag || undefined}
      {...rest}
      className={className}
      style={style}
    >
      <div className="lz-volume-fader__header">
        <span className="lz-volume-fader__name">
          {name}
          {readOnly && <span className="lz-volume-fader__readonly"> · read-only</span>}
        </span>
        <span className="lz-volume-fader__value">
          {value}
          <span className="lz-volume-fader__percent">%</span>
        </span>
      </div>
      <div
        className="lz-volume-fader__track"
        role="slider"
        tabIndex={readOnly ? -1 : 0}
        aria-label={name}
        aria-readonly={readOnly || undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value}%`}
        {...handlers}
      >
        <div className="lz-volume-fader__fill" />
        <div className="lz-volume-fader__rest" />
        {TICKS.map((t) => tick(t))}
        {value !== 100 && tick(detentPct, true)}
        <div className="lz-volume-fader__handle" />
      </div>
      <div className="lz-volume-fader__scale">
        <span>0</span>
        <span className="lz-volume-fader__default">{defaultLabel}</span>
        <span>{max}</span>
      </div>
    </div>
  )
}
