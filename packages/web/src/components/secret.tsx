'use client'
// secret field: one --vsl-s2 pill. When set it shows the first chars + dots with inline
// Edit / Remove; editing swaps in a masked input with an inline reveal toggle. Tokens: see ./field +
// --vsl-field-radius-inner 10 · --vsl-field-action-font-size 13. Parts: .vsl-field.vsl-secret-field ·
// __pill[data-focused] · __masked · __input · __action[data-tone] · __eye · __eye-icon.
import { useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import { maskSecret } from '@vessel-ui/core/internal'
import { type InputHTMLAttributes, useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { cx, type NativeProps } from '../system'
import { FieldFrame, type FieldFrameProps } from './field'
import { useFieldIds } from './textfield'
import './secret.css'

export interface SecretFieldProps
  extends Omit<FieldFrameProps, 'children' | 'meta' | 'as' | 'onChange' | 'ref' | 'htmlFor' | 'descriptionId'> {
  /** The secret. Controlled. */
  value: string
  onChange: (v: string) => void
  placeholder?: string
  /** Start in edit mode (default: only when empty). */
  defaultEditing?: boolean
  /** How many leading characters stay visible when masked (only on a secret at least 3× as long). Default 4. */
  visibleChars?: number
  /** Button labels. */
  labels?: LabelsOf<'secretField'>
  name?: string
  inputProps?: NativeProps<InputHTMLAttributes<HTMLInputElement>>
}

export function SecretField({
  value,
  onChange,
  placeholder,
  defaultEditing,
  visibleChars = 4,
  labels: own,
  name,
  inputProps,
  className,
  error,
  helper,
  required,
  'aria-label': ariaLabel,
  ...frame
}: SecretFieldProps) {
  const labels = useLabels('secretField', own)
  const ids = useFieldIds(inputProps?.id, required, error, helper)
  const [editingOwn, setEditing] = useState(defaultEditing ?? value === '')
  // Nothing to mask once the secret is cleared — by Remove or by the app: an empty value opens the input, and it
  // stays open while the new secret is typed (until the field loses focus), not only while it is empty.
  if (value === '' && !editingOwn) setEditing(true)
  const editing = editingOwn || value === ''
  const [reveal, setReveal] = useState(false)
  const [focus, setFocus] = useState(false)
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
  const masked = maskSecret(value, visibleChars)
  return (
    <FieldFrame
      {...frame}
      {...ids.frame}
      error={error}
      helper={helper}
      required={required}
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
            aria-label={ariaLabel}
            {...ids.control}
            {...inputProps}
            ref={input}
            id={ids.control.id}
            onChange={(e) => {
              inputProps?.onChange?.(e)
              onChange(e.target.value)
            }}
          />
          {value && (
            <button
              type="button"
              className="vsl-secret-field__eye"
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
          aria-label={ariaLabel ?? (typeof frame.label === 'string' ? frame.label : undefined)}
        >
          <span className="vsl-secret-field__masked">{masked}</span>
          <button type="button" className="vsl-secret-field__action" onClick={open}>
            {labels.edit}
          </button>
          <button
            type="button"
            className="vsl-secret-field__action"
            data-tone="crit"
            onClick={() => {
              focusInput.current = true
              setEditing(true) // the new secret is typed here: its first key must not mask it again
              onChange('')
            }}
          >
            {labels.remove}
          </button>
        </div>
      )}
    </FieldFrame>
  )
}
