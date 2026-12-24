'use client'
// NumberField: a number typed into a field, written the way the locale writes it ("1 234,5"), with − / + at the end.
// Typing is taken as is and becomes a number on Enter or when focus leaves; ↑ / ↓ (Page keys by ten) and the buttons
// step at once. An empty field is `null`. For a short range that is mostly stepped through, see Stepper.
// Parts: TextField's, under .vsl-field.vsl-number-field · __buttons · __button · __icon. Tokens: see ./field.
import type { NumberFormat, LabelsOf } from '@vessel-ui/core'
import { readNumber, stepNumber, writeNumber } from '@vessel-ui/core/internal'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { useLabels, useLocale } from '../config'
import { composing } from '../a11y'
import { FormValue } from '../form'
import { Icon } from '../Icon'
import { cx, useControlled } from '../system'
import { TextField, type TextFieldProps } from './textfield'
import './numberfield.css'

export interface NumberFieldProps
  extends Omit<
      TextFieldProps,
      'value' | 'defaultValue' | 'onChange' | 'maxLength' | 'type' | 'endAdornment' | 'autoFocus'
    >,
    NumberFormat {
  /** Controlled value, `null` when empty; leave out (with `defaultValue`) for an uncontrolled field. */
  value?: number | null
  defaultValue?: number | null
  /** Fires on a step at once, for a typed number on Enter or when focus leaves the field. */
  onChange?: (v: number | null) => void
  min?: number
  max?: number
  step?: number
  /** Leave out − and +. */
  hideButtons?: boolean
  /** Accessible names of the buttons. */
  labels?: LabelsOf<'numberField'>
}

export function NumberField({
  value: valueProp,
  defaultValue = null,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  locale: ownLocale,
  format,
  hideButtons,
  labels: own,
  disabled,
  suffix,
  name,
  inputProps,
  className,
  ...field
}: NumberFieldProps) {
  const labels = useLabels('numberField', own)
  const locale = useLocale(ownLocale)
  const [value, setValue, reset] = useControlled<number | null>(valueProp, defaultValue, onChange)
  // What is being typed; `null` while the field shows its value.
  const [draft, setDraft] = useState<string | null>(null)
  const write = (v: number | null) => writeNumber(v, { locale, format })
  const put = (v: number | null) => {
    setDraft(null)
    if (v !== value) setValue(v)
  }
  const now = draft === null ? value : readNumber(draft, value, { locale, format, min, max })
  const stepTo = (d: number) => put(stepNumber(now, d, min, max))

  // Held down, a button goes on stepping. The timer runs the newest `stepTo`.
  const latest = useRef(stepTo)
  latest.current = stepTo
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const way = useRef(0)
  const release = () => clearTimeout(timer.current)
  useEffect(() => release, [])
  // At a limit, or with the field, the button is disabled, and a disabled button hears no release.
  useEffect(() => {
    if (disabled || (now !== null && (way.current > 0 ? now >= max : now <= min))) release()
  }, [now, min, max, disabled])
  const hold = (d: number) => {
    way.current = d
    latest.current(d)
    const again = () => {
      latest.current(d)
      timer.current = setTimeout(again, 60)
    }
    timer.current = setTimeout(again, 400)
  }

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(e)
    if (e.defaultPrevented || composing(e) || inputProps?.readOnly) return
    const d = { ArrowUp: step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key]
    if (d !== undefined) {
      e.preventDefault()
      stepTo(d)
      // Enter also submits a form, with the number just typed.
    } else if (e.key === 'Enter') put(now)
    else if (e.key === 'Escape' && draft !== null) {
      e.preventDefault()
      setDraft(null)
    }
  }
  const button = (d: number, icon: string, label: string) => {
    const off = disabled || inputProps?.readOnly || (now !== null && (d > 0 ? now >= max : now <= min))
    return (
      <button
        type="button"
        className="vsl-number-field__button"
        // The field itself steps with ↑ and ↓, so Tab passes the buttons by (APG spinbutton).
        tabIndex={-1}
        disabled={off}
        aria-label={label}
        title={label}
        // The field keeps focus, and a phone its keyboard as it was.
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault()
          hold(d)
        }}
        onMouseDown={(e) => e.preventDefault()}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        // A press that is no pointer: a screen reader, voice control.
        onClick={(e) => e.detail === 0 && stepTo(d)}
      >
        <Icon className="vsl-number-field__icon" name={icon} />
      </button>
    )
  }
  return (
    <TextField
      {...field}
      className={cx('vsl-number-field', className)}
      disabled={disabled}
      suffix={suffix}
      value={draft ?? write(value)}
      onChange={setDraft}
      endAdornment={
        <>
          {suffix && <span className="vsl-text-field__adornment">{suffix}</span>}
          {!hideButtons && (
            <span className="vsl-number-field__buttons">
              {button(-step, 'remove', labels.decrease)}
              {button(step, 'add', labels.increase)}
            </span>
          )}
          <FormValue
            name={name}
            value={now}
            disabled={disabled}
            onReset={() => {
              setDraft(null)
              reset()
            }}
          />
        </>
      }
      inputProps={{
        inputMode: 'decimal',
        autoComplete: 'off',
        ...inputProps,
        role: 'spinbutton',
        'aria-valuenow': now ?? undefined,
        'aria-valuetext': now === null ? undefined : `${write(now)}${suffix ? ` ${suffix}` : ''}`,
        'aria-valuemin': Number.isFinite(min) ? min : undefined,
        'aria-valuemax': Number.isFinite(max) ? max : undefined,
        onKeyDown: onKey,
        onBlur: (e) => {
          inputProps?.onBlur?.(e)
          if (draft !== null) put(now)
        },
      }}
    />
  )
}
