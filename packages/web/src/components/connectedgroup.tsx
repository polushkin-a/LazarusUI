'use client'
// connected button group: h52, 3px gaps, inner r8 / outer r26; the selected member
// grows, turns --vsl-primary, rounds fully and shows a check. Tokens: --vsl-group-height 52 · --vsl-group-radius 26 ·
// --vsl-group-radius-inner 8 · --vsl-group-radius-pressed 12 · --vsl-group-font-size 14 ·
// --vsl-group-grow 1.45. A radio group: one tab stop, arrows / Home / End move the choice; `name` submits it.
// Parts: .vsl-connected-group[data-disabled] · __item[data-selected] · __check.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { useRadioGroup } from '../a11y'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { Icon } from '../Icon'
import type { CSSVars, NativeProps, StyleProps } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './connectedgroup.css'

export interface GroupOption {
  value: string
  label: ReactNode
  disabled?: boolean
}
export interface ConnectedGroupProps
  extends StyleProps,
    ControlFrameProps,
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
  disabled: off,
  grow = 1.45,
  name,
  onKeyDown,
  ...props
}: ConnectedGroupProps) {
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
  const vars: CSSVars | undefined = grow === 1.45 ? undefined : { '--vsl-group-grow': grow }
  return (
    <ControlFrame name="vsl-connected-group" vars={vars} props={props}>
      {({ className, style, rest, a11y }) => (
        <div data-disabled={disabled || undefined} {...a11y} {...rest} {...group} className={className} style={style}>
          {options.map((o, i) => (
            <button key={o.value} className="vsl-connected-group__item" {...radio(o, i)}>
              {o.value === value && <Icon className="vsl-connected-group__check" name="check" />}
              <span className="vsl-connected-group__label">{o.label}</span>
            </button>
          ))}
          <FormValue name={name} value={value} disabled={disabled} probe={probe} onReset={reset} />
          {props.required && <RequiredCheck on={value !== ''} disabled={disabled} />}
        </div>
      )}
    </ControlFrame>
  )
}
