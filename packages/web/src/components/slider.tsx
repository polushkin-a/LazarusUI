'use client'
// Slider. Track 32 two-tone (--vsl-primary before the handle, --vsl-pc after,
// asymmetric 16/6 radii) with an end-stop dot; a 5×48 handle that thins to 3 while dragging and shows a
// value bubble above. Optional ticks + a detent, a scale row, a wider labelled (Volume) form, and a
// `compact` pill (track 8, handle 3×24, leading icon) for Cell size, and an `inline` row form (track 16, handle
// 4×32, no end dot) for settings rows — compact sliders that sit inside a settings row.
// Parts: .vsl-slider[data-variant][data-dragging][data-disabled] · __header · __label · __value · __row · __icon ·
// __track · __fill · __rest · __end · __tick[data-over] · __handle · __bubble · __readout · __scale.
// Tokens: --vsl-slider-fill (--vsl-primary) · --vsl-slider-rest (--vsl-pc) · --vsl-slider-width (100%) ·
// --vsl-label-font-size.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import { oklch } from '@vessel-ui/core'
import { hueStops } from '@vessel-ui/core/internal'
import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import { FormValue } from '../form'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, toCss } from '../system'
import { useRangeTrack } from '../useRangeTrack'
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
  /** The settings-row form: track 16, handle 4×32, no end dot . */
  inline?: boolean
  icon?: IconSource
  /** Tick marks at fractions 0–1. */
  ticks?: number[]
  /** Labels under the track, spread evenly. */
  scale?: string[]
  /** A title row above with the value big on the right. Also the accessible name. */
  label?: string
  /** Accessible name without a visible title (the slider itself gets it). Default: `label`, else `'Value'`. */
  'aria-label'?: string
  /** Fill colour — any CSS colour or theme var (`--vsl-slider-fill`), or a function that picks it for the value. */
  color?: string | ((v: number) => string)
  /** Of the control. Default 100% (`--vsl-slider-width`). */
  width?: Size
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
  color,
  width,
  readout,
  disabled,
  name,
  'aria-label': ariaLabel,
  ...props
}: SliderProps) {
  const labels = useLabels('slider')
  const [value, onChange, reset] = useControlled(valueProp, defaultValue ?? min, onChangeProp)
  const display = displayProp ?? format(value)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const { dragging: drag, handlers: track } = useRangeTrack({ value, min, max, step, onChange, inert: disabled })
  const showReadout = readout ?? (!compact && !label)
  const handlers = {
    role: 'slider',
    tabIndex: disabled ? -1 : 0,
    'aria-label': ariaLabel ?? label ?? labels.name,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value,
    'aria-valuetext': display,
    'aria-disabled': disabled || undefined,
    ...track,
  }
  const vars: CSSVars = {
    '--_pct': `${pct}%`,
    '--vsl-slider-fill': typeof color === 'function' ? color(value) : color,
    '--vsl-slider-width': toCss(width),
  }
  const { className, style, rest } = rootProps('vsl-slider', props, vars)
  const root = {
    'data-variant': compact ? 'compact' : inline ? 'inline' : 'default',
    'data-dragging': drag || undefined,
    'data-disabled': disabled || undefined,
    ...rest,
    className,
    style,
  }
  const bubble = drag && <div className="vsl-slider__bubble">{display}</div>
  if (compact || inline) {
    return (
      <div {...root}>
        {compact && icon && <Icon className="vsl-slider__icon" name={icon} />}
        <div className="vsl-slider__track" {...handlers}>
          <div className="vsl-slider__fill" />
          <div className="vsl-slider__rest" />
          <div className="vsl-slider__handle" />
          {bubble}
        </div>
        {(compact || showReadout) && <span className="vsl-slider__readout">{display}</span>}
        <FormValue name={name} value={value} disabled={disabled} onReset={reset} />
      </div>
    )
  }
  return (
    <div {...root}>
      {label && (
        <div className="vsl-slider__header">
          <span className="vsl-slider__label">{label}</span>
          <span className="vsl-slider__value">{display}</span>
        </div>
      )}
      <div className="vsl-slider__row">
        <div className="vsl-slider__track" {...handlers}>
          {bubble}
          <div className="vsl-slider__fill" />
          <div className="vsl-slider__rest" />
          <div className="vsl-slider__end" />
          {ticks?.map((t) => (
            <div
              key={t}
              className="vsl-slider__tick"
              data-over={t * 100 < pct || undefined}
              style={{ '--_t': `${t * 100}%` } as CSSProperties}
            />
          ))}
          <div className="vsl-slider__handle" />
        </div>
        {showReadout && <span className="vsl-slider__readout">{display}</span>}
      </div>
      {scale && (
        <div className="vsl-slider__scale">
          {scale.map((s, i) => (
            <span key={`${s}-${i}`}>{s}</span>
          ))}
        </div>
      )}
      <FormValue name={name} value={value} disabled={disabled} onReset={reset} />
    </div>
  )
}

export interface HueSliderProps
  extends Omit<SliderProps, 'min' | 'max' | 'compact' | 'inline' | 'icon' | 'ticks' | 'color'> {
  /** Chroma of the track and the swatch (oklch, 0–0.37). Default 0.15. */
  chroma?: number
  /** Lightness of the track and the swatch (oklch, 0–1). Default 0.7. */
  lightness?: number
}

/**
 * A hue picker, 0–360°: the Slider on a rainbow track (the hue circle at one oklch lightness and chroma) with a
 * handle painted the picked hue (the value text stays `--vsl-on`, readable on any surface). Same keys, forms
 * submission and a11y as Slider. Parts: Slider's, under .vsl-slider[data-hue]. Token: --vsl-hue-track (the track's
 * background).
 */
export function HueSlider({
  chroma = 0.15,
  lightness = 0.7,
  format = (v) => `${v}°`,
  style,
  ...props
}: HueSliderProps) {
  const swatch = (h: number) => oklch(lightness, chroma, h)
  const track = `linear-gradient(to right, ${hueStops(chroma, lightness).join(', ')})`
  return (
    <Slider
      {...props}
      data-hue=""
      min={0}
      max={360}
      format={format}
      color={swatch}
      style={{ '--vsl-hue-track': track, ...style } as CSSProperties}
    />
  )
}
