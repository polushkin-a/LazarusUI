'use client'
// Pagination: the numbers of the pages, with ‹ and › around them. The first and the last page are always there; what
// is left out between them shows as "…". The buttons keep their number and places from page to page.
// A <nav> with a list of buttons; the current one is aria-current="page". ‹ and › stay focusable at the ends.
// Parts: .vsl-pagination · __list · __button[aria-current][aria-disabled] · __gap · __icon · __compact.
// Tokens: --vsl-pagination-size 36 · --vsl-pagination-radius 12.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import { elsewhere, Slot } from '../render'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { clamp, pageItems } from '@unspoken/vessel-ui-core/internal'
import type { HTMLAttributes, MouseEvent, ReactElement, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './pagination.css'

export interface PaginationProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue'> {
  /** How many pages there are. */
  count: number
  /** The current page, from 0 (controlled). Leave out for an uncontrolled pagination. */
  page?: number
  defaultPage?: number
  /** Fires with the index of the page, from 0. */
  onPageChange?: (page: number) => void
  /** Makes the pages links: the link of a page by its index, a router's `<Link to={…} />` or an `<a href>`. */
  renderLink?: (page: number) => ReactElement
  /** Pages shown on either side of the current one. Default 1. */
  siblings?: number
  /** "3 / 12" in place of the numbers, for a narrow place. */
  compact?: boolean
  disabled?: boolean
  /** Its texts. `page` names a button by its number, from 1. */
  labels?: LabelsOf<'pagination'>
  ref?: Ref<HTMLElement>
}

export function Pagination({
  count,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  renderLink,
  siblings = 1,
  compact,
  disabled,
  labels: own,
  ...props
}: PaginationProps) {
  const labels = useLabels('pagination', own)
  const [value, setPage] = useControlled(pageProp, defaultPage, onPageChange)
  const last = Math.max(0, count - 1)
  const page = clamp(value, 0, last)
  const go = (e: MouseEvent, to: number) => {
    if (renderLink && elsewhere(e)) return
    if (!disabled && to !== page && to >= 0 && to <= last) setPage(to)
  }
  const arrow = (d: 1 | -1, icon: string, label: string) => (
    <Slot
      as="button"
      render={renderLink?.(clamp(page + d, 0, last))}
      className="vsl-pagination__button"
      // Not `disabled`: the button just pressed would lose focus on the last page.
      aria-disabled={disabled || (d < 0 ? page === 0 : page === last) || undefined}
      aria-label={label}
      title={label}
      onClick={(e) => go(e, page + d)}
    >
      <Icon className="vsl-pagination__icon" name={icon} />
    </Slot>
  )
  const previous = arrow(-1, 'chevron_left', labels.previous)
  const next = arrow(1, 'chevron_right', labels.next)
  const { className, style, rest } = rootProps('vsl-pagination', props)
  return (
    <nav aria-label={labels.nav} {...rest} className={className} style={style}>
      {compact ? (
        <div className="vsl-pagination__list">
          {previous}
          <span className="vsl-pagination__compact" aria-live="polite">
            {page + 1} / {last + 1}
          </span>
          {next}
        </div>
      ) : (
        <ul className="vsl-pagination__list">
          <li>{previous}</li>
          {pageItems(page, last + 1, siblings).map((p, i) => (
            <li key={p ?? `gap-${i}`}>
              {p === null ? (
                <span className="vsl-pagination__gap" aria-hidden>
                  …
                </span>
              ) : (
                <Slot
                  as="button"
                  render={renderLink?.(p)}
                  className="vsl-pagination__button"
                  aria-label={labels.page(p + 1)}
                  aria-current={p === page ? 'page' : undefined}
                  aria-disabled={disabled || undefined}
                  onClick={(e) => go(e, p)}
                >
                  {p + 1}
                </Slot>
              )}
            </li>
          ))}
          <li>{next}</li>
        </ul>
      )}
    </nav>
  )
}
