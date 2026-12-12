// v2 Toggle (canon: Tile Settings isToggle / Ref - Components §13): title + sub on the left, a 52×32 track with a
// sliding knob on the right. `card` wraps the row in an --s2 panel ("row with label"). The knob swells on hover
// (16 → 20) and press (24 → 28). A real switch: focusable, Space / Enter toggles.
// Tokens: --lz-toggle-on (--primary) · --lz-toggle-off (--s3) · sizes follow --lz-scale.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, useControlled } from '../system'

const ToggleRow = styled.div<{ $op: number; $card?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${(p) => sc(p.$card ? 14 : 12)};
  min-height: ${(p) => sc(p.$card ? 60 : 44)};
  cursor: pointer;
  outline: none;
  font-family: var(--font-ui);
  opacity: ${(p) => p.$op};
  ${(p) =>
    p.$card
      ? `background: var(--lz-toggle-card-bg, var(--s2)); border-radius: ${rtok('card-radius', 18)}; padding: ${sc(10)} ${sc(12)} ${sc(10)} ${sc(16)}; box-sizing: border-box;`
      : ''}
  &:focus-visible .lz-Toggle-track {
    box-shadow: 0 0 0 2px var(--s1), 0 0 0 4px var(--primary);
  }
`
const ToggleMeta = styled.div`
  flex: 1;
  min-width: 0;
`
const ToggleTitle = styled.div<{ $card?: boolean }>`
  font-size: ${ftok('toggle-font-size', 14)};
  font-weight: ${(p) => (p.$card ? 700 : 600)};
  color: var(--on);
`
const ToggleSub = styled.div`
  font-size: ${ftok('helper-font-size', 12)};
  color: var(--on-var);
`
const Track = styled.div<{ $on: boolean }>`
  width: ${sc(52)};
  height: ${sc(32)};
  flex: none;
  border-radius: ${sc(16)};
  position: relative;
  background: ${(p) => (p.$on ? 'var(--lz-toggle-on, var(--primary))' : 'var(--lz-toggle-off, var(--s3))')};
  box-shadow: ${(p) => (p.$on ? 'none' : 'inset 0 0 0 2px var(--outline)')};
  transition: background-color 0.15s var(--fx, ease);
`
const knob = (left: number, size: number) => `left: ${sc(left)}; width: ${sc(size)}; height: ${sc(size)};`
const Knob = styled.div<{ $on: boolean }>`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  ${(p) => (p.$on ? knob(24, 24) : knob(8, 16))}
  border-radius: 50%;
  background: ${(p) => (p.$on ? 'var(--on-primary)' : 'var(--on-var)')};
  transition:
    left 0.36s var(--sp-fast, ease),
    width 0.36s var(--sp-fast, ease),
    height 0.36s var(--sp-fast, ease);
  ${ToggleRow}:hover & {
    ${(p) => (p.$on ? '' : knob(6, 20))}
  }
  ${ToggleRow}:active & {
    ${(p) => (p.$on ? knob(22, 28) : knob(4, 24))}
  }
`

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
  ...props
}: ToggleProps) {
  const [on, setOn] = useControlled(onProp, defaultOn, onChange)
  const flip = () => {
    if (disabled) return
    setOn(!on)
    onToggle?.()
  }
  const { className, style, rest } = rootProps('lz-Toggle', props)
  return (
    // A switch to assistive tech (and to tests): its state, its name, and whether it can be used.
    <ToggleRow
      role="switch"
      tabIndex={disabled ? -1 : 0}
      aria-checked={on}
      aria-disabled={disabled || undefined}
      aria-label={typeof title === 'string' ? title : undefined}
      $op={disabled ? 0.45 : 1}
      $card={card}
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
        <ToggleMeta>
          {title != null && <ToggleTitle $card={card}>{title}</ToggleTitle>}
          {sub != null && <ToggleSub>{sub}</ToggleSub>}
        </ToggleMeta>
      )}
      <Track className="lz-Toggle-track" $on={on}>
        <Knob $on={on} />
      </Track>
    </ToggleRow>
  )
}
