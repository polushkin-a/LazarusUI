'use client'
// RangeSlider: a Slider with two handles, for a price or a period. The part between them is filled; a handle stops at
// the other one (or `minGap` before it). A press on the track moves the nearer handle.
// Each handle is an APG slider of its own: arrows by a step (← / → mirrored in RTL), Page keys by a tenth, Home / End
// to its limits. `name` submits both ends, the lower one first.
// Parts: .vsl-range[data-dragging][data-disabled] · __header · __label · __value · __row · __track · __before · __fill ·
// __after · __handle[data-active] · __bubble · __readout · __scale. Tokens: Slider's --vsl-slider-fill (--vsl-primary),
// --vsl-slider-rest (--vsl-pc), --vsl-slider-width (100%), --vsl-label-font-size.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import type { RangeValue, LabelsOf } from '@vessel-ui/core'
import { endLimits, moveEnd, nearestEnd } from '@vessel-ui/core/internal'
import { type HTMLAttributes, type KeyboardEvent, type PointerEvent, type Ref, useRef, useState } from 'react'
import { isRtl } from '../a11y'
import { FormValue } from '../form'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './rangeslider.css'

export interface RangeSliderProps
  extends StyleProps,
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
  onChange?: (v: RangeValue) => void
  /** Turns an end into text (bubble, read-out, screen readers). Default `String`. */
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
  format = String,
  label,
  'aria-label': ariaLabel,
  scale,
  color,
  readout = !label,
  disabled,
  labels: own,
  name,
  ...props
}: RangeSliderProps) {
  const labels = useLabels('rangeSlider', own)
  const [value, setValue, reset] = useControlled<RangeValue>(valueProp, defaultValue ?? [min, max], onChange)
  // The end being dragged; 'either' while both are at one spot and the first move has yet to pick one.
  const [drag, setDrag] = useState<0 | 1 | 'either' | null>(null)
  const handles = useRef<(HTMLDivElement | null)[]>([])
  const pct = (v: number) => (max > min ? ((v - min) / (max - min)) * 100 : 0)
  const text = `${format(value[0])} – ${format(value[1])}`

  const move = (i: 0 | 1, v: number) => {
    const next = moveEnd(value, i, v, { min, max, step, gap: minGap })
    if (next[0] !== value[0] || next[1] !== value[1]) setValue(next)
  }
  const valueAt = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    // The track runs from the inline start: right-to-left layouts measure from the right edge.
    const x = isRtl(e.currentTarget) ? r.right - e.clientX : e.clientX - r.left
    return min + (x / r.width) * (max - min)
  }
  const take = (i: 0 | 1, v: number) => {
    setDrag(i)
    handles.current[i]?.focus()
    move(i, v)
  }
  const stop = () => setDrag(null)
  const pointer = disabled
    ? {}
    : {
        onPointerDown: (e: PointerEvent) => {
          if (e.button !== 0) return
          // The handle takes focus, not whatever is under the pointer.
          e.preventDefault()
          e.currentTarget.setPointerCapture?.(e.pointerId)
          const v = valueAt(e)
          const i = nearestEnd(value, v)
          if (i === null) setDrag('either')
          else take(i, v)
        },
        onPointerMove: (e: PointerEvent) => {
          if (drag === null) return
          const v = valueAt(e)
          if (drag !== 'either') return move(drag, v)
          const i = nearestEnd(value, v)
          if (i !== null) take(i, v)
        },
        onPointerUp: stop,
        onPointerCancel: stop,
        onLostPointerCapture: stop,
      }
  const onKey = (i: 0 | 1) => (e: KeyboardEvent) => {
    const big = Math.max(step, (max - min) / 10)
    const KEYS: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: big,
      PageDown: -big,
      Home: -Infinity,
      End: Infinity,
    }
    const d = KEYS[e.key]
    if (d === undefined) return
    e.preventDefault()
    const flip = isRtl(e.currentTarget) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? -1 : 1
    move(i, value[i] + d * flip)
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
        data-active={drag === i || undefined}
        style={{ '--_at': i ? 'var(--_b)' : 'var(--_a)' } as CSSVars}
        onKeyDown={disabled ? undefined : onKey(i)}
      >
        {drag === i && <span className="vsl-range__bubble">{format(value[i])}</span>}
      </div>
    )
  }
  const vars: CSSVars = { '--_a': `${pct(value[0])}%`, '--_b': `${pct(value[1])}%`, '--vsl-slider-fill': color }
  const { className, style, rest } = rootProps('vsl-range', props, vars)
  return (
    // biome-ignore lint/a11y/useSemanticElements: a pair of sliders, not a form section — a <fieldset> brings UA borders
    <div
      role="group"
      aria-label={ariaLabel ?? label}
      data-dragging={drag !== null || undefined}
      data-disabled={disabled || undefined}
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
        <div className="vsl-range__track" {...pointer}>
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
      <FormValue name={name} value={value.map(String)} disabled={disabled} onReset={reset} />
    </div>
  )
}
