'use client'
// v2 numeric stepper (canon: Ref - Components §07). − value + on a pill; buttons dim at the limits,
// tap the value to type a number.
// Tokens: --lz-stepper-height 44 · --lz-stepper-radius 22 · --lz-stepper-button 36 · --lz-stepper-font-size 17 ·
// --lz-stepper-value-width (64, 84 with a unit). Parts: .lz-stepper[data-unit][data-editing][data-disabled] · __button ·
// __icon · __value · __unit · __input.
import { type HTMLAttributes, type Ref, useState } from 'react'
import { FormValue } from '../a11y'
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
  'aria-label': name = 'Value',
  name: fieldName,
  ...props
}: StepperProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [editing, setEditing] = useState(false)
  const clamp = (v: number) => Math.max(min, Math.min(max, v))
  const dec = labels.decrease ?? 'Decrease'
  const inc = labels.increase ?? 'Increase'
  const vars: CSSVars = { '--lz-stepper-value-width': toCss(valueWidth) }
  const { className, style, rest } = rootProps('lz-stepper', props, vars)
  return (
    // biome-ignore lint/a11y/useSemanticElements: an inline pill, not a form section — a <fieldset> brings UA borders
    <div
      role="group"
      aria-label={name}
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
        disabled={value <= min}
        onClick={() => setValue(clamp(value - step))}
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
          aria-label={name}
          inputMode="decimal"
          defaultValue={value}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={(e) => {
            const n = parse(e.target.value)
            if (!Number.isNaN(n)) setValue(clamp(n))
            setEditing(false)
          }}
        />
      ) : (
        <span
          className="lz-stepper__value"
          role="spinbutton"
          aria-label={name}
          aria-valuetext={`${format(value)}${suffix}`}
          tabIndex={0}
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          onClick={() => setEditing(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') setValue(clamp(value + step))
            else if (e.key === 'ArrowDown') setValue(clamp(value - step))
            else if (e.key === 'Enter') setEditing(true)
          }}
        >
          {format(value)}
          {suffix && <span className="lz-stepper__unit"> {suffix.trim()}</span>}
        </span>
      )}
      <button
        type="button"
        className="lz-stepper__button"
        disabled={value >= max}
        onClick={() => setValue(clamp(value + step))}
        title={inc}
        aria-label={inc}
      >
        <Icon className="lz-stepper__icon" name="add" />
      </button>
      <FormValue name={fieldName} value={value} disabled={disabled} />
    </div>
  )
}
