'use client'
// v2 numeric stepper (canon: Ref - Components §07). − value + on a pill; buttons dim at the limits,
// tap the value to type a number.
// Tokens: --lz-stepper-height 44 · --lz-stepper-radius 22 · --lz-stepper-button 36 · --lz-stepper-font-size 17 ·
// --lz-stepper-value-width (64, 84 with a unit). Parts: .lz-stepper[data-unit][data-editing][data-disabled] · __button ·
// __icon · __value · __unit · __input.
import { clamp as clampTo, stepBy } from '@lazarus-ui/core'
import { type HTMLAttributes, type KeyboardEvent, type Ref, useEffect, useRef, useState } from 'react'
import { composing, FormValue } from '../a11y'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, toCss, useControlled } from '../system'
import './stepper.css'

export interface StepperProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled stepper. */
  value?: number
  defaultValue?: number
  onChange?: (v: number) => void
  min?: number
  max?: number
  step?: number
  /** Unit after the number (`ms`, `%`). */
  suffix?: string
  disabled?: boolean
  /** Width of the value slot (px or CSS). Default 84 with a unit, 64 without (the `--lz-stepper-value-width` token). */
  valueWidth?: Size
  /** Turn a typed string into a number (default `Number`). */
  parse?: (s: string) => number
  /** How the value reads (default as-is). */
  format?: (v: number) => string
  /** Accessible names of the buttons. */
  labels?: { decrease?: string; increase?: string }
  /** Accessible name of the value (and the group). Default `'Value'`. */
  'aria-label'?: string
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}

export function Stepper({
  value: valueProp,
  defaultValue = 0,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  suffix = '',
  disabled,
  valueWidth,
  parse = Number,
  format = String,
  labels = {},
  'aria-label': label = 'Value',
  name: fieldName,
  ...props
}: StepperProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [editing, setEditing] = useState(false)
  const clamp = (v: number) => clampTo(v, min, max)
  const dec = labels.decrease ?? 'Decrease'
  const inc = labels.increase ?? 'Increase'
  // Typing ends with Enter (commit) or Esc (cancel): focus goes back to the value, not to <body>.
  const valueEl = useRef<HTMLSpanElement>(null)
  const refocus = useRef(false)
  const cancelled = useRef(false)
  useEffect(() => {
    if (!editing && refocus.current) valueEl.current?.focus()
    refocus.current = false
  }, [editing])
  // As an APG spinbutton: ↑ / ↓ by a step, Page keys by ten, Home / End to the limits, Enter to type.
  const KEYS: Record<string, (v: number) => number> = {
    ArrowUp: (v) => stepBy(v, step, min, max),
    ArrowDown: (v) => stepBy(v, -step, min, max),
    PageUp: (v) => stepBy(v, step * 10, min, max),
    PageDown: (v) => stepBy(v, -step * 10, min, max),
    Home: () => min,
    End: () => max,
  }
  const onValueKey = (e: KeyboardEvent) => {
    if (disabled) return
    if (e.key === 'Enter') return setEditing(true)
    const f = KEYS[e.key]
    if (!f) return
    e.preventDefault()
    const v = clamp(f(value))
    if (v !== value) setValue(v)
  }
  const vars: CSSVars = { '--lz-stepper-value-width': toCss(valueWidth) }
  const { className, style, rest } = rootProps('lz-stepper', props, vars)
  return (
    // biome-ignore lint/a11y/useSemanticElements: an inline pill, not a form section — a <fieldset> brings UA borders
    <div
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-unit={suffix ? '' : undefined}
      data-editing={editing || undefined}
      data-disabled={disabled || undefined}
      {...rest}
      className={className}
      style={style}
    >
      <button
        type="button"
        className="lz-stepper__button"
        // At a limit the button only reads as disabled (aria-disabled): a real `disabled` would drop the keyboard focus
        // that pressed it to <body>.
        disabled={disabled}
        aria-disabled={(!disabled && value <= min) || undefined}
        onClick={() => value > min && setValue(stepBy(value, -step, min, max))}
        title={dec}
        aria-label={dec}
      >
        <Icon className="lz-stepper__icon" name="remove" />
      </button>
      {editing ? (
        <input
          className="lz-stepper__input"
          // biome-ignore lint/a11y/noAutofocus: the input only mounts when the user taps the value to type
          autoFocus
          aria-label={label}
          inputMode="decimal"
          defaultValue={value}
          onKeyDown={(e) => {
            if ((e.key !== 'Enter' && e.key !== 'Escape') || composing(e)) return
            e.preventDefault()
            cancelled.current = e.key === 'Escape'
            refocus.current = true
            e.currentTarget.blur()
          }}
          onBlur={(e) => {
            const n = parse(e.target.value)
            if (!cancelled.current && e.target.value.trim() !== '' && !Number.isNaN(n)) {
              const v = clamp(n)
              if (v !== value) setValue(v)
            }
            cancelled.current = false
            setEditing(false)
          }}
        />
      ) : (
        <span
          className="lz-stepper__value"
          ref={valueEl}
          role="spinbutton"
          aria-label={label}
          aria-valuetext={`${format(value)}${suffix}`}
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled || undefined}
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          onClick={disabled ? undefined : () => setEditing(true)}
          onKeyDown={onValueKey}
        >
          {format(value)}
          {suffix && <span className="lz-stepper__unit"> {suffix.trim()}</span>}
        </span>
      )}
      <button
        type="button"
        className="lz-stepper__button"
        disabled={disabled}
        aria-disabled={(!disabled && value >= max) || undefined}
        onClick={() => value < max && setValue(stepBy(value, step, min, max))}
        title={inc}
        aria-label={inc}
      >
        <Icon className="lz-stepper__icon" name="add" />
      </button>
      <FormValue name={fieldName} value={value} disabled={disabled} />
    </div>
  )
}
