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
  &:disabled,
  &[aria-disabled='true'] {
    opacity: 0.4;
    cursor: default;
  }
  /* An input chip (onRemove) is a group of two buttons, not one. */
  &[role='group'] {
    cursor: default;
    padding-right: ${sc(8)};
  }
`
// The chip's own action inside an input chip: the label, icon and count as a bare button.
const ChipMain = styled.button`
  all: unset;
  display: inline-flex;
  align-items: center;
  gap: ${sc(6)};
  cursor: pointer;
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 4px;
    border-radius: 4px;
  }
`
const ChipCount = styled.span<{ $sel?: boolean }>`
  font-family: var(--font-mono);
  font-size: ${ftok('hint-font-size', 11.5)};
  color: ${(p) => (p.$sel ? 'var(--lz-chip-selected-fg, var(--on-pc))' : 'var(--on-var)')};
`
const Remove = styled.button`
  all: unset;
  display: grid;
  place-items: center;
  width: ${sc(22)};
  height: ${sc(22)};
  border-radius: 50%;
  cursor: pointer;
  &:hover {
    background: var(--s3);
  }
  &:focus-visible {
    outline: 2px solid var(--primary);
  }
  &:disabled {
    cursor: default;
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
  /** Adds a trailing ✕ button that calls this (an input chip). The chip then renders as a group of two buttons. */
  onRemove?: () => void
  /** Accessible name of the ✕ button. Default `Remove <label>` (or `Remove` when the label is not text). */
  removeLabel?: string
  ref?: Ref<HTMLButtonElement>
}

export function Chip({ label, icon, count, selected, disabled, onClick, onRemove, removeLabel, ...props }: ChipProps) {
  const { className, style, rest } = rootProps('lz-Chip', props)
  const pressed = selected === undefined ? undefined : selected
  const content = (
    <>
      {icon && <Icon name={icon} size={sc(17)} color="currentColor" />}
      {label}
      {count != null && <ChipCount $sel={selected}>{count}</ChipCount>}
    </>
  )
  if (!onRemove) {
    return (
      <ChipBase
        type="button"
        aria-pressed={pressed}
        $sel={!!selected}
        disabled={disabled}
        onClick={onClick}
        {...rest}
        className={className}
        style={style}
      >
        {content}
      </ChipBase>
    )
  }
  // Two buttons side by side (never one inside the other): the chip's action, if any, and the ✕.
  const removeName = removeLabel ?? (typeof label === 'string' ? `Remove ${label}` : 'Remove')
  return (
    <ChipBase
      as="span"
      role="group"
      aria-disabled={disabled || undefined}
      $sel={!!selected}
      {...(rest as Record<string, unknown>)}
      className={className}
      style={style}
    >
      {onClick ? (
        <ChipMain type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick}>
          {content}
        </ChipMain>
      ) : (
        content
      )}
      <Remove type="button" aria-label={removeName} title={removeName} disabled={disabled} onClick={onRemove}>
        <Icon name="close" size={sc(16)} color="currentColor" />
      </Remove>
    </ChipBase>
  )
}
