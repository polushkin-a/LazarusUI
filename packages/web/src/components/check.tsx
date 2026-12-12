// v2 Checkbox (canon: Ref - Components §11): 22×22·r6, outline ring → --primary fill + check on; `mixed` shows a dash;
// `required` draws a --crit ring. Presentational by default (a row around it handles the click); pass `onChange` and
// it becomes a focusable control of its own, with an optional `label`.
// Tokens: --lz-check-size 22 · --lz-check-radius 6 · --lz-check-on (--primary).
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'

const CheckBox = styled.div<{ $on: boolean; $required?: boolean }>`
  width: ${tok('check-size', 22)};
  height: ${tok('check-size', 22)};
  flex: none;
  box-sizing: border-box;
  border-radius: ${rtok('check-radius', 6)};
  display: grid;
  place-items: center;
  background: ${(p) => (p.$on ? 'var(--lz-check-on, var(--primary))' : 'transparent')};
  box-shadow: ${(p) => (p.$on ? 'none' : `inset 0 0 0 2px ${p.$required ? 'var(--crit)' : 'var(--on-var)'}`)};
  transition: background-color 0.15s var(--fx, ease);
`
const Labelled = styled.div`
  display: inline-flex;
  align-items: center;
  gap: ${sc(10)};
  cursor: pointer;
  outline: none;
  font-family: var(--font-ui);
  font-size: ${ftok('check-font-size', 14)};
  color: var(--on);
  &:focus-visible > .lz-Check-box {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
  &[aria-disabled='true'] {
    opacity: 0.45;
    cursor: default;
  }
`

export interface CheckProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  on: boolean
  /** Some-but-not-all: a dash instead of the check. */
  mixed?: boolean
  /** Ring in --crit while off. */
  required?: boolean
  /** Makes it interactive: fires with the new state on click / Space. */
  onChange?: (on: boolean) => void
  /** Text after the box (interactive form). */
  label?: ReactNode
  disabled?: boolean
  ref?: Ref<HTMLDivElement>
}

export function Check({ on, mixed, required, onChange, label, disabled, ...props }: CheckProps) {
  const box = (
    <CheckBox className="lz-Check-box" $on={on || !!mixed} $required={required}>
      {mixed || on ? <Icon name={mixed ? 'remove' : 'check'} size={sc(17)} color="var(--on-primary)" /> : null}
    </CheckBox>
  )
  const a11y = {
    role: 'checkbox',
    'aria-checked': mixed ? ('mixed' as const) : on,
    'aria-required': required || undefined,
  }
  if (!onChange && label == null) {
    const { className, style, rest } = rootProps('lz-Check', props)
    return (
      <CheckBox {...a11y} {...rest} className={className} style={style} $on={on || !!mixed} $required={required}>
        {mixed || on ? <Icon name={mixed ? 'remove' : 'check'} size={sc(17)} color="var(--on-primary)" /> : null}
      </CheckBox>
    )
  }
  const toggle = () => !disabled && onChange?.(!on)
  const { className, style, rest } = rootProps('lz-Check lz-Check--labelled', props)
  return (
    <Labelled
      {...a11y}
      tabIndex={onChange && !disabled ? 0 : undefined}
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
      {box}
      {label}
    </Labelled>
  )
}
