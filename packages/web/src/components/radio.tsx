'use client'
// v2 Radio (canon: Ref - Components §12): a 22 ring whose dot springs 0 → 1 on select. RadioGroup lays out a labelled
// list, a row, or cards — one tab stop; arrows / Home / End move the choice (APG radio group); `name` submits it
// with a form; `disabled` disables the group. Tokens: --lz-radio-size 22 · --lz-card-radius 16 · the field family.
// Parts: .lz-radio-group[data-layout] · __option[data-selected] · __ring · __dot · __label · __meta · __name · __sub.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { FormValue, tabStop, useRovingKeys } from '../a11y'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './radio.css'

export interface RadioItem {
  value: string
  label: ReactNode
  sub?: ReactNode
  disabled?: boolean
}
export interface RadioGroupProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  items: RadioItem[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled group. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Each option as an --s2 card with a second line. */
  cards?: boolean
  /** Lay options out in a row (wrapping) instead of a column. */
  row?: boolean
  /** Disable every option. */
  disabled?: boolean
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}
export function RadioGroup({
  items,
  value: valueProp,
  defaultValue = '',
  onChange,
  cards,
  row,
  disabled,
  name,
  ...props
}: RadioGroupProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const onKey = useRovingKeys({ items: '[role="radio"]', select: true })
  const stop = tabStop(
    items,
    (o) => o.value === value,
    (o) => !!(disabled || o.disabled),
  )
  const { className, style, rest } = rootProps('lz-radio-group', props)
  return (
    <div
      role="radiogroup"
      aria-disabled={disabled || undefined}
      onKeyDown={onKey}
      data-layout={cards ? 'cards' : row ? 'row' : 'column'}
      {...rest}
      className={className}
      style={style}
    >
      {items.map((o, i) => {
        const sel = o.value === value
        return (
          // biome-ignore lint/a11y/useSemanticElements: the ARIA radio-group pattern — styled buttons, not native radios
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={sel}
            tabIndex={i === stop ? 0 : -1}
            className="lz-radio-group__option"
            data-selected={sel || undefined}
            disabled={disabled || o.disabled}
            onClick={() => setValue(o.value)}
          >
            <span className="lz-radio-group__ring" aria-hidden="true">
              <span className="lz-radio-group__dot" />
            </span>
            {cards ? (
              <span className="lz-radio-group__meta">
                <span className="lz-radio-group__name">{o.label}</span>
                {o.sub && <span className="lz-radio-group__sub">{o.sub}</span>}
              </span>
            ) : (
              <span className="lz-radio-group__label">{o.label}</span>
            )}
          </button>
        )
      })}
      <FormValue name={name} value={value} disabled={disabled} />
    </div>
  )
}
