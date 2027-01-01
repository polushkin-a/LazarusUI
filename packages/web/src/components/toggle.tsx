'use client'
// Toggle: label + sub on the left, a 52×32 track with a
// sliding knob on the right. `card` wraps the row in an --vsl-s2 panel ("row with label"). The knob swells on hover
// (16 → 20) and press (24 → 28). A <button role="switch">: focusable, Space / Enter toggles; named by its label and
// described by its sub line; `name` submits it with a form (as `value`, default "on", while on).
// Parts: .vsl-toggle[data-checked][data-card][data-disabled] · __meta · __label · __sub · __track · __knob.
// Tokens: --vsl-toggle-on (--vsl-primary) · --vsl-toggle-off (--vsl-s3) · --vsl-toggle-edge (--vsl-edge) ·
// --vsl-toggle-card-bg (--vsl-s2) ·
// --vsl-toggle-font-size 14 · --vsl-toggle-radius 18 (the card) · sizes follow --vsl-scale.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { type ButtonHTMLAttributes, type ReactNode, type Ref, useId, useRef } from 'react'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { cx, type NativeProps, type StyleProps, useMergedRef } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './toggle.css'

export interface ToggleProps
  extends StyleProps,
    Pick<ControlFrameProps, 'error'>,
    NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'type'> {
  /** The row's text, and the switch's accessible name. Leave out for a bare switch (then pass `aria-label`). */
  label?: ReactNode
  /** Second line under the label. */
  sub?: ReactNode
  /** Controlled state; leave out (with `defaultOn`) for an uncontrolled switch. */
  on?: boolean
  defaultOn?: boolean
  /** Fires with the new state. */
  onChange?: (on: boolean) => void
  disabled?: boolean
  /** While off, stops the submission of its form. */
  required?: boolean
  /** Wrap the row in an --vsl-s2 card. */
  card?: boolean
  /** Submits with a `<form>` under this name while on. */
  name?: string
  /** The submitted value (default `on`, like a checkbox). */
  value?: string
  ref?: Ref<HTMLButtonElement>
}

export function Toggle({
  label,
  sub,
  on: onProp,
  defaultOn = false,
  onChange,
  disabled: off,
  required,
  card,
  name,
  value = 'on',
  ref,
  ...props
}: ToggleProps) {
  const id = useId()
  const [on, setOn, reset] = useControlled(onProp, defaultOn, onChange)
  const [disabled, probe] = useDisabled(off)
  const button = useRef<HTMLButtonElement>(null)
  const buttonRef = useMergedRef(button, ref)
  return (
    <ControlFrame name="vsl-toggle" props={props}>
      {({ className, style, rest, a11y }) => (
        <>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            disabled={disabled}
            aria-label={a11y['aria-label']}
            aria-labelledby={a11y['aria-labelledby'] ?? (label != null && !a11y['aria-label'] ? `${id}-t` : undefined)}
            aria-describedby={
              [sub != null && `${id}-s`, a11y['aria-describedby']].filter(Boolean).join(' ') || undefined
            }
            data-checked={on || undefined}
            data-card={card || undefined}
            data-disabled={disabled || undefined}
            {...rest}
            ref={buttonRef}
            className={cx(className, 'vsl-unbutton')}
            style={style}
            // The caller's click runs too (it can stop the flip with preventDefault).
            onClick={(e) => {
              rest.onClick?.(e)
              if (!e.defaultPrevented) setOn(!on)
            }}
          >
            {(label != null || sub != null) && (
              <span className="vsl-toggle__meta">
                {label != null && (
                  <span className="vsl-toggle__label" id={`${id}-t`}>
                    {label}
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
            <FormValue name={name} value={on ? value : undefined} disabled={disabled} probe={probe} onReset={reset} />
          </button>
          {required && <RequiredCheck on={on} disabled={disabled} focus={() => button.current?.focus()} />}
        </>
      )}
    </ControlFrame>
  )
}
