'use client'
// v2 search bar (canon: Ref - Components §08): h42 pill, live match count + clear while typing.
// Tokens: --lz-search-height 42 · --lz-search-radius 21 · the field family (./field).
// Parts: .lz-search-bar · __icon · __input · __count · __clear · __clear-icon.
import { type HTMLAttributes, type InputHTMLAttributes, type Ref, useRef } from 'react'
import { composing } from '../a11y'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled, useMergedRef } from '../system'
import './search.css'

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
  const { className, style, rest } = rootProps('lz-search-bar', props)
  const own = useRef<HTMLInputElement>(null)
  const ref = useMergedRef(own, inputRef)
  return (
    // biome-ignore lint/a11y/useSemanticElements: <search> needs Safari 17+; role="search" reaches every browser
    <div role="search" {...rest} className={className} style={style}>
      {icon && <Icon className="lz-search-bar__icon" name={icon} />}
      <input
        className="lz-search-bar__input"
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        {...inputProps}
        ref={ref}
        onChange={(e) => {
          inputProps?.onChange?.(e)
          setValue(e.target.value)
        }}
        onKeyDown={(e) => {
          inputProps?.onKeyDown?.(e)
          if (e.key === 'Enter' && !composing(e)) onSubmit?.(value)
        }}
      />
      {value && matches != null && <span className="lz-search-bar__count">{matches}</span>}
      {value && (
        <button
          type="button"
          className="lz-search-bar__clear"
          onClick={() => {
            setValue('')
            // The button unmounts once the query is empty; hand focus back to the field so it isn't lost.
            own.current?.focus()
          }}
          title={clearLabel}
          aria-label={clearLabel}
        >
          <Icon className="lz-search-bar__clear-icon" name="cancel" />
        </button>
      )}
    </div>
  )
}
