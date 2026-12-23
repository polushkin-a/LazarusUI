'use client'
// Card: a surface for one piece of content — a picture, a heading row (icon, title, sub, a trailing control), a body
// and a footer, each optional. With `onClick` or `href` its title becomes a button / link stretched over the card (one
// press target), while `right` and `footer` stay above it, so their controls still work.
// Parts: .vsl-card[data-variant][data-action][data-disabled] · __media · __head · __chip · __icon · __meta · __title ·
// __action · __sub · __right · __body · __footer. Tokens: --vsl-card-padding 16 · --vsl-card-radius 22 ·
// --vsl-card-bg · --vsl-card-bg-hover · --vsl-card-gap 12 · --vsl-card-shadow · --vsl-card-title-font-size 16.
import type { HTMLAttributes, MouseEvent, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { cx, type NativeProps, rootProps, type StyleProps } from '../system'
import './card.css'

export type CardVariant = 'filled' | 'outlined' | 'elevated'
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface CardProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onClick'> {
  /** filled — on `--vsl-s2` · outlined — a hairline · elevated — a shadow. */
  variant?: CardVariant
  title?: ReactNode
  /** Makes the title a heading of this level (`2` → `<h2>`). */
  headingLevel?: HeadingLevel
  sub?: ReactNode
  /** Icon in the leading chip. */
  icon?: string
  /** Any leading node (an avatar) — wins over `icon`. */
  leading?: ReactNode
  /** Any trailing node in the heading row (a menu button, a badge). Stays pressable on a pressable card. */
  right?: ReactNode
  /** A picture or any node at the top, edge to edge. */
  media?: ReactNode
  /** The bottom row, for buttons. Stays pressable on a pressable card. */
  footer?: ReactNode
  /** The body. On a pressable card it is covered by the card's action: put controls in `right` or `footer`. */
  children?: ReactNode
  /** Makes the whole card one button named by its title (or by `aria-label` without one). */
  onClick?: (e: MouseEvent<HTMLElement>) => void
  /** Makes the whole card one link. */
  href?: string
  disabled?: boolean
  ref?: Ref<HTMLDivElement>
}
export function Card({
  variant = 'filled',
  title,
  headingLevel,
  sub,
  icon,
  leading,
  right,
  media,
  footer,
  children,
  onClick,
  href,
  disabled,
  'aria-label': label,
  ...props
}: CardProps) {
  const { className, style, rest } = rootProps('vsl-card', props)
  const pressable = !!(onClick || href !== undefined)
  const Title = headingLevel ? (`h${headingLevel}` as const) : 'div'
  const cls = cx('vsl-card__action', 'vsl-unbutton')
  const action = (text: ReactNode) =>
    href !== undefined ? (
      // A disabled link has no `href`: it can't be followed or focused.
      <a
        className={cls}
        href={disabled ? undefined : href}
        role={disabled ? 'link' : undefined}
        aria-disabled={disabled || undefined}
        aria-label={label}
        onClick={disabled ? undefined : onClick}
      >
        {text}
      </a>
    ) : (
      <button type="button" className={cls} disabled={disabled} aria-label={label} onClick={onClick}>
        {text}
      </button>
    )
  const lead =
    leading ??
    (icon && (
      <span className="vsl-card__chip">
        <Icon className="vsl-card__icon" name={icon} filled />
      </span>
    ))
  return (
    <div
      {...(label && !pressable && { role: 'group', 'aria-label': label })}
      data-variant={variant}
      data-action={pressable ? '' : undefined}
      data-disabled={disabled || undefined}
      {...rest}
      className={className}
      style={style}
    >
      {media && <div className="vsl-card__media">{media}</div>}
      {(lead || title || sub || right) && (
        <div className="vsl-card__head">
          {lead}
          {(title || sub) && (
            <div className="vsl-card__meta">
              {title && <Title className="vsl-card__title">{pressable ? action(title) : title}</Title>}
              {sub && <div className="vsl-card__sub">{sub}</div>}
            </div>
          )}
          {right && <div className="vsl-card__right">{right}</div>}
        </div>
      )}
      {children != null && children !== false && <div className="vsl-card__body">{children}</div>}
      {footer && <div className="vsl-card__footer">{footer}</div>}
      {pressable && !title && action(null)}
    </div>
  )
}
