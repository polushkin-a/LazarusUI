'use client'
// v2 Chip (canon: Ref - Components §03): an outlined filter pill that fills --pc and squares a touch when selected.
// Tokens: --lz-chip-height 36 · --lz-chip-radius 18 · --lz-chip-radius-selected 10 · --lz-chip-font-size 13.5 ·
// --lz-chip-selected-bg (--pc) · --lz-chip-selected-fg (--on-pc) · --lz-chip-padding-x 14.
// Parts: .lz-chip[data-selected][data-removable][data-disabled] · __icon · __main · __count · __remove · __remove-icon.
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './chip.css'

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
  const { className, style, rest } = rootProps('lz-chip', props)
  const pressed = selected === undefined ? undefined : selected
  const content = (
    <>
      {icon && <Icon className="lz-chip__icon" name={icon} />}
      {label}
      {count != null && <span className="lz-chip__count">{count}</span>}
    </>
  )
  if (!onRemove) {
    return (
      <button
        type="button"
        aria-pressed={pressed}
        data-selected={selected || undefined}
        disabled={disabled}
        onClick={onClick}
        {...rest}
        className={className}
        style={style}
      >
        {content}
      </button>
    )
  }
  // Two buttons side by side (never one inside the other): the chip's action, if any, and the ✕.
  const removeName = removeLabel ?? (typeof label === 'string' ? `Remove ${label}` : 'Remove')
  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> can't sit inline in a row of chips; role=group is equivalent
    <span
      role="group"
      aria-disabled={disabled || undefined}
      data-removable=""
      data-selected={selected || undefined}
      data-disabled={disabled || undefined}
      {...(rest as Record<string, unknown>)}
      className={className}
      style={style}
    >
      {onClick ? (
        <button className="lz-chip__main" type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick}>
          {content}
        </button>
      ) : (
        content
      )}
      <button
        className="lz-chip__remove"
        type="button"
        aria-label={removeName}
        title={removeName}
        disabled={disabled}
        onClick={onRemove}
      >
        <Icon className="lz-chip__remove-icon" name="close" />
      </button>
    </span>
  )
}
