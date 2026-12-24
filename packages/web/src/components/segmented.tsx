'use client'
// Segmented: a --vsl-s2 track; the selected option lifts to --vsl-s1. Single choice, a
// radiogroup to assistive tech: one tab stop, arrows (mirrored in RTL) / Home / End move the choice; `name` submits it
// with a form. `fullWidth` stretches the options to fill the row.
// Tokens: --vsl-segmented-height 40 (36 with icons alone) · --vsl-segmented-bg (--vsl-s2) ·
// --vsl-segmented-selected (--vsl-s1) · --vsl-segmented-font-size 13.5.
// Parts: .vsl-segmented[data-full-width][data-disabled][data-icon-only] ·
// __option[data-selected][data-icon-only] · __icon.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { useRadioGroup } from '../a11y'
import { FormValue } from '../form'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps, sc } from '../system'
import './segmented.css'

export interface SegOption {
  value: string
  label?: ReactNode
  icon?: IconSource
  disabled?: boolean
  /** Accessible name for an icon-only option. */
  title?: string
}

export interface SegmentedProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: SegOption[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled control. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Track height in px (default 40, 36 with icons alone, or the `--vsl-segmented-height` token). */
  size?: number
  disabled?: boolean
  /** Stretch: options share the row equally. */
  fullWidth?: boolean
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}

export function Segmented({
  options,
  value: valueProp,
  defaultValue,
  onChange,
  size,
  disabled,
  fullWidth,
  name,
  onKeyDown,
  ...props
}: SegmentedProps) {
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
    onKeyDown,
  })
  const vars: CSSVars | undefined = size === undefined ? undefined : { '--vsl-segmented-height': sc(size) }
  const { className, style, rest } = rootProps('vsl-segmented', props, vars)
  return (
    <div
      data-disabled={disabled || undefined}
      data-full-width={fullWidth || undefined}
      data-icon-only={options.every((o) => !o.label) || undefined}
      {...rest}
      {...group}
      className={className}
      style={style}
    >
      {options.map((o, i) => (
        <button
          key={o.value}
          className="vsl-segmented__option"
          // The tooltip names an icon-only segment; a visible label stays the accessible name.
          aria-label={o.label ? undefined : o.title}
          title={o.title}
          data-icon-only={o.label ? undefined : ''}
          {...radio(o, i)}
        >
          {o.icon && <Icon className="vsl-segmented__icon" name={o.icon} filled={o.value === value} />}
          {o.label}
        </button>
      ))}
      <FormValue name={name} value={value} disabled={disabled} onReset={reset} />
    </div>
  )
}
