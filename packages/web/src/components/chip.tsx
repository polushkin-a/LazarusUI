'use client'
// Chip: an outlined filter pill that fills --vsl-pc and squares a touch when selected.
// Tokens: --vsl-chip-height 36 · --vsl-chip-radius 18 · --vsl-chip-radius-selected 10 · --vsl-chip-font-size 13.5 ·
// --vsl-chip-selected-bg (--vsl-pc) · --vsl-chip-selected-fg (--vsl-on-pc) · --vsl-chip-padding-x 14.
// Parts: .vsl-chip[data-selected][data-removable][data-disabled] · __icon · __main · __count · __remove ·
// __remove-icon.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react'
import { Icon, type IconSource } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './chip.css'

export interface ChipProps
  extends StyleProps,
    NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'> {
  label: ReactNode
  icon?: IconSource
  /** A count after the label. */
  count?: number
  /** On: filled, toggled (`aria-pressed`). Controlled; leave out (with `defaultSelected`) for a chip that toggles
   * itself. */
  selected?: boolean
  defaultSelected?: boolean
  /** Fires with the new state when a toggle chip is pressed. */
  onSelectedChange?: (selected: boolean) => void
  disabled?: boolean
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  /** Adds a trailing ✕ button that calls this (an input chip). The chip then renders as a group of two buttons. */
  onRemove?: () => void
  /** `remove` names the ✕ button. */
  labels?: LabelsOf<'chip'>
  /** The chip's root: the `<button>`, or the `<span role="group">` of a removable chip. */
  ref?: Ref<HTMLElement>
}

export function Chip({
  label,
  icon,
  count,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  disabled,
  onClick: onClickProp,
  onRemove,
  labels: own,
  ...props
}: ChipProps) {
  const labels = useLabels('chip', own)
  const { className, style, rest } = rootProps('vsl-chip', props)
  // A toggle chip when either `selected` or `defaultSelected` is given; otherwise a plain action chip.
  const toggles = selectedProp !== undefined || defaultSelected !== undefined
  const [selected, setSelected] = useControlled(selectedProp, !!defaultSelected, onSelectedChange)
  const pressed = toggles ? selected : undefined
  const onClick =
    toggles || onClickProp
      ? (e: MouseEvent<HTMLButtonElement>) => {
          onClickProp?.(e)
          if (toggles && !e.defaultPrevented) setSelected(!selected)
        }
      : undefined
  const content = (
    <>
      {icon && <Icon className="vsl-chip__icon" name={icon} />}
      {label}
      {count != null && <span className="vsl-chip__count">{count}</span>}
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
        {...(rest as NativeProps<ButtonHTMLAttributes<HTMLButtonElement>>)}
        ref={rest.ref as Ref<HTMLButtonElement>}
        className={className}
        style={style}
      >
        {content}
      </button>
    )
  }
  // Two buttons side by side (never one inside the other): the chip's action, if any, and the ✕.
  const removeName = labels.remove(typeof label === 'string' ? label : undefined)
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
        <button className="vsl-chip__main" type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick}>
          {content}
        </button>
      ) : (
        content
      )}
      <button
        className="vsl-chip__remove"
        type="button"
        aria-label={removeName}
        title={removeName}
        disabled={disabled}
        onClick={onRemove}
      >
        <Icon className="vsl-chip__remove-icon" name="close" />
      </button>
    </span>
  )
}
