'use client'
// v2 List row (canon: Ref - Components §25): an --s2 settings row with an icon chip, title / sub and a trailing
// chevron / value / slot. With `onClick` the title is a <button> stretched over the whole row (so the row is one
// press target), while a `right` slot (a Toggle) stays its own control above it — never a control inside a button.
// Tokens: --lz-row-height 60 · --lz-row-radius 18 · --lz-row-bg · --lz-row-bg-hover ·
// --lz-row-title-font-size 14 · --lz-row-chip-radius 12. Parts: .lz-list-row[data-disabled] · __chip · __icon · __meta ·
// __action · __title · __sub · __value · __right · __chevron.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { cx, type NativeProps, rootProps, type StyleProps } from '../system'
import './listrow.css'

export interface ListRowProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onClick'> {
  /** Icon in the leading chip; leave out for no chip. */
  icon?: string
  /** Any leading node (an avatar) — wins over `icon`. */
  leading?: ReactNode
  title: ReactNode
  sub?: ReactNode
  /** A mono value on the right. */
  value?: ReactNode
  /** Trailing chevron (navigates somewhere). */
  chevron?: boolean
  /** Any trailing node (a Toggle, a Badge). */
  right?: ReactNode
  disabled?: boolean
  /** Makes the row pressable: its title becomes a button that covers the row. */
  onClick?: () => void
  ref?: Ref<HTMLDivElement>
}
export function ListRow({
  icon,
  leading,
  title,
  sub,
  value,
  chevron,
  right,
  disabled,
  onClick,
  ...props
}: ListRowProps) {
  const { className, style, rest } = rootProps('lz-list-row', props)
  const meta = (
    <span className="lz-list-row__meta">
      <span className="lz-list-row__title">{title}</span>
      {sub && <span className="lz-list-row__sub">{sub}</span>}
    </span>
  )
  return (
    <div
      data-disabled={disabled || undefined}
      data-action={onClick ? '' : undefined}
      {...rest}
      className={className}
      style={style}
    >
      {leading ??
        (icon && (
          <span className="lz-list-row__chip">
            <Icon className="lz-list-row__icon" name={icon} />
          </span>
        ))}
      {onClick ? (
        <button
          type="button"
          className={cx('lz-list-row__action', 'lz-unbutton')}
          disabled={disabled}
          onClick={onClick}
        >
          {meta}
        </button>
      ) : (
        meta
      )}
      {value && <span className="lz-list-row__value">{value}</span>}
      {right && <span className="lz-list-row__right">{right}</span>}
      {chevron && <Icon className="lz-list-row__chevron" name="chevron_right" />}
    </div>
  )
}
