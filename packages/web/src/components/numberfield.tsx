'use client'
// NumberField: a number typed into a field, written the way the locale writes it ("1 234,5"), with − / + at the end.
// Typing is taken as is and becomes a number on Enter or when focus leaves; ↑ / ↓ (Page keys by ten) and the buttons
// step at once. An empty field is `null`. For a short range that is mostly stepped through, see Stepper.
// Parts: TextField's, under .vsl-field.vsl-number-field · __buttons · __button · __icon. Tokens: see ./field.
import { useLabels, useLocale, useNumberField } from '@unspoken/vessel-ui-core/react'
import type { NumberFormat, LabelsOf } from '@unspoken/vessel-ui-core'
import { writeNumber } from '@unspoken/vessel-ui-core/internal'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { chord, composing } from '../a11y'
import { FormValue, useDisabled, useProblem } from '../form'
import { Icon } from '../Icon'
import { useNumberMode } from '../keyboard'
import { cx, useMergedRef } from '../system'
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
  disabled: off,
  readOnly: fixed,
  suffix,
  name,
  inputProps,
  inputRef,
  className,
  ...field
}: NumberFieldProps) {
  const labels = useLabels('numberField', own)
  const locale = useLocale(ownLocale)
  const [disabled, probe] = useDisabled(off)
  const readOnly = fixed ?? inputProps?.readOnly
  const num = useNumberField({
    ...{ value: valueProp, defaultValue, onChange, min, max, locale, format },
    disabled: disabled || readOnly,
    hideButtons,
  })
  const mode = useNumberMode(min)
  const input = useRef<HTMLInputElement>(null)
  // What is typed or pasted over all of the text is another number, however like the one before it looks.
  const whole = useRef<boolean>(undefined)
  useEffect(() => {
    const el = input.current as HTMLInputElement
    const before = (e: InputEvent) => {
      const known = e.inputType === 'insertText' || e.inputType === 'insertFromPaste'
      whole.current = known ? el.selectionStart === 0 && el.selectionEnd === el.value.length : undefined
    }
    el.addEventListener('beforeinput', before)
    return () => el.removeEventListener('beforeinput', before)
  }, [])
  // Blur and Enter both precede form validation. Keep a required, unreadable draft for correction.
  const invalid = (inputProps?.required ?? field.required) && num.missing && !!num.text.trim()
  const now = invalid ? null : num.now
  useProblem(input, invalid ? labels.format : undefined, num.missing)
  // The browser is told while the text is typed, the user once the field was left.
  const [left, setLeft] = useState(false)
  const { stepTo, release } = num
  const settle = () => {
    setLeft(true)
    if (num.typing && !invalid) num.settle()
  }
  const write = (v: number | null) => writeNumber(v, { locale, format })
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(e)
    if (e.defaultPrevented || composing(e) || readOnly) return
    const d = chord(e) ? undefined : { ArrowUp: step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key]
    if (d !== undefined) {
      e.preventDefault()
      stepTo(d)
      // Enter also submits a form, with the number just typed.
    } else if (e.key === 'Enter') settle()
    else if (e.key === 'Escape' && num.typing) {
      e.preventDefault()
      num.cancel()
    }
  }
  const button = (d: number, icon: string, label: string) => {
    const off = disabled || readOnly || num.atEnd(d)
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
          num.hold(d)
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
      readOnly={readOnly}
      suffix={suffix}
      value={num.text}
      inputRef={useMergedRef(input, inputRef)}
      error={field.error ?? (invalid && left ? labels.format : undefined)}
      onChange={(text) => {
        setLeft(false)
        num.type(text, whole.current)
        whole.current = undefined
      }}
      endAdornment={
        <>
          {suffix && <span className="vsl-text-field__adornment">{suffix}</span>}
          {!hideButtons && (
            <span className="vsl-number-field__buttons">
              {button(-step, 'remove', labels.decrease)}
              {button(step, 'add', labels.increase)}
            </span>
          )}
          <FormValue name={name} value={now} disabled={disabled} probe={probe} onReset={num.reset} />
        </>
      }
      inputProps={{
        inputMode: mode,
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
          settle()
        },
      }}
    />
  )
}
