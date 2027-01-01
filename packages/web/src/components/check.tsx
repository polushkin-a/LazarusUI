'use client'
// Checkbox: 22×22·r6, outline ring → --vsl-primary fill + check on; `mixed` shows a dash;
// `required` draws a --vsl-crit ring. Presentational by default (a row around it handles the click); pass `onChange`
// and it becomes a <button role="checkbox"> of its own, with an optional `label` — controlled (`on`) or not
// (`defaultOn`), and `name` submits it with a form.
// Parts: .vsl-check[data-checked][data-labelled][data-disabled] · __box[data-checked][data-required] · __icon ·
// __label. Tokens: --vsl-check-size 22 · --vsl-check-radius 6 · --vsl-check-on (--vsl-primary) · --vsl-check-font-size
// 14.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type Ref, useReducer, useRef } from 'react'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { Icon } from '../Icon'
import { cx, type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './check.css'

export interface CheckProps
  extends StyleProps,
    Pick<ControlFrameProps, 'error' | 'helper'>,
    NativeProps<HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Controlled state. Leave out (optionally with `defaultOn`) for an uncontrolled checkbox. */
  on?: boolean
  defaultOn?: boolean
  /** Some-but-not-all: a dash instead of the check. */
  mixed?: boolean
  /** Ring in --vsl-crit while off; an interactive one then stops the submission of its form. */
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
  /** The box (presentational), or the `<button>` (interactive). */
  ref?: Ref<HTMLElement>
}

export function Check({
  on: onProp,
  defaultOn = false,
  mixed,
  required,
  onChange,
  label,
  disabled: off,
  name,
  value = 'on',
  ref,
  ...props
}: CheckProps) {
  const [on, setOn, reset] = useControlled(onProp, defaultOn, onChange)
  const [disabled, probe] = useDisabled(off)
  const button = useRef<HTMLButtonElement>(null)
  const buttonRef = useMergedRef(button, ref as Ref<HTMLButtonElement>)
  // The browser resets the hidden native checkbox by itself; drawing again puts it back in step with `on`.
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const state = mixed ? 'mixed' : on ? '' : undefined
  const glyph = mixed || on ? <Icon className="vsl-check__icon" name={mixed ? 'remove_bold' : 'check_bold'} /> : null
  const a11y = {
    role: 'checkbox',
    'aria-checked': mixed ? ('mixed' as const) : on,
    'aria-required': required || undefined,
    'data-checked': state,
  }
  // Presentational: no handler, no label, not uncontrolled — a row around it owns the state.
  if (!onChange && label == null && onProp !== undefined) {
    const { error: _, helper: __, ...own } = props // lines under a checkbox of its own
    const { className, style, rest } = rootProps('vsl-check', own)
    return (
      // A span: it sits inside the row's <button> (MultiSelect, a tree row), where a div isn't allowed.
      <span
        ref={ref}
        {...a11y}
        data-required={required || undefined}
        {...rest}
        className={cx(className, 'vsl-check__box')}
        style={style}
      >
        {glyph}
      </span>
    )
  }
  const onReset = () => {
    reset()
    redraw()
  }
  return (
    <ControlFrame name="vsl-check" props={props} inline>
      {({ className, style, rest, a11y: named }) => (
        <>
          <button
            type="button"
            {...a11y}
            {...named}
            aria-invalid={props.error ? true : undefined}
            data-labelled=""
            data-disabled={disabled || undefined}
            disabled={disabled}
            {...(rest as NativeProps<ButtonHTMLAttributes<HTMLButtonElement>>)}
            ref={buttonRef}
            className={cx(className, 'vsl-unbutton')}
            style={style}
            // The caller's click runs too (it can stop the tick with preventDefault).
            onClick={(e) => {
              rest.onClick?.(e)
              if (!e.defaultPrevented) setOn(!on)
            }}
          >
            <span className="vsl-check__box" data-checked={state} data-required={required || undefined}>
              {glyph}
            </span>
            {label != null && <span className="vsl-check__label">{label}</span>}
            <FormValue name={name} value={on ? value : undefined} disabled={disabled} probe={probe} onReset={onReset} />
          </button>
          {required && <RequiredCheck on={on} disabled={disabled} focus={() => button.current?.focus()} />}
        </>
      )}
    </ControlFrame>
  )
}
