'use client'
// v2 Checkbox (canon: Ref - Components §11): 22×22·r6, outline ring → --primary fill + check on; `mixed` shows a dash;
// `required` draws a --crit ring. Presentational by default (a row around it handles the click); pass `onChange` and
// it becomes a focusable control of its own, with an optional `label` — controlled (`on`) or not (`defaultOn`), and
// `name` submits it with a form.
// Parts: .lz-check[data-checked][data-labelled][data-disabled] · __box[data-checked][data-required] · __icon ·
// __label. Tokens: --lz-check-size 22 · --lz-check-radius 6 · --lz-check-on (--primary) · --lz-check-font-size 14.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { FormValue } from '../a11y'
import { Icon } from '../Icon'
import { cx, type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './check.css'

export interface CheckProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Controlled state. Leave out (optionally with `defaultOn`) for an uncontrolled checkbox. */
  on?: boolean
  defaultOn?: boolean
  /** Some-but-not-all: a dash instead of the check. */
  mixed?: boolean
  /** Ring in --crit while off. */
  required?: boolean
  /** Makes it interactive: fires with the new state on click / Space. */
  onChange?: (on: boolean) => void
  /** Text after the box (interactive form). */
  label?: ReactNode
  disabled?: boolean
  /** Submits with a `<form>` under this name while on. */
  name?: string
  /** The submitted value (default `on`). */
  value?: string
  ref?: Ref<HTMLDivElement>
}

export function Check({
  on: onProp,
  defaultOn = false,
  mixed,
  required,
  onChange,
  label,
  disabled,
  name,
  value = 'on',
  ...props
}: CheckProps) {
  const [on, setOn] = useControlled(onProp, defaultOn, onChange)
  const state = mixed ? 'mixed' : on ? '' : undefined
  const glyph = mixed || on ? <Icon className="lz-check__icon" name={mixed ? 'remove' : 'check'} /> : null
  const a11y = {
    role: 'checkbox',
    'aria-checked': mixed ? ('mixed' as const) : on,
    'aria-required': required || undefined,
    'data-checked': state,
  }
  // Presentational: no handler, no label, not uncontrolled — a row around it owns the state.
  if (!onChange && label == null && onProp !== undefined) {
    const { className, style, rest } = rootProps('lz-check', props)
    return (
      <div
        {...a11y}
        data-required={required || undefined}
        {...rest}
        className={cx(className, 'lz-check__box')}
        style={style}
      >
        {glyph}
      </div>
    )
  }
  const toggle = () => !disabled && setOn(!on)
  const { className, style, rest } = rootProps('lz-check', props)
  return (
    <div
      {...a11y}
      data-labelled=""
      data-disabled={disabled || undefined}
      tabIndex={disabled ? undefined : 0}
      aria-disabled={disabled || undefined}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key !== ' ') return
        e.preventDefault()
        toggle()
      }}
      {...rest}
      className={className}
      style={style}
    >
      <div className="lz-check__box" data-checked={state} data-required={required || undefined}>
        {glyph}
      </div>
      {label != null && <span className="lz-check__label">{label}</span>}
      <FormValue name={name} value={on ? value : undefined} disabled={disabled} />
    </div>
  )
}
