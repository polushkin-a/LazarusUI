'use client'
// search bar: h42 pill, live match count + clear while typing.
// Tokens: --vsl-search-height 42 · --vsl-search-radius 21 · the field family (./field).
// Parts: .vsl-search-bar · __icon · __input · __count · __clear · __clear-icon.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { type HTMLAttributes, type InputHTMLAttributes, type Ref, useRef } from 'react'
import { composing } from '../a11y'
import { useDisabled, useFormReset } from '../form'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, sc, type StyleProps, useMergedRef } from '../system'
import type { FieldSize } from './field'
import './search.css'

/** The default is left to the token, so a global one still wins. */
const searchSize = (size: FieldSize): CSSVars | undefined =>
  size === 'default' ? undefined : { '--vsl-search-height': sc(size === 'medium' ? 40 : 36) }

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
  icon?: IconSource | null
  disabled?: boolean
  /** Submits the query with a `<form>` under this name. */
  name?: string
  /** Its height: 42, 40 or 36. */
  size?: FieldSize
  /** `clear` names the ✕ button; `placeholder` stands in for the prop. */
  labels?: LabelsOf<'searchBar'>
  inputProps?: NativeProps<InputHTMLAttributes<HTMLInputElement>>
  inputRef?: Ref<HTMLInputElement>
  ref?: Ref<HTMLDivElement>
}

export function SearchBar({
  value: valueProp,
  defaultValue = '',
  onChange,
  onSubmit,
  placeholder: placeholderProp,
  matches,
  icon = 'search',
  disabled: off,
  name,
  size = 'default',
  labels: own,
  inputProps,
  inputRef,
  ...props
}: SearchBarProps) {
  const labels = useLabels('searchBar', own)
  const placeholder = placeholderProp ?? labels.placeholder
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const [disabled, probe] = useDisabled(off)
  const { className, style, rest } = rootProps('vsl-search-bar', props, searchSize(size))
  const input = useRef<HTMLInputElement>(null)
  const ref = useMergedRef(input, inputRef, probe)
  useFormReset(input, reset)
  return (
    // biome-ignore lint/a11y/useSemanticElements: <search> needs Safari 17+; role="search" reaches every browser
    <div role="search" data-disabled={disabled || undefined} {...rest} className={className} style={style}>
      {icon && <Icon className="vsl-search-bar__icon" name={icon} />}
      <input
        className="vsl-search-bar__input"
        type="search"
        name={name}
        disabled={disabled}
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
      {value && matches != null && <span className="vsl-search-bar__count">{matches}</span>}
      {value && (
        <button
          type="button"
          className="vsl-search-bar__clear"
          disabled={disabled}
          onClick={() => {
            setValue('')
            // The button unmounts once the query is empty; hand focus back to the field so it isn't lost.
            input.current?.focus()
          }}
          title={labels.clear}
          aria-label={labels.clear}
        >
          <Icon className="vsl-search-bar__clear-icon" name="cancel" filled />
        </button>
      )}
    </div>
  )
}
