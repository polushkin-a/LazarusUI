'use client'
// v2 Segmented (canon: Ref - Components §02): a --s2 track; the selected option lifts to --s1. Single choice, a
// radiogroup to assistive tech: one tab stop, arrows (mirrored in RTL) / Home / End move the choice; `name` submits it
// with a form. `fullWidth` stretches the options to fill the row.
// Tokens: --lz-segmented-height 40 · --lz-segmented-bg (--s2) · --lz-segmented-selected (--s1) ·
// --lz-segmented-font-size 13.5. Parts: .lz-segmented[data-full-width][data-disabled] ·
// __option[data-selected][data-icon-only] · __icon.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { FormValue, tabStop, useRovingKeys } from '../a11y'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps, sc, useControlled } from '../system'
import './segmented.css'

export interface SegOption {
  value: string
  label?: ReactNode
  icon?: string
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
  /** Track height in px (default 40, or the `--lz-segmented-height` token). */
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
  ...props
}: SegmentedProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const onKey = useRovingKeys({ items: '[role="radio"]', select: true })
  const stop = tabStop(
    options,
    (o) => o.value === value,
    (o) => !!(disabled || o.disabled),
  )
  const vars: CSSVars | undefined = size === undefined ? undefined : { '--lz-segmented-height': sc(size) }
  const { className, style, rest } = rootProps('lz-segmented', props, vars)
  return (
    <div
      role="radiogroup"
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      data-full-width={fullWidth || undefined}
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
            aria-checked={sel}
            // The tooltip names an icon-only segment; a visible label stays the accessible name.
            aria-label={o.label ? undefined : o.title}
            title={o.title}
            tabIndex={i === stop ? 0 : -1}
            className="lz-segmented__option"
            data-selected={sel || undefined}
            data-icon-only={o.label ? undefined : ''}
            disabled={disabled || o.disabled}
            onClick={() => setValue(o.value)}
          >
            {o.icon && <Icon className="lz-segmented__icon" name={o.icon} />}
            {o.label}
          </button>
        )
      })}
      <FormValue name={name} value={value} disabled={disabled} />
    </div>
  )
}
