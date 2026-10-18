// v2 numeric stepper (canon: Ref - Components §07). − value + on a pill; buttons dim at the limits,
// tap the value to type a number.
import { useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

const StepPill = styled.div<{ $focus?: boolean; $disabled?: boolean }>`
  height: 44px;
  box-sizing: border-box;
  border-radius: 22px;
  background: var(--s2);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 4px;
  box-shadow: ${(p) => (p.$focus ? 'inset 0 0 0 2px var(--primary)' : 'none')};
  opacity: ${(p) => (p.$disabled ? 0.45 : 1)};
  pointer-events: ${(p) => (p.$disabled ? 'none' : 'auto')};
`
const Unit = styled.span`
  font-size: 0.7em;
  color: var(--on-var);
`
const StepBtn = styled.button`
  width: 36px;
  height: 36px;
  flex: none;
  border: none;
  border-radius: 18px;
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
const StepValue = styled.span<{ $w: number }>`
  min-width: ${(p) => p.$w}px;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.04em;
  color: var(--on);
  cursor: text;
`
const StepInput = styled.input<{ $w: number }>`
  width: ${(p) => p.$w}px;
  text-align: center;
  border: none;
  outline: none;
  background: transparent;
  font-family: var(--font-mono);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.04em;
  color: var(--on);
`
export function Stepper({
  value,
  min = 0,
  max = 100,
  step = 1,
  suffix = '',
  disabled,
  onChange,
}: {
  value: number
  min?: number
  max?: number
  step?: number
  suffix?: string
  disabled?: boolean
  onChange: (v: number) => void
}) {
  const [editing, setEditing] = useState(false)
  const clamp = (v: number) => Math.max(min, Math.min(max, v))
  // canon: 84 wide with a unit, 64 without
  const w = suffix ? 84 : 64
  return (
    <StepPill $focus={editing} $disabled={disabled}>
      <StepBtn disabled={value <= min} onClick={() => onChange(clamp(value - step))} title="Decrease">
        <Icon name="remove" size={20} color="currentColor" />
      </StepBtn>
      {editing ? (
        <StepInput
          $w={w}
          autoFocus
          defaultValue={value}
          onBlur={(e) => {
            const n = Number(e.target.value)
            if (!Number.isNaN(n)) onChange(clamp(n))
            setEditing(false)
          }}
        />
      ) : (
        <StepValue $w={w} onClick={() => setEditing(true)}>
          {value}
          {suffix && <Unit> {suffix.trim()}</Unit>}
        </StepValue>
      )}
      <StepBtn disabled={value >= max} onClick={() => onChange(clamp(value + step))} title="Increase">
        <Icon name="add" size={20} color="currentColor" />
      </StepBtn>
    </StepPill>
  )
}
