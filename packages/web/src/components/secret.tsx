// v2 secret field (canon: Ref - Components §05): one --s2 pill. When set it shows the first chars + dots with inline
// Edit / Remove; editing swaps in a masked input with an inline reveal toggle. Tokens: see ./field.
import { type InputHTMLAttributes, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rtok, sc } from '../system'
import { FieldFrame, type FieldFrameProps, fieldBg, fieldFs, fieldH, fieldPx, fieldR, fieldRing } from './field'

// ── Secret field: one --s2 pill. When set it shows the first 4 chars + dots with inline Edit / Remove;
// editing swaps in a masked input with an inline reveal toggle. All controls live inside the pill. ──
const SecretPill = styled.div<{ $focus?: boolean }>`
  height: ${fieldH};
  box-sizing: border-box;
  border-radius: ${fieldR};
  background: ${fieldBg};
  display: flex;
  align-items: center;
  gap: ${sc(8)};
  padding: 0 ${sc(8)} 0 ${fieldPx};
  box-shadow: ${(p) => (p.$focus ? `inset 0 0 0 2px ${fieldRing}` : 'none')};
`
const Masked = styled.span`
  flex: 1;
  min-width: 0;
  font-family: var(--font-mono);
  font-size: ${fieldFs};
  letter-spacing: 0.04em;
  color: var(--on);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
const SecretInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on);
  font-family: var(--font-mono);
  font-size: ${fieldFs};
  letter-spacing: 0.04em;
  &::placeholder {
    color: var(--on-var);
    font-family: var(--font-ui);
    letter-spacing: normal;
  }
`
const InlineText = styled.button<{ $crit?: boolean }>`
  flex: none;
  border: none;
  background: transparent;
  padding: 0 ${sc(6)};
  height: ${sc(32)};
  border-radius: ${rtok('field-radius-inner', 10)};
  font-family: var(--font-ui);
  font-size: ${ftok('field-action-font-size', 13)};
  font-weight: 700;
  color: ${(p) => (p.$crit ? 'var(--crit)' : 'var(--primary)')};
  cursor: pointer;
  &:hover {
    background: ${(p) => (p.$crit ? 'var(--crit-c)' : 'var(--s3)')};
  }
`
const EyeBtn = styled.button`
  flex: none;
  width: ${sc(36)};
  height: ${sc(36)};
  border: none;
  background: transparent;
  border-radius: 50%;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    background: var(--s3);
    color: var(--on);
  }
`
export interface SecretFieldProps extends Omit<FieldFrameProps, 'children' | 'meta' | 'as' | 'onChange' | 'ref'> {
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
  ...frame
}: SecretFieldProps) {
  const [editing, setEditing] = useState(defaultEditing ?? value === '')
  const [reveal, setReveal] = useState(false)
  const [focus, setFocus] = useState(false)
  const masked = value.slice(0, visibleChars) + '•'.repeat(Math.max(6, Math.min(16, value.length - visibleChars)))
  const L = { edit: 'Edit', remove: 'Remove', show: 'Show', hide: 'Hide', ...labels }
  return (
    <FieldFrame as="div" {...frame}>
      {editing ? (
        <SecretPill className="lz-SecretField-pill" $focus={focus}>
          <SecretInput
            type={reveal ? 'text' : 'password'}
            value={value}
            placeholder={placeholder}
            name={name}
            aria-label={typeof frame.label === 'string' ? frame.label : undefined}
            {...inputProps}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => {
              setFocus(false)
              if (value) setEditing(false)
            }}
          />
          {value && (
            <EyeBtn
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setReveal((r) => !r)}
              title={reveal ? L.hide : L.show}
              aria-label={reveal ? L.hide : L.show}
            >
              <Icon name={reveal ? 'visibility_off' : 'visibility'} size={sc(19)} color="currentColor" />
            </EyeBtn>
          )}
        </SecretPill>
      ) : (
        <SecretPill className="lz-SecretField-pill">
          <Masked>{masked}</Masked>
          <InlineText type="button" onClick={() => setEditing(true)}>
            {L.edit}
          </InlineText>
          <InlineText type="button" $crit onClick={() => onChange('')}>
            {L.remove}
          </InlineText>
        </SecretPill>
      )}
    </FieldFrame>
  )
}
