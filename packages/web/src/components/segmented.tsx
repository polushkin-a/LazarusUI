'use client'
// v2 Segmented (canon: Ref - Components §02): a --s2 track; the selected option lifts to --s1. Single choice, a
// radiogroup to assistive tech; ←/→ move the choice. `fullWidth` stretches the options to fill the row.
// Tokens: --lz-segmented-height 40 · --lz-segmented-bg (--s2) · --lz-segmented-selected (--s1) ·
// --lz-segmented-font-size 13.5. Parts: .lz-segmented[data-full-width][data-disabled] ·
// __option[data-selected][data-icon-only] · __icon.
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react'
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
  ...props
}: SegmentedProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const live = options.filter((o) => !o.disabled)
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d || !live.length) return
    e.preventDefault()
    const at = live.findIndex((o) => o.value === value)
    setValue(live[(at + d + live.length) % live.length].value)
  }
  const vars: CSSVars | undefined = size === undefined ? undefined : { '--lz-segmented-height': sc(size) }
  const { className, style, rest } = rootProps('lz-segmented', props, vars)
  return (
    <div
      role="radiogroup"
      data-disabled={disabled || undefined}
      data-full-width={fullWidth || undefined}
      onKeyDown={onKey}
      {...rest}
      className={className}
      style={style}
    >
      {options.map((o) => {
        const sel = o.value === value
        return (
          // biome-ignore lint/a11y/useSemanticElements: the ARIA radio-group pattern — styled buttons, not native radios
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={sel}
            aria-label={o.title}
            title={o.title}
            tabIndex={sel ? 0 : -1}
            className="lz-segmented__option"
            data-selected={sel || undefined}
            data-icon-only={o.label ? undefined : ''}
            disabled={o.disabled}
            onClick={() => setValue(o.value)}
          >
            {o.icon && <Icon className="lz-segmented__icon" name={o.icon} />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
