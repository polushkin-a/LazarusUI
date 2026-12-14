'use client'
// v2 Toggle (canon: Tile Settings isToggle / Ref - Components §13): title + sub on the left, a 52×32 track with a
// sliding knob on the right. `card` wraps the row in an --s2 panel ("row with label"). The knob swells on hover
// (16 → 20) and press (24 → 28). A <button role="switch">: focusable, Space / Enter toggles; named by its title and
// described by its sub line; `name` submits it with a form (as `value`, default "on", while on).
// Parts: .lz-toggle[data-checked][data-card][data-disabled] · __meta · __title · __sub · __track · __knob.
// Tokens: --lz-toggle-on (--primary) · --lz-toggle-off (--s3) · --lz-toggle-card-bg (--s2) · --lz-toggle-font-size 14 ·
// --lz-card-radius 18 · sizes follow --lz-scale.
import { type ButtonHTMLAttributes, type ReactNode, type Ref, useId } from 'react'
import { FormValue } from '../a11y'
import { cx, type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './toggle.css'

export interface ToggleProps
  extends StyleProps,
    NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onToggle' | 'onChange' | 'value' | 'type'> {
  /** Row title — also the switch's accessible name. Leave out for a bare switch (then pass `aria-label`). */
  title?: ReactNode
  /** Second line under the title. */
  sub?: ReactNode
  /** Controlled state; leave out (with `defaultOn`) for an uncontrolled switch. */
  on?: boolean
  defaultOn?: boolean
  /** Fires on every flip (no argument — the classic API). */
  onToggle?: () => void
  /** Fires with the new state. */
  onChange?: (on: boolean) => void
  disabled?: boolean
  /** Wrap the row in an --s2 card. */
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
  onToggle,
  onChange,
  disabled,
  card,
  name,
  value = 'on',
  ...props
}: ToggleProps) {
  const id = useId()
  const [on, setOn] = useControlled(onProp, defaultOn, onChange)
  const flip = () => {
    setOn(!on)
    onToggle?.()
  }
  const { className, style, rest } = rootProps('lz-toggle', props)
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
      onClick={flip}
      {...rest}
      className={cx(className, 'lz-unbutton')}
      style={style}
    >
      {(title != null || sub != null) && (
        <span className="lz-toggle__meta">
          {title != null && (
            <span className="lz-toggle__title" id={`${id}-t`}>
              {title}
            </span>
          )}
          {sub != null && (
            <span className="lz-toggle__sub" id={`${id}-s`}>
              {sub}
            </span>
          )}
        </span>
      )}
      <span className="lz-toggle__track">
        <span className="lz-toggle__knob" />
      </span>
      <FormValue name={name} value={on ? value : undefined} disabled={disabled} />
    </button>
  )
}
