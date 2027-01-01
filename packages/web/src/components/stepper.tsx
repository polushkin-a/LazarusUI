'use client'
// numeric stepper. − value + on a pill; buttons dim at the limits,
// tap the value to type a number.
// Tokens: --vsl-stepper-height 44 · --vsl-stepper-radius 22 · --vsl-stepper-button 36 · --vsl-stepper-font-size 17 ·
// --vsl-stepper-value-width (64, 84 with a unit). Parts: .vsl-stepper[data-unit][data-editing][data-disabled] ·
// __button · __icon · __value · __unit · __input.
import { useControlled, useLabels, useNumberText } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { clamp as clampTo, numberOf, stepBy } from '@unspoken/vessel-ui-core/internal'
import { type HTMLAttributes, type KeyboardEvent, type Ref, useEffect, useRef, useState } from 'react'
import { chord, composing } from '../a11y'
import { FormValue, useDisabled } from '../form'
import { Icon } from '../Icon'
import { useNumberMode } from '../keyboard'
import { type CSSVars, type NativeProps, type Size, type StyleProps, toCss } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './stepper.css'

export interface StepperProps
  extends StyleProps,
    Omit<ControlFrameProps, 'required'>,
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
  /** Width of the value slot (px or CSS). Default 84 with a unit, 64 without (the `--vsl-stepper-value-width`
   * token). */
  valueWidth?: Size
  /** Turn a typed string into a number (default: a number, with a decimal point or comma). */
  parse?: (s: string) => number
  /** How the value reads. Default: as the VesselProvider's `locale` writes a number. */
  format?: (v: number) => string
  /** Accessible names of the buttons. */
  labels?: LabelsOf<'stepper'>
  /** Accessible name of the value (and the group). Default: the `label`, else `labels.name`. */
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
  disabled: off,
  valueWidth,
  parse = (s) => numberOf(s) ?? Number.NaN,
  format: ownFormat,
  labels: own,
  name: fieldName,
  ...props
}: StepperProps) {
  const labels = useLabels('stepper', own)
  const write = useNumberText()
  const format = ownFormat ?? write
  const [disabled, probe] = useDisabled(off)
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const mode = useNumberMode(min)
  const [editing, setEditing] = useState(false)
  // The text being typed. A form may be sent before it is read: with the number it makes.
  const [draft, setDraft] = useState<string | null>(null)
  // Turned off while a number is typed, it does not take the focus back when it is on again.
  if (disabled && editing) setEditing(false)
  if (!editing && draft !== null) setDraft(null)
  const clamp = (v: number) => clampTo(v, min, max)
  const text = draft ?? String(value)
  const typed = () => {
    const n = draft?.trim() ? parse(draft) : Number.NaN
    return Number.isNaN(n) ? value : clamp(n)
  }
  const dec = labels.decrease
  const inc = labels.increase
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
    if (disabled || chord(e)) return
    if (e.key === 'Enter') {
      // The input takes the focus at once: what is left of this key press would submit the form from it.
      e.preventDefault()
      return setEditing(true)
    }
    const f = KEYS[e.key]
    if (!f) return
    e.preventDefault()
    const v = clamp(f(value))
    if (v !== value) setValue(v)
  }
  const vars: CSSVars = { '--vsl-stepper-value-width': toCss(valueWidth) }
  return (
    <ControlFrame name="vsl-stepper" vars={vars} props={props} inline>
      {({ className, style, rest, a11y }) => {
        const name = {
          ...a11y,
          'aria-label': a11y['aria-label'] ?? (a11y['aria-labelledby'] ? undefined : labels.name),
        }
        return (
          // biome-ignore lint/a11y/useSemanticElements: an inline pill, not a form section — a <fieldset> brings UA borders
          <div
            role="group"
            {...name}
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
              className="vsl-stepper__button"
              // At a limit the button only reads as disabled (aria-disabled): a real `disabled` would drop the keyboard focus
              // that pressed it to <body>.
              disabled={disabled}
              aria-disabled={(!disabled && value <= min) || undefined}
              onClick={() => value > min && setValue(stepBy(value, -step, min, max))}
              title={dec}
              aria-label={dec}
            >
              <Icon className="vsl-stepper__icon" name="remove_bold" />
            </button>
            {editing ? (
              <input
                className="vsl-stepper__input"
                // biome-ignore lint/a11y/noAutofocus: the input only mounts when the user taps the value to type
                autoFocus
                {...name}
                inputMode={mode}
                value={text}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key !== 'Enter' && e.key !== 'Escape') || composing(e)) return
                  e.preventDefault()
                  cancelled.current = e.key === 'Escape'
                  refocus.current = true
                  e.currentTarget.blur()
                }}
                onBlur={() => {
                  const v = typed()
                  if (!cancelled.current && v !== value) setValue(v)
                  cancelled.current = false
                  setEditing(false)
                }}
              />
            ) : (
              <span
                className="vsl-stepper__value"
                ref={valueEl}
                role="spinbutton"
                {...name}
                aria-invalid={props.error ? true : undefined}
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
                {suffix && <span className="vsl-stepper__unit"> {suffix.trim()}</span>}
              </span>
            )}
            <button
              type="button"
              className="vsl-stepper__button"
              disabled={disabled}
              aria-disabled={(!disabled && value >= max) || undefined}
              onClick={() => value < max && setValue(stepBy(value, step, min, max))}
              title={inc}
              aria-label={inc}
            >
              <Icon className="vsl-stepper__icon" name="add_bold" />
            </button>
            <FormValue
              name={fieldName}
              value={typed()}
              disabled={disabled}
              probe={probe}
              onReset={() => {
                setDraft(null)
                reset()
              }}
            />
          </div>
        )
      }}
    </ControlFrame>
  )
}
