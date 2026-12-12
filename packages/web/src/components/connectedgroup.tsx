// v2 connected button group (canon: Ref - Components §02): h52, 3px gaps, inner r8 / outer r26; the selected member
// grows, turns --primary, rounds fully and shows a check. Tokens: --lz-group-height 52 · --lz-group-radius 26 ·
// --lz-group-radius-inner 8 · --lz-group-font-size 14.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok, useControlled } from '../system'

// ── Connected button group: h52, 3px gaps, inner r8 / outer r26; the selected member grows to flex 1.45,
// turns --primary, rounds fully and shows a check. ──
const GroupRow = styled.div<{ $disabled?: boolean }>`
  display: flex;
  gap: ${sc(3)};
  width: 100%;
  opacity: ${(p) => (p.$disabled ? 0.4 : 1)};
`
const Member = styled.button<{ $sel: boolean; $radius: string; $grow: number }>`
  flex: ${(p) => (p.$sel ? p.$grow : 1)};
  min-width: 0;
  height: ${tok('group-height', 52)};
  padding: 0 ${sc(10)};
  border: none;
  border-radius: ${(p) => (p.$sel ? rtok('group-radius', 26) : p.$radius)};
  background: ${(p) => (p.$sel ? 'var(--primary)' : 'var(--lz-field-bg, var(--s2))')};
  color: ${(p) => (p.$sel ? 'var(--on-primary)' : 'var(--on)')};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${sc(6)};
  font-family: var(--font-ui);
  font-size: ${ftok('group-font-size', 14)};
  font-weight: 700;
  cursor: pointer;
  transition:
    flex 0.43s var(--sp-def),
    border-radius 0.36s var(--sp-fast),
    background-color 0.23s var(--fx),
    transform 0.36s var(--sp-fast);
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--primary)' : 'var(--s3)')};
  }
  &:active {
    transform: scale(0.96);
    border-radius: ${rtok('group-radius-pressed', 12)};
  }
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
export interface GroupOption {
  value: string
  label: ReactNode
  disabled?: boolean
}
export interface ConnectedGroupProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: GroupOption[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled group. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  disabled?: boolean
  /** How much the selected member grows (flex factor, default 1.45). */
  grow?: number
  ref?: Ref<HTMLDivElement>
}
export function ConnectedGroup({
  options,
  value: valueProp,
  defaultValue,
  onChange,
  disabled,
  grow = 1.45,
  ...props
}: ConnectedGroupProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const last = options.length - 1
  const R = rtok('group-radius', 26)
  const r8 = rtok('group-radius-inner', 8)
  const { className, style, rest } = rootProps('lz-ConnectedGroup', props)
  return (
    <GroupRow role="radiogroup" $disabled={disabled} {...rest} className={className} style={style}>
      {options.map((o, i) => {
        const r = i === 0 ? `${R} ${r8} ${r8} ${R}` : i === last ? `${r8} ${R} ${R} ${r8}` : r8
        const sel = o.value === value
        return (
          <Member
            key={o.value}
            type="button"
            role="radio"
            aria-checked={sel}
            $sel={sel}
            $grow={grow}
            $radius={r}
            disabled={o.disabled || disabled}
            onClick={() => setValue(o.value)}
          >
            {sel && <Icon name="check" size={sc(19)} color="currentColor" />}
            {o.label}
          </Member>
        )
      })}
    </GroupRow>
  )
}
