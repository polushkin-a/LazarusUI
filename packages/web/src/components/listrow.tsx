'use client'
// v2 List row (canon: Ref - Components §25): an --s2 settings row with an icon chip, title / sub and a trailing
// chevron / value / slot. Tokens: --lz-row-height 60 · --lz-row-radius 18 · --lz-row-bg · --lz-row-bg-hover ·
// --lz-row-title-font-size 14 · --lz-row-chip-radius 12. Parts: .lz-list-row[data-disabled] · __chip · __icon · __meta ·
// __title · __sub · __value · __chevron.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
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
  /** Makes the row a button (focusable, Enter / Space). */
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
  const act = disabled ? undefined : onClick
  const { className, style, rest } = rootProps('lz-list-row', props)
  return (
    <div
      data-disabled={disabled || undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={act ? 0 : undefined}
      aria-disabled={onClick && disabled ? true : undefined}
      onClick={act}
      onKeyDown={(e) => {
        if (!act || (e.key !== 'Enter' && e.key !== ' ') || e.target !== e.currentTarget) return
        e.preventDefault()
        act()
      }}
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
      <div className="lz-list-row__meta">
        <div className="lz-list-row__title">{title}</div>
        {sub && <div className="lz-list-row__sub">{sub}</div>}
      </div>
      {value && <span className="lz-list-row__value">{value}</span>}
      {right}
      {chevron && <Icon className="lz-list-row__chevron" name="chevron_right" />}
    </div>
  )
}
