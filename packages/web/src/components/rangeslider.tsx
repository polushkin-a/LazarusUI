'use client'
// RangeSlider: a Slider with two handles, for a price or a period. The part between them is filled; a handle stops at
// the other one (or `minGap` before it). A press on the track moves the nearer handle.
// Each handle is an APG slider of its own: arrows by a step (← / → mirrored in RTL), Page keys by a tenth, Home / End
// to its limits. `name` submits both ends, the lower one first.
// Parts: .vsl-range[data-dragging][data-disabled][data-readonly] · __header · __label · __value · __row · __track · __before · __fill ·
// __after · __handle[data-active] · __bubble · __readout · __scale. Tokens: Slider's --vsl-slider-fill (--vsl-primary),
// --vsl-slider-rest (--vsl-pc), --vsl-slider-width (100%), --vsl-label-font-size.
import { useControlled, useLabels, useNumberText } from '@vessel-ui/core/react'
import type { RangeValue, LabelsOf } from '@vessel-ui/core'
import { endLimits, moveEnd, nearestEnd } from '@vessel-ui/core/internal'
import { type HTMLAttributes, type KeyboardEvent, type Ref, useRef, useState } from 'react'
import { FormValue, useDisabled } from '../form'
import type { CSSVars, NativeProps, StyleProps } from '../system'
import { keyStep, useTrackPress } from '../useRangeTrack'
import { ControlFrame, type ControlFrameProps } from './field'
import './rangeslider.css'

export interface RangeSliderProps
  extends StyleProps,
    Pick<ControlFrameProps, 'error' | 'helper'>,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  min?: number
  max?: number
  step?: number
  /** Least distance between the handles. Default 0. */
  minGap?: number
  /** Controlled ends, the lower one first; leave out (with `defaultValue`) for an uncontrolled slider. */
  value?: RangeValue
  /** Default `[min, max]`. */
  defaultValue?: RangeValue
  /** Fires with every step of a drag. */
  onChange?: (v: RangeValue) => void
  /** Fires once with the range a drag or a key ended on: the time to save it. */
  onChangeEnd?: (v: RangeValue) => void
  /** Turns an end into text (bubble, read-out, screen readers). Default: a number as the VesselProvider's
   * `locale` writes it. */
  format?: (v: number) => string
  /** A title row above with the range on the right. Also names the group. */
  label?: string
  /** Names the group without a visible title. */
  'aria-label'?: string
  /** Labels under the track, spread evenly. */
  scale?: string[]
  /** Fill colour: any CSS colour or theme var (`--vsl-slider-fill`). */
  color?: string
  /** Show the range to the right of the track. Default: when there is no `label`. */
  readout?: boolean
  disabled?: boolean
  /** Shows the range, and takes the focus, but can't be changed. */
  readOnly?: boolean
  /** Accessible names of the handles. Default `Minimum` and `Maximum`. */
  labels?: LabelsOf<'rangeSlider'>
  /** Submits both ends with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}

export function RangeSlider({
  min = 0,
  max = 100,
  step = 1,
  minGap = 0,
  value: valueProp,
  defaultValue,
  onChange,
  onChangeEnd,
  format: ownFormat,
  label,
  scale,
  color,
  readout = !label,
  disabled: off,
  readOnly,
  labels: own,
  name,
  ...props
}: RangeSliderProps) {
  const labels = useLabels('rangeSlider', own)
  const write = useNumberText()
  const format = ownFormat ?? write
  const [disabled, probe] = useDisabled(off)
  const inert = disabled || readOnly
  const [value, setValue, reset] = useControlled<RangeValue>(valueProp, defaultValue ?? [min, max], onChange)
  // The end being dragged; 'either' while both are at one spot and the first move has yet to pick one.
  const [drag, setDrag] = useState<0 | 1 | 'either' | null>(null)
  const handles = useRef<(HTMLDivElement | null)[]>([])
  const pct = (v: number) => (max > min ? ((v - min) / (max - min)) * 100 : 0)
  const text = `${format(value[0])} – ${format(value[1])}`

  // What a drag has asked for so far, and the range it began with: it may end before the last change is drawn.
  const asked = useRef(value)
  const from = useRef(value)
  // The end it holds; read by a move that comes before `drag` is drawn.
  const held = useRef<0 | 1 | null>(null)
  const differ = (a: RangeValue, b: RangeValue) => a[0] !== b[0] || a[1] !== b[1]
  const move = (i: 0 | 1, v: number) => {
    const next = moveEnd(asked.current, i, v, { min, max, step, gap: minGap })
    if (!differ(next, asked.current)) return
    asked.current = next
    setValue(next)
  }
  const ended = () => differ(asked.current, from.current) && onChangeEnd?.(asked.current)
  const take = (i: 0 | 1, v: number) => {
    held.current = i
    setDrag(i)
    handles.current[i]?.focus()
    move(i, v)
  }
  /** `down`: where the finger came down, which decides the end it takes; from one spot the way it goes does. */
  const pick = (v: number, down = v) => {
    const i = nearestEnd(asked.current, down)
    if (i === null) setDrag('either')
    else take(i, v)
  }
  const valueAt = (at: number) => min + at * (max - min)
  const pointer = useTrackPress(
    {
      onStart: (at, down) => {
        from.current = asked.current = value
        held.current = null
        pick(valueAt(at), valueAt(down))
      },
      onMove: (at) => (held.current === null ? pick(valueAt(at)) : move(held.current, valueAt(at))),
      onEnd: () => {
        setDrag(null)
        ended()
      },
    },
    inert,
  )
  const onKey = (i: 0 | 1) => (e: KeyboardEvent) => {
    const d = keyStep(e, step, min, max)
    if (d === undefined) return
    e.preventDefault()
    from.current = asked.current = value
    move(i, value[i] + d)
    ended()
  }
  const handle = (i: 0 | 1) => {
    const [lo, hi] = endLimits(value, i, { min, max, gap: minGap })
    return (
      <div
        ref={(el) => {
          handles.current[i] = el
        }}
        className="vsl-range__handle"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={i ? labels.max : labels.min}
        aria-valuemin={lo}
        aria-valuemax={hi}
        aria-valuenow={value[i]}
        aria-valuetext={format(value[i])}
        aria-disabled={disabled || undefined}
        aria-readonly={readOnly || undefined}
        aria-invalid={props.error ? true : undefined}
        data-active={drag === i || undefined}
        style={{ '--_at': i ? 'var(--_b)' : 'var(--_a)' } as CSSVars}
        onKeyDown={inert ? undefined : onKey(i)}
      >
        {drag === i && <span className="vsl-range__bubble">{format(value[i])}</span>}
      </div>
    )
  }
  const vars: CSSVars = { '--_a': `${pct(value[0])}%`, '--_b': `${pct(value[1])}%`, '--vsl-slider-fill': color }
  return (
    <ControlFrame name="vsl-range" vars={vars} props={props}>
      {({ className, style, rest, a11y }) => (
        // biome-ignore lint/a11y/useSemanticElements: a pair of sliders, not a form section — a <fieldset> brings UA borders
        <div
          role="group"
          {...a11y}
          aria-label={a11y['aria-label'] ?? label}
          data-dragging={drag !== null || undefined}
          data-disabled={disabled || undefined}
          data-readonly={readOnly || undefined}
          {...rest}
          className={className}
          style={style}
        >
          {label && (
            <div className="vsl-range__header">
              <span className="vsl-range__label">{label}</span>
              <span className="vsl-range__value">{text}</span>
            </div>
          )}
          <div className="vsl-range__row">
            {/* biome-ignore lint/a11y/noStaticElementInteractions: a press on the track moves the nearer handle, which is the slider */}
            <div
              className="vsl-range__track"
              // The handle takes focus, not whatever is under the pointer.
              onMouseDown={(e) => e.preventDefault()}
              {...pointer}
            >
              <div className="vsl-range__before" />
              <div className="vsl-range__fill" />
              <div className="vsl-range__after" />
              {handle(0)}
              {handle(1)}
            </div>
            {readout && <span className="vsl-range__readout">{text}</span>}
          </div>
          {scale && (
            <div className="vsl-range__scale">
              {scale.map((s, i) => (
                <span key={`${s}-${i}`}>{s}</span>
              ))}
            </div>
          )}
          <FormValue name={name} value={value.map(String)} disabled={disabled} probe={probe} onReset={reset} />
        </div>
      )}
    </ControlFrame>
  )
}
