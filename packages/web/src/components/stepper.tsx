// v2 numeric stepper (canon: Ref - Components §07). − value + on a pill; buttons dim at the limits,
// tap the value to type a number.
// Tokens: --lz-stepper-height 44 · --lz-stepper-radius 22 · --lz-stepper-button 36 · --lz-stepper-font-size 17.
import { type HTMLAttributes, type Ref, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import {
  ftok,
  type NativeProps,
  rootProps,
  rtok,
  sc,
  type Size,
  type StyleProps,
  tok,
  toCss,
  useControlled,
} from '../system'

const StepPill = styled.div<{ $focus?: boolean; $disabled?: boolean }>`
  height: ${tok('stepper-height', 44)};
  box-sizing: border-box;
  border-radius: ${rtok('stepper-radius', 22)};
  background: var(--lz-field-bg, var(--s2));
  display: inline-flex;
  align-items: center;
  gap: ${sc(4)};
  padding: 0 ${sc(4)};
  box-shadow: ${(p) => (p.$focus ? 'inset 0 0 0 2px var(--primary)' : 'none')};
  opacity: ${(p) => (p.$disabled ? 0.45 : 1)};
  pointer-events: ${(p) => (p.$disabled ? 'none' : 'auto')};
`
const Unit = styled.span`
  font-size: 0.7em;
  color: var(--on-var);
`
const StepBtn = styled.button`
  width: ${tok('stepper-button', 36)};
  height: ${tok('stepper-button', 36)};
  flex: none;
  border: none;
  border-radius: 50%;
  background: var(--s3);
  color: var(--on);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition:
    transform 0.23s var(--sp-fast),
    filter 0.15s var(--fx);
  &:hover:not(:disabled) {
    filter: brightness(1.12);
  }
  &:active:not(:disabled) {
    transform: scale(0.88);
  }
  &:disabled {
    opacity: 0.35;
    cursor: default;
  }
`
const StepValue = styled.span<{ $w: string }>`
  flex: 1;
  min-width: ${(p) => p.$w};
  text-align: center;
  font-family: var(--font-mono);
  font-size: ${ftok('stepper-font-size', 17)};
  font-weight: 700;
  letter-spacing: -0.04em;
  color: var(--on);
  cursor: text;
`
const StepInput = styled.input<{ $w: string }>`
  flex: 1;
  width: ${(p) => p.$w};
  padding: 0;
  text-align: center;
  border: none;
  outline: none;
  background: transparent;
  font-family: var(--font-mono);
  font-size: ${ftok('stepper-font-size', 17)};
  font-weight: 700;
  letter-spacing: -0.04em;
  color: var(--on);
`
export interface StepperProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled stepper. */
  value?: number
  defaultValue?: number
  onChange?: (v: number) => void
  min?: number
  max?: number
  step?: number
  /** Unit after the number (`ms`, `%`). */
  suffix?: string
  disabled?: boolean
  /** Width of the value slot (px or CSS). Default 84 with a unit, 64 without. */
  valueWidth?: Size
  /** Turn a typed string into a number (default `Number`). */
  parse?: (s: string) => number
  /** How the value reads (default as-is). */
  format?: (v: number) => string
  /** Accessible names of the buttons. */
  labels?: { decrease?: string; increase?: string }
  /** Accessible name of the value (and the group). Default `'Value'`. */
  'aria-label'?: string
  ref?: Ref<HTMLDivElement>
}

export function Stepper({
  value: valueProp,
  defaultValue = 0,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  suffix = '',
  disabled,
  valueWidth,
  parse = Number,
  format = String,
  labels = {},
  'aria-label': name = 'Value',
  ...props
}: StepperProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [editing, setEditing] = useState(false)
  const clamp = (v: number) => Math.max(min, Math.min(max, v))
  // canon: 84 wide with a unit, 64 without
  const w = toCss(valueWidth) ?? sc(suffix ? 84 : 64)
  const dec = labels.decrease ?? 'Decrease'
  const inc = labels.increase ?? 'Increase'
  const { className, style, rest } = rootProps('lz-Stepper', props)
  return (
    <StepPill
      role="group"
      aria-label={name}
      $focus={editing}
      $disabled={disabled}
      aria-disabled={disabled || undefined}
      {...rest}
      className={className}
      style={style}
    >
      <StepBtn
        type="button"
        disabled={value <= min}
        onClick={() => setValue(clamp(value - step))}
        title={dec}
        aria-label={dec}
      >
        <Icon name="remove" size={sc(20)} color="currentColor" />
      </StepBtn>
      {editing ? (
        <StepInput
          $w={w}
          autoFocus
          aria-label={name}
          inputMode="decimal"
          defaultValue={value}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={(e) => {
            const n = parse(e.target.value)
            if (!Number.isNaN(n)) setValue(clamp(n))
            setEditing(false)
          }}
        />
      ) : (
        <StepValue
          $w={w}
          role="spinbutton"
          aria-label={name}
          aria-valuetext={`${format(value)}${suffix}`}
          tabIndex={0}
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          onClick={() => setEditing(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') setValue(clamp(value + step))
            else if (e.key === 'ArrowDown') setValue(clamp(value - step))
            else if (e.key === 'Enter') setEditing(true)
          }}
        >
          {format(value)}
          {suffix && <Unit> {suffix.trim()}</Unit>}
        </StepValue>
      )}
      <StepBtn
        type="button"
        disabled={value >= max}
        onClick={() => setValue(clamp(value + step))}
        title={inc}
        aria-label={inc}
      >
        <Icon name="add" size={sc(20)} color="currentColor" />
      </StepBtn>
    </StepPill>
  )
}
