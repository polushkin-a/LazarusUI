'use client'
// v2 Toggle (canon: Tile Settings isToggle / Ref - Components §13): title + sub on the left, a 52×32 track with a
// sliding knob on the right. `card` wraps the row in an --s2 panel ("row with label"). The knob swells on hover
// (16 → 20) and press (24 → 28). A real switch: focusable, Space / Enter toggles; named by its title and described
// by its sub line; `name` submits it with a form (as `value`, default "on", while on).
// Parts: .lz-toggle[data-checked][data-card][data-disabled] · __meta · __title · __sub · __track · __knob.
// Tokens: --lz-toggle-on (--primary) · --lz-toggle-off (--s3) · --lz-toggle-card-bg (--s2) · --lz-toggle-font-size 14 ·
// --lz-card-radius 18 · sizes follow --lz-scale.
import { type HTMLAttributes, type ReactNode, type Ref, useId } from 'react'
import { FormValue } from '../a11y'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './toggle.css'

export interface ToggleProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onToggle' | 'onChange'> {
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
  ref?: Ref<HTMLDivElement>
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
    if (disabled) return
    setOn(!on)
    onToggle?.()
  }
  const { className, style, rest } = rootProps('lz-toggle', props)
  return (
    // A switch to assistive tech (and to tests): its state, its name, and whether it can be used.
    <div
      role="switch"
      tabIndex={disabled ? -1 : 0}
      aria-checked={on}
      aria-disabled={disabled || undefined}
      aria-labelledby={title != null && !rest['aria-label'] ? `${id}-t` : undefined}
      aria-describedby={sub != null ? `${id}-s` : undefined}
      data-checked={on || undefined}
      data-card={card || undefined}
      data-disabled={disabled || undefined}
      onClick={flip}
      onKeyDown={(e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return
        e.preventDefault()
        flip()
      }}
      {...rest}
      className={className}
      style={style}
    >
      {(title != null || sub != null) && (
        <div className="lz-toggle__meta">
          {title != null && (
            <div className="lz-toggle__title" id={`${id}-t`}>
              {title}
            </div>
          )}
          {sub != null && (
            <div className="lz-toggle__sub" id={`${id}-s`}>
              {sub}
            </div>
          )}
        </div>
      )}
      <div className="lz-toggle__track">
        <div className="lz-toggle__knob" />
      </div>
      <FormValue name={name} value={on ? value : undefined} disabled={disabled} />
    </div>
  )
}
