'use client'
// Toggle: title + sub on the left, a 52×32 track with a
// sliding knob on the right. `card` wraps the row in an --vsl-s2 panel ("row with label"). The knob swells on hover
// (16 → 20) and press (24 → 28). A <button role="switch">: focusable, Space / Enter toggles; named by its title and
// described by its sub line; `name` submits it with a form (as `value`, default "on", while on).
// Parts: .vsl-toggle[data-checked][data-card][data-disabled] · __meta · __title · __sub · __track · __knob.
// Tokens: --vsl-toggle-on (--vsl-primary) · --vsl-toggle-off (--vsl-s3) · --vsl-toggle-card-bg (--vsl-s2) ·
// --vsl-toggle-font-size 14 · --vsl-toggle-radius 18 (the card) · sizes follow --vsl-scale.
import { useControlled } from '@vessel-ui/core/react'
import { type ButtonHTMLAttributes, type ReactNode, type Ref, useId } from 'react'
import { FormValue } from '../form'
import { cx, type NativeProps, rootProps, type StyleProps } from '../system'
import './toggle.css'

export interface ToggleProps
  extends StyleProps,
    NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'type'> {
  /** Row title — also the switch's accessible name. Leave out for a bare switch (then pass `aria-label`). */
  title?: ReactNode
  /** Second line under the title. */
  sub?: ReactNode
  /** Controlled state; leave out (with `defaultOn`) for an uncontrolled switch. */
  on?: boolean
  defaultOn?: boolean
  /** Fires with the new state. */
  onChange?: (on: boolean) => void
  disabled?: boolean
  /** Wrap the row in an --vsl-s2 card. */
  card?: boolean
  /** Submits with a `<form>` under this name while on. */
  name?: string
  /** The submitted value (default `on`, like a checkbox). */
  value?: string
  ref?: Ref<HTMLButtonElement>
}

export function Toggle({
  title,
  sub,
  on: onProp,
  defaultOn = false,
  onChange,
  disabled,
  card,
  name,
  value = 'on',
  ...props
}: ToggleProps) {
  const id = useId()
  const [on, setOn, reset] = useControlled(onProp, defaultOn, onChange)
  const { className, style, rest } = rootProps('vsl-toggle', props)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      aria-labelledby={title != null && !rest['aria-label'] ? `${id}-t` : undefined}
      aria-describedby={sub != null ? `${id}-s` : undefined}
      data-checked={on || undefined}
      data-card={card || undefined}
      data-disabled={disabled || undefined}
      {...rest}
      className={cx(className, 'vsl-unbutton')}
      style={style}
      // The caller's click runs too (it can stop the flip with preventDefault).
      onClick={(e) => {
        rest.onClick?.(e)
        if (!e.defaultPrevented) setOn(!on)
      }}
    >
      {(title != null || sub != null) && (
        <span className="vsl-toggle__meta">
          {title != null && (
            <span className="vsl-toggle__title" id={`${id}-t`}>
              {title}
            </span>
          )}
          {sub != null && (
            <span className="vsl-toggle__sub" id={`${id}-s`}>
              {sub}
            </span>
          )}
        </span>
      )}
      <span className="vsl-toggle__track">
        <span className="vsl-toggle__knob" />
      </span>
      <FormValue name={name} value={on ? value : undefined} disabled={disabled} onReset={reset} />
    </button>
  )
}
