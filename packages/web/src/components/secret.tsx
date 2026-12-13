'use client'
// v2 secret field (canon: Ref - Components §05): one --s2 pill. When set it shows the first chars + dots with inline
// Edit / Remove; editing swaps in a masked input with an inline reveal toggle. Tokens: see ./field +
// --lz-field-radius-inner 10 · --lz-field-action-font-size 13. Parts: .lz-field.lz-secret-field ·
// __pill[data-focused] · __masked · __input · __action[data-tone] · __eye · __eye-icon.
import { type InputHTMLAttributes, useState } from 'react'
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
  /** How many leading characters stay visible when masked. Default 4. */
  visibleChars?: number
  /** Button labels (i18n). */
  labels?: { edit?: string; remove?: string; show?: string; hide?: string }
  name?: string
  inputProps?: NativeProps<InputHTMLAttributes<HTMLInputElement>>
}

export function SecretField({
  value,
  onChange,
  placeholder = 'Paste from the dashboard',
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
  const ids = useFieldIds(inputProps?.id, required, error)
  const [editing, setEditing] = useState(defaultEditing ?? value === '')
  const [reveal, setReveal] = useState(false)
  const [focus, setFocus] = useState(false)
  const masked = value.slice(0, visibleChars) + '•'.repeat(Math.max(6, Math.min(16, value.length - visibleChars)))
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
        <div className="lz-secret-field__pill" data-focused={focus || undefined}>
          <input
            className="lz-secret-field__input"
            type={reveal ? 'text' : 'password'}
            value={value}
            placeholder={placeholder}
            name={name}
            {...ids.control}
            aria-describedby={error || helper ? ids.desc : undefined}
            {...inputProps}
            id={ids.control.id}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => {
              setFocus(false)
              if (value) setEditing(false)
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
          <button type="button" className="lz-secret-field__action" onClick={() => setEditing(true)}>
            {L.edit}
          </button>
          <button type="button" className="lz-secret-field__action" data-tone="crit" onClick={() => onChange('')}>
            {L.remove}
          </button>
        </div>
      )}
    </FieldFrame>
  )
}
