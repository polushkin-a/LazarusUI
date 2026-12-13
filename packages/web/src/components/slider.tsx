'use client'
// v2 Slider (canon: Ref - Components §14). Track 32 two-tone (--primary before the handle, --pc after,
// asymmetric 16/6 radii) with an end-stop dot; a 5×48 handle that thins to 3 while dragging and shows a
// value bubble above. Optional ticks + a detent, a scale row, a wider labelled (Volume) form, and a
// `compact` pill (track 8, handle 3×24, leading icon) for Cell size, and an `inline` row form (track 16, handle
// 4×32, no end dot) for settings rows — the canon page sliders (phone click volume, PC polling interval).
// Parts: .lz-slider[data-variant][data-dragging][data-disabled] · __header · __label · __value · __row · __icon ·
// __track · __fill · __rest · __end · __tick[data-over] · __handle · __bubble · __readout · __scale.
// Tokens: --lz-slider-fill (--primary) · --lz-slider-rest (--pc) · --lz-slider-width (100%) · --lz-label-font-size.
import {
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
  useState,
} from 'react'
import { FormValue, isRtl } from '../a11y'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, toCss, useControlled } from '../system'
import './slider.css'

export interface SliderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  min?: number
  max?: number
  step?: number
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled slider. */
  value?: number
  defaultValue?: number
  onChange?: (v: number) => void
  /** The value as text (bubble, read-out, screen readers). Default: `format(value)`. */
  display?: string
  /** Turns the value into `display` when that isn't given. Default `String`. */
  format?: (v: number) => string
  /** The pill form: track 8, handle 3×24, leading icon. */
  compact?: boolean
  /** The settings-row form: track 16, handle 4×32, no end dot (canon page sliders). */
  inline?: boolean
  icon?: string
  /** Tick marks at fractions 0–1. */
  ticks?: number[]
  /** Labels under the track, spread evenly. */
  scale?: string[]
  /** A title row above with the value big on the right. Also the accessible name. */
  label?: string
  /** Accessible name without a visible title (the slider itself gets it). Default: `label`, else `'Value'`. */
  'aria-label'?: string
  /** Fill colour — any CSS colour or theme var (`--lz-slider-fill`). */
  tone?: string
  /** Width (px or CSS, `--lz-slider-width`). Default 100%. */
  w?: Size
  /** Show the value to the right of the track. */
  readout?: boolean
  disabled?: boolean
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}

export function Slider({
  min = 0,
  max = 100,
  step = 1,
  value: valueProp,
  defaultValue,
  display: displayProp,
  format = String,
  onChange: onChangeProp,
  compact,
  inline,
  icon,
  ticks,
  scale,
  label,
  tone,
  w,
  readout,
  disabled,
  name,
  'aria-label': ariaLabel,
  ...props
}: SliderProps) {
  const [value, onChange] = useControlled(valueProp, defaultValue ?? min, onChangeProp)
  const display = displayProp ?? format(value)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const [drag, setDrag] = useState(false)
  const showReadout = readout ?? (!compact && !label)
  const at = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    // The track runs from the inline start: right-to-left layouts measure from the right edge.
    const x = isRtl(e.currentTarget) ? r.right - e.clientX : e.clientX - r.left
    const f = Math.max(0, Math.min(1, x / r.width))
    onChange(Math.max(min, Math.min(max, Math.round((min + f * (max - min)) / step) * step)))
  }
  // Keyboard, as a native range input: arrows by a step (← / → mirrored in RTL), Page keys by a tenth, Home / End to
  // the ends.
  const big = Math.max(step, (max - min) / 10)
  const keys: Record<string, number> = {
    ArrowRight: step,
    ArrowUp: step,
    ArrowLeft: -step,
    ArrowDown: -step,
    PageUp: big,
    PageDown: -big,
    Home: -Infinity,
    End: Infinity,
  }
  const handlers = {
    role: 'slider',
    tabIndex: disabled ? -1 : 0,
    'aria-label': ariaLabel ?? label ?? 'Value',
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value,
    'aria-valuetext': display,
    'aria-disabled': disabled || undefined,
    onKeyDown: (e: KeyboardEvent) => {
      if (disabled) return
      const flip = isRtl(e.currentTarget) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? -1 : 1
      const d = keys[e.key] === undefined ? undefined : keys[e.key] * flip
      if (d === undefined) return
      e.preventDefault()
      const v = Math.max(min, Math.min(max, Math.round((value + d) / step) * step))
      if (v !== value) onChange(v)
    },
    onPointerDown: (e: PointerEvent) => {
      e.currentTarget.setPointerCapture?.(e.pointerId)
      setDrag(true)
      at(e)
    },
    onPointerMove: (e: PointerEvent) => drag && at(e),
    onPointerUp: () => setDrag(false),
    onPointerCancel: () => setDrag(false),
  }
  const vars: CSSVars = { '--_pct': `${pct}%`, '--lz-slider-fill': tone, '--lz-slider-width': toCss(w) }
  const { className, style, rest } = rootProps('lz-slider', props, vars)
  const root = {
    'data-variant': compact ? 'compact' : inline ? 'inline' : 'default',
    'data-dragging': drag || undefined,
    'data-disabled': disabled || undefined,
    ...rest,
    className,
    style,
  }
  const bubble = drag && <div className="lz-slider__bubble">{display}</div>
  if (compact || inline) {
    return (
      <div {...root}>
        {compact && icon && <Icon className="lz-slider__icon" name={icon} />}
        <div className="lz-slider__track" {...handlers}>
          <div className="lz-slider__fill" />
          <div className="lz-slider__rest" />
          <div className="lz-slider__handle" />
          {bubble}
        </div>
        {(compact || showReadout) && <span className="lz-slider__readout">{display}</span>}
      </div>
    )
  }
  return (
    <div {...root}>
      {label && (
        <div className="lz-slider__header">
          <span className="lz-slider__label">{label}</span>
          <span className="lz-slider__value">{display}</span>
        </div>
      )}
      <div className="lz-slider__row">
        <div className="lz-slider__track" {...handlers}>
          {bubble}
          <div className="lz-slider__fill" />
          <div className="lz-slider__rest" />
          <div className="lz-slider__end" />
          {ticks?.map((t) => (
            <div
              key={t}
              className="lz-slider__tick"
              data-over={t * 100 < pct || undefined}
              style={{ '--_t': `${t * 100}%` } as CSSProperties}
            />
          ))}
          <div className="lz-slider__handle" />
        </div>
        {showReadout && <span className="lz-slider__readout">{display}</span>}
      </div>
      {scale && (
        <div className="lz-slider__scale">
          {scale.map((s, i) => (
            <span key={`${s}-${i}`}>{s}</span>
          ))}
        </div>
      )}
      <FormValue name={name} value={value} disabled={disabled} />
    </div>
  )
}
