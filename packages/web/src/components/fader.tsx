'use client'
// Fader. Thick and squared for a
// thumb: 64 tall, outer r22 / inner r8, an 8px gap around a 6px --vsl-on handle that overhangs by 4. Ticks
// every 12.5%, a long detent at 100%. Fill turns --vsl-warn above 150% and --vsl-crit at 0. Pointer capture keeps
// the value when a finger drifts off; values land on the step grid from `min`.
// Parts: .vsl-volume-fader[data-level][data-readonly][data-dragging] · __header · __name · __readonly · __value ·
// __percent · __track · __fill · __rest · __tick[data-over][data-detent] · __handle · __scale · __default.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import { useRangeTrack } from '../useRangeTrack'
import './fader.css'

const TICKS = [12.5, 25, 37.5, 62.5, 75, 87.5]

export interface VolumeFaderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Title above the track (also the accessible name). */
  label: string
  /** Controlled value (percent); leave out (with `defaultValue`) for an uncontrolled fader. */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  /** Above this the value turns --vsl-warn (default 150). */
  warnAbove?: number
  /** The long tick (unity gain). Default 100; `null` for none. */
  detent?: number | null
  readOnly?: boolean
  /** `default` stands in the middle of the scale, `readOnly` after the title. */
  labels?: LabelsOf<'volumeFader'>
  onChange?: (v: number) => void
  ref?: Ref<HTMLDivElement>
}

export function VolumeFader({
  label,
  value: valueProp,
  defaultValue = 100,
  min = 0,
  max = 200,
  step = 5,
  warnAbove = 150,
  detent = 100,
  readOnly,
  labels: own,
  onChange: onChangeProp,
  ...props
}: VolumeFaderProps) {
  const labels = useLabels('volumeFader', own)
  const [value, set] = useControlled(valueProp, defaultValue, onChangeProp)
  const { dragging: drag, handlers } = useRangeTrack({ value, min, max, step, onChange: set, inert: readOnly })
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  // fill/value tone: --vsl-crit at the floor, --vsl-warn above `warnAbove`, else --vsl-primary.
  const level = value <= min ? 'floor' : value > warnAbove ? 'warn' : undefined
  const showDetent = detent != null && detent > min && detent < max && value !== detent
  const detentPct = showDetent ? ((detent - min) / (max - min)) * 100 : 0
  const { className, style, rest } = rootProps('vsl-volume-fader', props, { '--_pct': `${pct}%` } as CSSProperties)
  const tick = (t: number, detent?: boolean) => (
    <div
      key={detent ? 'detent' : t}
      className="vsl-volume-fader__tick"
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
      <div className="vsl-volume-fader__header">
        <span className="vsl-volume-fader__name">
          {label}
          {readOnly && <span className="vsl-volume-fader__readonly"> · {labels.readOnly}</span>}
        </span>
        <span className="vsl-volume-fader__value">
          {value}
          <span className="vsl-volume-fader__percent">%</span>
        </span>
      </div>
      <div
        className="vsl-volume-fader__track"
        role="slider"
        tabIndex={readOnly ? -1 : 0}
        aria-label={label}
        aria-readonly={readOnly || undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value}%`}
        {...handlers}
      >
        <div className="vsl-volume-fader__fill" />
        <div className="vsl-volume-fader__rest" />
        {TICKS.map((t) => tick(t))}
        {showDetent && tick(detentPct, true)}
        <div className="vsl-volume-fader__handle" />
      </div>
      <div className="vsl-volume-fader__scale">
        <span>{min}</span>
        <span className="vsl-volume-fader__default">{labels.default}</span>
        <span>{max}</span>
      </div>
    </div>
  )
}
