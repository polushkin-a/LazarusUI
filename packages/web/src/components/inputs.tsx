// v2 text entry (canon: Ref - Components §04 Text input, §05 Secret field, §06 Textarea, §07 Numeric
// stepper, §08 Search bar). h44·r14·--s2 base; hover lifts to --s3; focus/error draw a 2px inner ring.
import { useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

// ── Field frame: label above, helper/error below. ──
const FieldWrap = styled.label`
  display: flex;
  flex-direction: column;
  gap: 7px;
`
const Caption = styled.span`
  font-size: 13.5px;
  font-weight: 600;
  color: var(--on);
`
const Req = styled.span`
  color: var(--crit);
`
const Helper = styled.span<{ $err?: boolean }>`
  font-size: 12px;
  color: ${(p) => (p.$err ? 'var(--crit)' : 'var(--on-var)')};
  display: flex;
  align-items: center;
  gap: 5px;
`

const inputCss = `
  height: 44px; box-sizing: border-box; border-radius: 14px; width: 100%;
  background: var(--s2); border: none; outline: none; padding: 0 14px;
  color: var(--on); font-family: var(--font-ui); font-size: 14px; font-weight: 400;
`
// A pill wrapper so a text field can carry a leading icon and a trailing suffix unit around the input.
const Pill = styled.div<{ $err?: boolean; $disabled?: boolean; $pl: number }>`
  height: 44px;
  box-sizing: border-box;
  border-radius: 14px;
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px 0 ${(p) => p.$pl}px;
  box-shadow: ${(p) => (p.$err ? 'inset 0 0 0 2px var(--crit)' : 'none')};
  opacity: ${(p) => (p.$disabled ? 0.45 : 1)};
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$disabled ? 'var(--s2)' : 'var(--s3)')};
  }
  &:focus-within {
    box-shadow: inset 0 0 0 2px ${(p) => (p.$err ? 'var(--crit)' : 'var(--primary)')};
  }
`
const BareInput = styled.input<{ $mono?: boolean }>`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on);
  font-family: ${(p) => (p.$mono ? 'var(--font-mono)' : 'var(--font-ui)')};
  font-size: 14px;
  font-weight: 400;
  &::placeholder {
    color: var(--on-var);
  }
`
const Suffix = styled.span`
  flex: none;
  color: var(--on-var);
  font-size: 14px;
`
export function TextField({
  label,
  required,
  helper,
  error,
  value,
  placeholder,
  icon,
  suffix,
  maxLength,
  disabled,
  onChange,
}: {
  label?: string
  required?: boolean
  helper?: string
  error?: string
  value: string
  placeholder?: string
  icon?: string
  suffix?: string
  maxLength?: number
  disabled?: boolean
  onChange: (v: string) => void
}) {
  const below = error ? (
    <Helper $err>
      <Icon name="error" size={15} color="var(--crit)" />
      {error}
    </Helper>
  ) : maxLength ? (
    <Helper>{`${value.length} / ${maxLength}`}</Helper>
  ) : helper ? (
    <Helper>{helper}</Helper>
  ) : null
  return (
    <FieldWrap>
      {label && (
        <Caption>
          {label}
          {required && <Req> *</Req>}
        </Caption>
      )}
      <Pill $err={!!error} $disabled={disabled} $pl={icon ? 12 : 14}>
        {icon && <Icon name={icon} size={19} color="var(--on-var)" />}
        <BareInput
          $mono={!!suffix}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix && <Suffix>{suffix}</Suffix>}
      </Pill>
      {below}
    </FieldWrap>
  )
}

// ── Textarea: multi-line, a char counter fades in on focus. ──
const Area = styled.textarea<{ $err?: boolean }>`
  ${inputCss}
  height: auto;
  min-height: 104px;
  padding: 14px;
  line-height: 1.5;
  resize: vertical;
  box-shadow: ${(p) => (p.$err ? 'inset 0 0 0 2px var(--crit)' : 'none')};
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: var(--s3);
  }
  &:focus {
    box-shadow: inset 0 0 0 2px ${(p) => (p.$err ? 'var(--crit)' : 'var(--primary)')};
  }
  &::placeholder {
    color: var(--on-var);
  }
`
export function TextArea({
  label,
  value,
  placeholder,
  max,
  error,
  onChange,
}: {
  label?: string
  value: string
  placeholder?: string
  max?: number
  error?: string
  onChange: (v: string) => void
}) {
  const [focus, setFocus] = useState(false)
  return (
    <FieldWrap>
      {label && <Caption>{label}</Caption>}
      <Area
        $err={!!error}
        value={value}
        placeholder={placeholder}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? (
        <Helper $err>
          <Icon name="error" size={15} color="var(--crit)" />
          {error}
        </Helper>
      ) : (
        focus && <Helper>{`${value.length}${max ? ` / ${max}` : ''}`}</Helper>
      )}
    </FieldWrap>
  )
}

// ── Secret field: one --s2 pill. When set it shows the first 4 chars + dots with inline Edit / Remove;
// editing swaps in a masked input with an inline reveal toggle. All controls live inside the pill. ──
const SecretPill = styled.div<{ $focus?: boolean }>`
  height: 44px;
  box-sizing: border-box;
  border-radius: 14px;
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px 0 14px;
  box-shadow: ${(p) => (p.$focus ? 'inset 0 0 0 2px var(--primary)' : 'none')};
`
const Masked = styled.span`
  flex: 1;
  min-width: 0;
  font-family: var(--font-mono);
  font-size: 14px;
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
  font-size: 14px;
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
  padding: 0 6px;
  height: 32px;
  border-radius: 10px;
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 700;
  color: ${(p) => (p.$crit ? 'var(--crit)' : 'var(--primary)')};
  cursor: pointer;
  &:hover {
    background: ${(p) => (p.$crit ? 'var(--crit-c)' : 'var(--s3)')};
  }
`
const EyeBtn = styled.button`
  flex: none;
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  border-radius: 18px;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    background: var(--s3);
    color: var(--on);
  }
`
export function SecretField({
  label,
  value,
  onChange,
  placeholder = 'Paste from the dashboard',
  helper,
  defaultEditing,
}: {
  label?: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  helper?: string
  defaultEditing?: boolean
}) {
  const [editing, setEditing] = useState(defaultEditing ?? value === '')
  const [reveal, setReveal] = useState(false)
  const [focus, setFocus] = useState(false)
  const masked = value.slice(0, 4) + '•'.repeat(Math.max(6, Math.min(16, value.length - 4)))
  return (
    <FieldWrap as="div">
      {label && <Caption>{label}</Caption>}
      {editing ? (
        <SecretPill $focus={focus}>
          <SecretInput
            type={reveal ? 'text' : 'password'}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => {
              setFocus(false)
              if (value) setEditing(false)
            }}
          />
          {value && (
            <EyeBtn
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setReveal((r) => !r)}
              title={reveal ? 'Hide' : 'Show'}
            >
              <Icon name={reveal ? 'visibility_off' : 'visibility'} size={19} color="currentColor" />
            </EyeBtn>
          )}
        </SecretPill>
      ) : (
        <SecretPill>
          <Masked>{masked}</Masked>
          <InlineText onClick={() => setEditing(true)}>Edit</InlineText>
          <InlineText $crit onClick={() => onChange('')}>
            Remove
          </InlineText>
        </SecretPill>
      )}
      {helper && <Helper>{helper}</Helper>}
    </FieldWrap>
  )
}

// ── Search bar: h42 pill, live match count + clear while typing. ──
const SearchWrap = styled.div`
  height: 42px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border-radius: 21px;
  background: var(--s2);
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: var(--s3);
  }
  &:focus-within {
    box-shadow: inset 0 0 0 2px var(--primary);
  }
`
const SearchInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on);
  font-family: var(--font-ui);
  font-size: 14px;
  &::placeholder {
    color: var(--on-var);
  }
`
const MatchCount = styled.span`
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--on-var);
`
const ClearBtn = styled.button`
  border: none;
  background: transparent;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    color: var(--on);
  }
`
export function SearchBar({
  value,
  placeholder = 'Search',
  matches,
  onChange,
}: {
  value: string
  placeholder?: string
  matches?: number
  onChange: (v: string) => void
}) {
  return (
    <SearchWrap>
      <Icon name="search" size={20} color="var(--on-var)" />
      <SearchInput value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {value && matches != null && <MatchCount>{matches}</MatchCount>}
      {value && (
        <ClearBtn onClick={() => onChange('')} title="Clear">
          <Icon name="cancel" size={19} color="currentColor" />
        </ClearBtn>
      )}
    </SearchWrap>
  )
}

// Numeric stepper lives in ./stepper (kept inputs.tsx under the line cap).
