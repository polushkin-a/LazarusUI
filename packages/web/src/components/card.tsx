'use client'
// Card: a surface for one piece of content — a picture, a heading row (icon, title, sub, a trailing control), a body
// and a footer, each optional. With `onClick` or `href` its title becomes a button / link stretched over the card (one
// press target), while `right` and `footer` stay above it, so their controls still work.
// Parts: .vsl-card[data-variant][data-action][data-disabled] · __media · __head · __chip · __icon · __meta · __title ·
// __action · __sub · __right · __body · __footer. Tokens: --vsl-card-padding 16 · --vsl-card-radius 22 ·
// --vsl-card-bg · --vsl-card-bg-hover · --vsl-card-gap 12 · --vsl-card-shadow · --vsl-card-title-font-size 16.
import { Slot } from '../render'
import type { HTMLAttributes, MouseEvent, ReactElement, ReactNode, Ref } from 'react'
import { Icon, type IconSource } from '../Icon'
import { cx, type NativeProps, rootProps, type StyleProps, shows } from '../system'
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
  icon?: IconSource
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
  /** Makes the whole card your own link: a router's `<Link to="/x" />`. */
  render?: ReactElement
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
  render,
  disabled,
  'aria-label': label,
  ...props
}: CardProps) {
  const { className, style, rest } = rootProps('vsl-card', props)
  const pressable = !!(onClick || href !== undefined || render)
  const Title = headingLevel ? (`h${headingLevel}` as const) : 'div'
  const action = (text: ReactNode) => (
    <Slot
      as={href === undefined ? 'button' : 'a'}
      render={render}
      className={cx('vsl-card__action', 'vsl-unbutton')}
      href={href}
      disabled={disabled}
      aria-label={label}
      onClick={onClick}
    >
      {text}
    </Slot>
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
      {shows(media) && <div className="vsl-card__media">{media}</div>}
      {(lead || shows(title) || shows(sub) || shows(right)) && (
        <div className="vsl-card__head">
          {lead}
          {(shows(title) || shows(sub)) && (
            <div className="vsl-card__meta">
              {shows(title) && <Title className="vsl-card__title">{pressable ? action(title) : title}</Title>}
              {shows(sub) && <div className="vsl-card__sub">{sub}</div>}
            </div>
          )}
          {shows(right) && <div className="vsl-card__right">{right}</div>}
        </div>
      )}
      {shows(children) && <div className="vsl-card__body">{children}</div>}
      {shows(footer) && <div className="vsl-card__footer">{footer}</div>}
      {pressable && !shows(title) && action(null)}
    </div>
  )
}
