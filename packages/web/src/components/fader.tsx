'use client'
// Fader. Thick and squared for a
// thumb: 64 tall, outer r22 / inner r8, an 8px gap around a 6px --vsl-on handle that overhangs by 4. Ticks
// every 12.5%, a long detent at 100%. Fill turns --vsl-warn above 150% and --vsl-crit at 0. Pointer capture keeps
// the value when a finger drifts off; values land on the step grid from `min`.
// Parts: .vsl-volume-fader[data-level][data-disabled][data-readonly][data-dragging] · __header · __name · __readonly · __value ·
// __percent · __track · __fill · __rest · __tick[data-over][data-detent] · __handle · __scale · __default.
import { useControlled, useLabels, useNumberText } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import { FormValue, useDisabled } from '../form'
import type { CSSVars, NativeProps, StyleProps } from '../system'
import { useRangeTrack } from '../useRangeTrack'
import { ControlFrame, type ControlFrameProps } from './field'
import './fader.css'

const TICKS = [12.5, 25, 37.5, 62.5, 75, 87.5]

export interface VolumeFaderProps
  extends StyleProps,
    Pick<ControlFrameProps, 'error' | 'helper'>,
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
  disabled?: boolean
  /** Shows the value, and takes the focus, but can't be changed. */
  readOnly?: boolean
  /** `default` stands in the middle of the scale, `readOnly` after the title. */
  labels?: LabelsOf<'volumeFader'>
  /** Fires with every step of a drag. */
  onChange?: (v: number) => void
  /** Fires once with the value a drag or a key ended on: the time to save it. */
  onChangeEnd?: (v: number) => void
  /** Submits the value with a `<form>` under this name. */
  name?: string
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
  disabled: off,
  readOnly,
  labels: own,
  onChange: onChangeProp,
  onChangeEnd,
  name,
  ...props
}: VolumeFaderProps) {
  const labels = useLabels('volumeFader', own)
  const write = useNumberText()
  const [disabled, probe] = useDisabled(off)
  const [value, set, reset] = useControlled(valueProp, defaultValue, onChangeProp)
  const { dragging: drag, handlers } = useRangeTrack({
    ...{ value, min, max, step, onChange: set, onChangeEnd },
    inert: disabled || readOnly,
  })
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  // fill/value tone: --vsl-crit at the floor, --vsl-warn above `warnAbove`, else --vsl-primary.
  const level = value <= min ? 'floor' : value > warnAbove ? 'warn' : undefined
  const showDetent = detent != null && detent > min && detent < max && value !== detent
  const detentPct = showDetent ? ((detent - min) / (max - min)) * 100 : 0
  const vars: CSSVars = { '--_pct': `${pct}%` }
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
    <ControlFrame name="vsl-volume-fader" vars={vars} props={props}>
      {({ className, style, rest, a11y }) => (
        <div
          data-level={level}
          data-disabled={disabled || undefined}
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
              {write(value)}
              <span className="vsl-volume-fader__percent">%</span>
            </span>
          </div>
          <div
            className="vsl-volume-fader__track"
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-describedby={a11y['aria-describedby']}
            aria-disabled={disabled || undefined}
            aria-invalid={props.error ? true : undefined}
            aria-label={a11y['aria-label'] ?? label}
            aria-labelledby={a11y['aria-labelledby']}
            aria-readonly={readOnly || undefined}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-valuetext={`${write(value)}%`}
            {...handlers}
          >
            <div className="vsl-volume-fader__fill" />
            <div className="vsl-volume-fader__rest" />
            {TICKS.map((t) => tick(t))}
            {showDetent && tick(detentPct, true)}
            <div className="vsl-volume-fader__handle" />
          </div>
          <div className="vsl-volume-fader__scale">
            <span>{write(min)}</span>
            <span className="vsl-volume-fader__default">{labels.default}</span>
            <span>{write(max)}</span>
          </div>
          <FormValue name={name} value={value} disabled={disabled} probe={probe} onReset={reset} />
        </div>
      )}
    </ControlFrame>
  )
}
