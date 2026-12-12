// v2 Chip (canon: Ref - Components §03): an outlined filter pill that fills --pc and squares a touch when selected.
// Tokens: --lz-chip-height 36 · --lz-chip-radius 18 · --lz-chip-radius-selected 10 · --lz-chip-font-size 13.5 ·
// --lz-chip-selected-bg (--pc) · --lz-chip-selected-fg (--on-pc).
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'

const ChipBase = styled.button<{ $sel: boolean }>`
  height: ${tok('chip-height', 36)};
  box-sizing: border-box;
  padding: 0 ${tok('chip-padding-x', 14)};
  border: none;
  display: inline-flex;
  align-items: center;
  gap: ${sc(6)};
  font-family: var(--font-ui);
  font-size: ${ftok('chip-font-size', 13.5)};
  font-weight: ${(p) => (p.$sel ? 700 : 600)};
  white-space: nowrap;
  cursor: pointer;
  border-radius: ${(p) => (p.$sel ? rtok('chip-radius-selected', 10) : rtok('chip-radius', 18))};
  background: ${(p) => (p.$sel ? 'var(--lz-chip-selected-bg, var(--pc))' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--lz-chip-selected-fg, var(--on-pc))' : 'var(--on-var)')};
  box-shadow: ${(p) => (p.$sel ? 'none' : 'inset 0 0 0 1.5px var(--outline)')};
  transition:
    border-radius 0.3s var(--sp-fast),
    background-color 0.18s var(--fx),
    color 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--lz-chip-selected-bg, var(--pc))' : 'var(--s2)')};
    color: ${(p) => (p.$sel ? 'var(--lz-chip-selected-fg, var(--on-pc))' : 'var(--on)')};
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
const ChipCount = styled.span<{ $sel?: boolean }>`
  font-family: var(--font-mono);
  font-size: ${ftok('hint-font-size', 11.5)};
  color: ${(p) => (p.$sel ? 'var(--lz-chip-selected-fg, var(--on-pc))' : 'var(--on-var)')};
`
const Remove = styled.span`
  display: grid;
  place-items: center;
  margin-right: calc(${sc(6)} * -1);
  border-radius: 50%;
  &:hover {
    background: var(--s3);
  }
`

export interface ChipProps
  extends StyleProps,
    NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'> {
  label: ReactNode
  icon?: string
  /** A count after the label. */
  count?: number
  /** On: filled, toggled (`aria-pressed`). */
  selected?: boolean
  disabled?: boolean
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  /** Adds a trailing ✕ that calls this (an input chip). */
  onRemove?: () => void
  ref?: Ref<HTMLButtonElement>
}

export function Chip({ label, icon, count, selected, disabled, onClick, onRemove, ...props }: ChipProps) {
  const { className, style, rest } = rootProps('lz-Chip', props)
  return (
    <ChipBase
      type="button"
      aria-pressed={selected === undefined ? undefined : selected}
      $sel={!!selected}
      disabled={disabled}
      onClick={onClick}
      {...rest}
      className={className}
      style={style}
    >
      {icon && <Icon name={icon} size={sc(17)} color="currentColor" />}
      {label}
      {count != null && <ChipCount $sel={selected}>{count}</ChipCount>}
      {onRemove && (
        <Remove
          role="button"
          aria-label="Remove"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
        >
          <Icon name="close" size={sc(16)} color="currentColor" />
        </Remove>
      )}
    </ChipBase>
  )
}
