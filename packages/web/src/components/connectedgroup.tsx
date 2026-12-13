'use client'
// v2 connected button group (canon: Ref - Components §02): h52, 3px gaps, inner r8 / outer r26; the selected member
// grows, turns --primary, rounds fully and shows a check. Tokens: --lz-group-height 52 · --lz-group-radius 26 ·
// --lz-group-radius-inner 8 · --lz-group-radius-pressed 12 · --lz-group-font-size 14 ·
// --lz-group-grow 1.45. A radio group: one tab stop, arrows / Home / End move the choice; `name` submits it.
// Parts: .lz-connected-group[data-disabled] · __item[data-selected] · __check.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { FormValue, tabStop, useRovingKeys } from '../a11y'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './connectedgroup.css'

export interface GroupOption {
  value: string
  label: ReactNode
  disabled?: boolean
}
export interface ConnectedGroupProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: GroupOption[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled group. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  disabled?: boolean
  /** How much the selected member grows (flex factor, default 1.45). */
  grow?: number
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}
export function ConnectedGroup({
  options,
  value: valueProp,
  defaultValue,
  onChange,
  disabled,
  grow = 1.45,
  name,
  ...props
}: ConnectedGroupProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const onKey = useRovingKeys({ items: '[role="radio"]', select: true })
  const stop = tabStop(
    options,
    (o) => o.value === value,
    (o) => !!(disabled || o.disabled),
  )
  const vars: CSSVars | undefined = grow === 1.45 ? undefined : { '--lz-group-grow': grow }
  const { className, style, rest } = rootProps('lz-connected-group', props, vars)
  return (
    <div
      role="radiogroup"
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      onKeyDown={onKey}
      {...rest}
      className={className}
      style={style}
    >
      {options.map((o, i) => {
        const sel = o.value === value
        return (
          // biome-ignore lint/a11y/useSemanticElements: the ARIA radio-group pattern — styled buttons, not native radios
          <button
            key={o.value}
            type="button"
            role="radio"
            className="lz-connected-group__item"
            aria-checked={sel}
            tabIndex={i === stop ? 0 : -1}
            data-selected={sel || undefined}
            disabled={o.disabled || disabled}
            onClick={() => setValue(o.value)}
          >
            {sel && <Icon className="lz-connected-group__check" name="check" />}
            {o.label}
          </button>
        )
      })}
      <FormValue name={name} value={value} disabled={disabled} />
    </div>
  )
}
