// v2 search bar (canon: Ref - Components §08): h42 pill, live match count + clear while typing.
// Tokens: --lz-search-height 42 · --lz-search-radius 21 · the field family (./field).
import type { HTMLAttributes, InputHTMLAttributes, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok, useControlled } from '../system'
import { fieldBg, fieldBgHover, fieldFs, fieldPx, fieldRing } from './field'

// ── Search bar: h42 pill, live match count + clear while typing. ──
const SearchWrap = styled.div`
  height: ${tok('search-height', 42)};
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: ${sc(10)};
  padding: 0 ${fieldPx};
  border-radius: ${rtok('search-radius', 21)};
  background: ${fieldBg};
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: ${fieldBgHover};
  }
  &:focus-within {
    box-shadow: inset 0 0 0 2px ${fieldRing};
  }
`
const SearchInput = styled.input`
  &::-webkit-search-cancel-button {
    display: none;
  }
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on);
  font-family: var(--font-ui);
  font-size: ${fieldFs};
  &::placeholder {
    color: var(--on-var);
  }
`
const MatchCount = styled.span`
  font-family: var(--font-mono);
  font-size: ${ftok('helper-font-size', 12)};
  color: var(--on-var);
`
const ClearBtn = styled.button`
  border: none;
  padding: 0;
  background: transparent;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    color: var(--on);
  }
`
export interface SearchBarProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'onSubmit'> {
  /** Controlled query. Leave out for an uncontrolled bar. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Fires on Enter. */
  onSubmit?: (v: string) => void
  placeholder?: string
  /** Live match count shown while typing. */
  matches?: number
  /** Leading icon (default `search`); `null` hides it. */
  icon?: string | null
  /** Accessible name for the clear button. */
  clearLabel?: string
  inputProps?: NativeProps<InputHTMLAttributes<HTMLInputElement>>
  inputRef?: Ref<HTMLInputElement>
  ref?: Ref<HTMLDivElement>
}

export function SearchBar({
  value: valueProp,
  defaultValue = '',
  onChange,
  onSubmit,
  placeholder = 'Search',
  matches,
  icon = 'search',
  clearLabel = 'Clear',
  inputProps,
  inputRef,
  ...props
}: SearchBarProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const { className, style, rest } = rootProps('lz-SearchBar', props)
  return (
    <SearchWrap role="search" {...rest} className={className} style={style}>
      {icon && <Icon name={icon} size={sc(20)} color="var(--on-var)" />}
      <SearchInput
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        {...inputProps}
        ref={inputRef}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          inputProps?.onKeyDown?.(e)
          if (e.key === 'Enter') onSubmit?.(value)
        }}
      />
      {value && matches != null && <MatchCount>{matches}</MatchCount>}
      {value && (
        <ClearBtn type="button" onClick={() => setValue('')} title={clearLabel} aria-label={clearLabel}>
          <Icon name="cancel" size={sc(19)} color="currentColor" />
        </ClearBtn>
      )}
    </SearchWrap>
  )
}
