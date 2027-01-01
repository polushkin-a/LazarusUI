'use client'
// Fader: a slider thick enough for a thumb, for a level one rides rather than sets. 64 tall, outer r22 / inner r8, an
// 8px gap around a 6px --vsl-on handle that overhangs by 4; the marks are ticks, those with a label longer ones.
// Parts: .vsl-fader[data-disabled][data-readonly][data-dragging] · __header · __name · __readonly · __value · __suffix ·
// __track · __fill · __rest · __origin[data-below] · __handle; .vsl-marks. Tokens: --vsl-fader-fill (--vsl-primary) · --vsl-fader-rest
// (--vsl-track) · --vsl-fader-height 64 · --vsl-fader-radius 22.
import { useControlled, useLabels, useNumberText } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { eighths, fillOf, ruler, type SliderScale } from '@unspoken/vessel-ui-core/internal'
import type { HTMLAttributes, Ref } from 'react'
import { FormValue, useDisabled } from '../form'
import type { CSSVars, NativeProps, StyleProps } from '../system'
import { useRangeTrack } from '../useRangeTrack'
import { ControlFrame, type ControlFrameProps } from './field'
import { MarkLabels, MarkTicks } from './marks'
import './fader.css'

export interface FaderProps
  extends StyleProps,
    Pick<ControlFrameProps, 'error' | 'helper'>,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Title above the track (also the accessible name). */
  label: string
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled fader. */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  /** Default 1; `null` stops at the `marks` only. */
  step?: number | null
  /** Marks on the track, at any values: a number, or `{ value, label, step }`. The label stands under its mark, and
   * its `step` holds from there to the next mark with one, for a scale that is fine at first and coarse later.
   * Default: a tick at every eighth, and the limits under the track. */
  marks?: SliderScale['marks']
  /** `even`: the marks stand at even distances, however far apart their values are (0, 100, 1000, 10 000). */
  spacing?: SliderScale['spacing']
  /** Where the fill starts: `0` on a scale of -50 to 50 fills from the middle to either side. Default `min`. */
  origin?: number
  /** Unit after the value. Default `%`. */
  suffix?: string
  /** The value as text. Default: a number as the VesselProvider's `locale` writes it. */
  format?: (v: number) => string
  /** Colour of the fill and the value (`--vsl-fader-fill`), or a function that picks it for the value, say to warn of
   * a level that is too high; `undefined` leaves the default. */
  color?: string | ((v: number) => string | undefined)
  disabled?: boolean
  /** Shows the value, and takes the focus, but can't be changed. */
  readOnly?: boolean
  /** `readOnly` stands after the title. */
  labels?: LabelsOf<'fader'>
  /** Fires with every step of a drag. */
  onChange?: (v: number) => void
  /** Fires once with the value a drag or a key ended on: the time to save it. */
  onChangeEnd?: (v: number) => void
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}

export function Fader({
  label,
  value: valueProp,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  marks,
  spacing,
  origin,
  suffix = '%',
  format,
  color,
  disabled: off,
  readOnly,
  labels: own,
  onChange: onChangeProp,
  onChangeEnd,
  name,
  ...props
}: FaderProps) {
  const labels = useLabels('fader', own)
  const write = useNumberText()
  const [disabled, probe] = useDisabled(off)
  const read = format ?? write
  const scale = ruler({ min, max, step, marks: marks ?? eighths(min, max, read), spacing })
  const [raw, set, reset] = useControlled(valueProp, defaultValue ?? min, onChangeProp)
  const value = scale.within(raw)
  const { dragging: drag, handlers } = useRangeTrack({
    ...{ value, ruler: scale, onChange: set, onChangeEnd },
    inert: disabled || readOnly,
  })
  const fill = fillOf(scale, value, origin)
  const tone = typeof color === 'function' ? color(value) : color
  const vars: CSSVars = {
    '--_pct': `${scale.pct(value)}%`,
    '--vsl-fader-fill': tone,
    '--_ink': tone,
    '--_from': origin === undefined ? undefined : `${fill.from}%`,
    '--_to': origin === undefined ? undefined : `${fill.to}%`,
  }
  return (
    <ControlFrame name="vsl-fader" vars={vars} props={props}>
      {({ className, style, rest, a11y }) => (
        <div
          data-disabled={disabled || undefined}
          data-readonly={readOnly || undefined}
          data-dragging={drag || undefined}
          data-origin={origin === undefined ? undefined : ''}
          {...rest}
          className={className}
          style={style}
        >
          <div className="vsl-fader__header">
            <span className="vsl-fader__name">
              {label}
              {readOnly && <span className="vsl-fader__readonly"> · {labels.readOnly}</span>}
            </span>
            <span className="vsl-fader__value">
              {read(value)}
              {suffix && <span className="vsl-fader__suffix">{suffix}</span>}
            </span>
          </div>
          <div
            className="vsl-fader__track"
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
            aria-valuetext={`${read(value)}${suffix}`}
            {...handlers}
          >
            <div className="vsl-fader__fill" />
            <div className="vsl-fader__rest" />
            {origin !== undefined && <div className="vsl-fader__origin" data-below={value < origin || undefined} />}
            <MarkTicks marks={scale.marks} fill={fill} />
            <div className="vsl-fader__handle" />
          </div>
          <MarkLabels marks={scale.marks} />
          <FormValue name={name} value={value} disabled={disabled} probe={probe} onReset={reset} />
        </div>
      )}
    </ControlFrame>
  )
}
