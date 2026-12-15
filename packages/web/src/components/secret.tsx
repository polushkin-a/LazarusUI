'use client'
// v2 secret field (canon: Ref - Components §05): one --s2 pill. When set it shows the first chars + dots with inline
// Edit / Remove; editing swaps in a masked input with an inline reveal toggle. Tokens: see ./field +
// --lz-field-radius-inner 10 · --lz-field-action-font-size 13. Parts: .lz-field.lz-secret-field ·
// __pill[data-focused] · __masked · __input · __action[data-tone] · __eye · __eye-icon.
import { maskSecret } from '@lazarus-ui/core'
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
  /** Button labels (i18n). */
  labels?: { edit?: string; remove?: string; show?: string; hide?: string }
  name?: string
  inputProps?: NativeProps<InputHTMLAttributes<HTMLInputElement>>
}

export function SecretField({
  value,
  onChange,
  placeholder,
  defaultEditing,
  visibleChars = 4,
  labels = {},
  name,
  inputProps,
  className,
  error,
  helper,
  required,
  ...frame
}: SecretFieldProps) {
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
  const L = { edit: 'Edit', remove: 'Remove', show: 'Show', hide: 'Hide', ...labels }
  return (
    <FieldFrame
      {...frame}
      {...ids.frame}
      error={error}
      helper={helper}
      required={required}
      className={cx('lz-secret-field', className)}
    >
      {editing ? (
        // biome-ignore lint/a11y/noStaticElementInteractions: focus / blur bubble from the input and the eye button inside
        <div
          className="lz-secret-field__pill"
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
            className="lz-secret-field__input"
            type={reveal ? 'text' : 'password'}
            value={value}
            placeholder={placeholder}
            name={name}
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
              className="lz-secret-field__eye"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setReveal((r) => !r)}
              title={reveal ? L.hide : L.show}
              aria-label={reveal ? L.hide : L.show}
            >
              <Icon className="lz-secret-field__eye-icon" name={reveal ? 'visibility_off' : 'visibility'} />
            </button>
          )}
        </div>
      ) : (
        // biome-ignore lint/a11y/useSemanticElements: a <fieldset> would bring UA borders; this just names the pill
        <div
          className="lz-secret-field__pill"
          role="group"
          aria-label={typeof frame.label === 'string' ? frame.label : undefined}
        >
          <span className="lz-secret-field__masked">{masked}</span>
          <button type="button" className="lz-secret-field__action" onClick={open}>
            {L.edit}
          </button>
          <button
            type="button"
            className="lz-secret-field__action"
            data-tone="crit"
            onClick={() => {
              focusInput.current = true
              setEditing(true) // the new secret is typed here: its first key must not mask it again
              onChange('')
            }}
          >
            {L.remove}
          </button>
        </div>
      )}
    </FieldFrame>
  )
}
