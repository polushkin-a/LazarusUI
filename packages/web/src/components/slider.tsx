// v2 Slider (canon: Ref - Components §14). Track 32 two-tone (--primary before the handle, --pc after,
// asymmetric 16/6 radii) with an end-stop dot; a 5×48 handle that thins to 3 while dragging and shows a
// value bubble above. Optional ticks + a detent, a scale row, a wider labelled (Volume) form, and a
// `compact` pill (track 8, handle 3×24, leading icon) for Cell size, and an `inline` row form (track 16, handle
// 4×32, no end dot) for settings rows — the canon page sliders (phone click volume, PC polling interval).
import { type HTMLAttributes, type Ref, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, sc, type Size, type StyleProps, toCss, useControlled } from '../system'
import {
  Big,
  Bubble,
  CBubble,
  CFill,
  CHandle,
  CRest,
  CTrack,
  EndDot,
  Fill,
  HLabel,
  Handle,
  Header,
  IFill,
  IHandle,
  IRest,
  ITrack,
  Pill,
  Readout,
  Rest,
  Row,
  Scale,
  Tick,
  Track,
  Wrap,
} from './slider.styles'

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
  /** Fill colour — any CSS colour or theme var. */
  tone?: string
  /** Width (px or CSS). Same as `width`. */
  w?: Size
  /** Show the value to the right of the track. */
  readout?: boolean
  disabled?: boolean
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
  'aria-label': ariaLabel,
  ...props
}: SliderProps) {
  const [value, onChange] = useControlled(valueProp, defaultValue ?? min, onChangeProp)
  const display = displayProp ?? format(value)
  const wCss = toCss(w)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const [drag, setDrag] = useState(false)
  const c = tone ?? 'var(--primary)'
  const showReadout = readout ?? (!compact && !label)
  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    onChange(Math.round((min + f * (max - min)) / step) * step)
  }
  // Keyboard, as a native range input: arrows by a step, Page keys by a tenth, Home / End to the ends.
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
    onKeyDown: (e: React.KeyboardEvent) => {
      const d = keys[e.key]
      if (d === undefined) return
      e.preventDefault()
      const v = Math.max(min, Math.min(max, Math.round((value + d) / step) * step))
      if (v !== value) onChange(v)
    },
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture?.(e.pointerId)
      setDrag(true)
      at(e)
    },
    onPointerMove: (e: React.PointerEvent) => drag && at(e),
    onPointerUp: () => setDrag(false),
  }
  const { className, style, rest } = rootProps(
    `lz-Slider${compact ? ' lz-Slider--compact' : inline ? ' lz-Slider--inline' : ''}`,
    props,
    disabled ? { opacity: 0.4, pointerEvents: 'none' } : undefined,
  )
  const root = { ...rest, className, style }
  if (compact) {
    return (
      <Pill $w={wCss} {...root}>
        {icon && <Icon name={icon} size={sc(19)} color="var(--on-var)" />}
        <CTrack {...handlers}>
          <CFill $pct={pct} />
          <CRest $pct={pct} />
          <CHandle $pct={pct} $drag={drag} />
          {drag && <CBubble $pct={pct}>{display}</CBubble>}
        </CTrack>
        <Readout $compact>{display}</Readout>
      </Pill>
    )
  }
  if (inline) {
    return (
      <Row {...root} style={{ width: wCss ?? '100%', ...style }}>
        <ITrack {...handlers}>
          <IFill $pct={pct} $c={c} />
          <IRest $pct={pct} />
          <IHandle $pct={pct} $drag={drag} $c={c} />
          {drag && <CBubble $pct={pct}>{display}</CBubble>}
        </ITrack>
        {showReadout && <Readout>{display}</Readout>}
      </Row>
    )
  }
  return (
    <Wrap $w={wCss} {...root}>
      {label && (
        <Header>
          <HLabel>{label}</HLabel>
          <Big $c={c}>{display}</Big>
        </Header>
      )}
      <Row>
        <Track {...handlers}>
          {drag && <Bubble $pct={pct}>{display}</Bubble>}
          <Fill $pct={pct} $c={c} />
          <Rest $pct={pct} />
          <EndDot />
          {ticks?.map((t) => (
            <Tick key={t} $pct={t * 100} $over={t * 100 < pct} />
          ))}
          <Handle $pct={pct} $drag={drag} $c={c} />
        </Track>
        {showReadout && <Readout>{display}</Readout>}
      </Row>
      {scale && (
        <Scale>
          {scale.map((s, i) => (
            <span key={`${s}-${i}`}>{s}</span>
          ))}
        </Scale>
      )}
    </Wrap>
  )
}
