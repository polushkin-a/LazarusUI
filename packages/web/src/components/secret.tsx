'use client'
// secret field: one --vsl-s2 pill. When set it shows the first chars + dots with inline
// Edit / Remove; editing swaps in a masked input with an inline reveal toggle. Tokens: see ./field +
// --vsl-field-radius-inner 10 · --vsl-field-action-font-size 13. Parts: .vsl-field.vsl-secret-field ·
// __pill[data-focused] · __masked · __input · __action[data-tone] · __eye · __eye-icon.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { maskSecret } from '@unspoken/vessel-ui-core/internal'
import { type InputHTMLAttributes, useEffect, useRef, useState } from 'react'
import { FormValue, useDisabled } from '../form'
import { Icon } from '../Icon'
import { cx, type NativeProps } from '../system'
import { FieldFrame, type FieldFrameProps } from './field'
import { useFieldIds } from './textfield'
import './secret.css'

export interface SecretFieldProps
  extends Omit<
    FieldFrameProps,
    'children' | 'meta' | 'as' | 'onChange' | 'defaultValue' | 'ref' | 'htmlFor' | 'descriptionId'
  > {
  /** The secret (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled field. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  placeholder?: string
  /** Start in edit mode (default: only when empty). */
  defaultEditing?: boolean
  /** How many leading characters stay visible when masked (only on a secret at least 3× as long). Default 4. */
  visibleChars?: number
  /** Button labels. */
  labels?: LabelsOf<'secretField'>
  /** Submits the secret with a `<form>` under this name, masked or not. */
  name?: string
  disabled?: boolean
  inputProps?: NativeProps<InputHTMLAttributes<HTMLInputElement>>
}

export function SecretField({
  value: valueProp,
  defaultValue = '',
  onChange,
  placeholder,
  defaultEditing,
  visibleChars = 4,
  labels: own,
  name,
  disabled: off,
  inputProps,
  className,
  error,
  helper,
  required,
  'aria-label': ariaLabel,
  ...frame
}: SecretFieldProps) {
  const labels = useLabels('secretField', own)
  const [disabled, probe] = useDisabled(off)
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const ids = useFieldIds(inputProps, required, error, helper)
  const [editingOwn, setEditing] = useState(defaultEditing ?? value === '')
  // Nothing to mask once the secret is cleared — by Remove or by the app: an empty value opens the input, and it
  // stays open while the new secret is typed (until the field loses focus), not only while it is empty.
  if (value === '' && !editingOwn) setEditing(true)
  const editing = editingOwn || value === ''
  const [reveal, setReveal] = useState(false)
  const [focus, setFocus] = useState(false)
  // Turned off while it shows the secret, it hides it.
  if (disabled && reveal) setReveal(false)
  // Edit / Remove unmount the button that had focus: hand it to the input they open instead of dropping it on <body>.
  const input = useRef<HTMLInputElement>(null)
  const focusInput = useRef(false)
  useEffect(() => {
    if (editing && focusInput.current) input.current?.focus()
    focusInput.current = false
  }, [editing])
  const open = () => {
    focusInput.current = true
    setEditing(true)
  }
  const labelledby = !ariaLabel && frame.label != null ? `${ids.control.id}-label` : undefined
  const masked = maskSecret(value, visibleChars)
  return (
    <FieldFrame
      {...frame}
      {...ids.frame}
      error={error}
      helper={helper}
      required={required}
      data-disabled={disabled || undefined}
      className={cx('vsl-secret-field', className)}
    >
      {editing ? (
        // biome-ignore lint/a11y/noStaticElementInteractions: focus / blur bubble from the input and the eye button inside
        <div
          className="vsl-secret-field__pill"
          data-focused={focus || undefined}
          onFocus={() => setFocus(true)}
          // Leaving the pill (not moving from the input to the eye button) masks a set secret again.
          onBlur={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
            setFocus(false)
            setReveal(false)
            if (value) setEditing(false)
          }}
        >
          <input
            className="vsl-secret-field__input"
            type={reveal ? 'text' : 'password'}
            value={value}
            placeholder={placeholder}
            name={name}
            disabled={disabled}
            aria-label={ariaLabel}
            // A key or a token: nothing to suggest, correct or send to a spelling service while it is shown.
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            {...ids.control}
            {...inputProps}
            ref={input}
            id={ids.control.id}
            aria-describedby={ids.control['aria-describedby']}
            onChange={(e) => {
              inputProps?.onChange?.(e)
              setValue(e.target.value)
            }}
          />
          {value && (
            <button
              type="button"
              className="vsl-secret-field__eye"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setReveal((r) => !r)}
              title={reveal ? labels.hide : labels.show}
              aria-label={reveal ? labels.hide : labels.show}
            >
              <Icon className="vsl-secret-field__eye-icon" name={reveal ? 'visibility_off' : 'visibility'} />
            </button>
          )}
        </div>
      ) : (
        // biome-ignore lint/a11y/useSemanticElements: a <fieldset> would bring UA borders; this just names the pill
        <div
          className="vsl-secret-field__pill"
          role="group"
          aria-label={ariaLabel}
          aria-labelledby={labelledby}
          aria-describedby={ids.control['aria-describedby']}
        >
          <span className="vsl-secret-field__masked">{masked}</span>
          <button type="button" className="vsl-secret-field__action" disabled={disabled} onClick={open}>
            {labels.edit}
          </button>
          <button
            type="button"
            className="vsl-secret-field__action"
            data-tone="crit"
            disabled={disabled}
            onClick={() => {
              focusInput.current = true
              setEditing(true) // the new secret is typed here: its first key must not mask it again
              setValue('')
            }}
          >
            {labels.remove}
          </button>
        </div>
      )}
      {/* Masked, the secret still belongs to the form. */}
      <FormValue
        name={editing ? undefined : name}
        value={value}
        disabled={disabled}
        probe={probe}
        onReset={() => {
          reset()
          setEditing(defaultEditing ?? (valueProp ?? defaultValue) === '')
        }}
      />
    </FieldFrame>
  )
}
