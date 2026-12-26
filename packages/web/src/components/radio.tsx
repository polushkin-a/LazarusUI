'use client'
// Radio: a 22 ring whose dot springs 0 → 1 on select. RadioGroup lays out a labelled
// list, a row, or cards — one tab stop; arrows / Home / End move the choice (APG radio group); `name` submits it
// with a form; `disabled` disables the group. Tokens: --vsl-radio-size 22 · --vsl-radio-radius 16 (a card) · the field family.
// Parts: .vsl-radio-group[data-layout] · __option[data-selected] · __ring · __dot · __label · __meta · __name · __sub.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { useRadioGroup } from '../a11y'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { type NativeProps, type StyleProps, shows } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './radio.css'

export interface RadioOption {
  value: string
  label: ReactNode
  sub?: ReactNode
  disabled?: boolean
}
export interface RadioGroupProps
  extends StyleProps,
    ControlFrameProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: RadioOption[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled group. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Each option as an --vsl-s2 card with a second line. */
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
  options,
  value: valueProp,
  defaultValue = '',
  onChange,
  cards,
  row,
  disabled: off,
  name,
  onKeyDown,
  ...props
}: RadioGroupProps) {
  const [disabled, probe] = useDisabled(off)
  const {
    value,
    reset,
    group,
    item: radio,
  } = useRadioGroup({
    options,
    value: valueProp,
    defaultValue,
    onChange,
    disabled,
    required: props.required,
    invalid: !!props.error,
    onKeyDown,
  })
  return (
    <ControlFrame name="vsl-radio-group" props={props}>
      {({ className, style, rest, a11y }) => (
        <div
          data-layout={cards ? 'cards' : row ? 'row' : 'column'}
          {...a11y}
          {...rest}
          {...group}
          className={className}
          style={style}
        >
          {options.map((o, i) => (
            <button key={o.value} className="vsl-radio-group__option" {...radio(o, i)}>
              <span className="vsl-radio-group__ring" aria-hidden="true">
                <span className="vsl-radio-group__dot" />
              </span>
              {cards ? (
                <span className="vsl-radio-group__meta">
                  <span className="vsl-radio-group__name">{o.label}</span>
                  {shows(o.sub) && <span className="vsl-radio-group__sub">{o.sub}</span>}
                </span>
              ) : (
                <span className="vsl-radio-group__label">{o.label}</span>
              )}
            </button>
          ))}
          <FormValue name={name} value={value} disabled={disabled} probe={probe} onReset={reset} />
          {props.required && <RequiredCheck on={value !== ''} disabled={disabled} />}
        </div>
      )}
    </ControlFrame>
  )
}
