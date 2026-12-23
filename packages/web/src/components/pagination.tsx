'use client'
// Pagination: the numbers of the pages, with ‹ and › around them. The first and the last page are always there; what
// is left out between them shows as "…". The buttons keep their number and places from page to page.
// A <nav> with a list of buttons; the current one is aria-current="page". ‹ and › stay focusable at the ends.
// Parts: .vsl-pagination · __list · __button[aria-current][aria-disabled] · __gap · __icon · __compact.
// Tokens: --vsl-pagination-size 36 · --vsl-pagination-radius 12.
import { clamp, pageItems } from '@vessel-ui/core'
import type { HTMLAttributes, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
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
  onChange?: (page: number) => void
  /** Pages shown on either side of the current one. Default 1. */
  siblings?: number
  /** "3 / 12" in place of the numbers, for a narrow place. */
  compact?: boolean
  disabled?: boolean
  /** Texts (i18n). `page` names a button by its number, from 1. */
  labels?: { nav?: string; previous?: string; next?: string; page?: (n: number) => string }
  ref?: Ref<HTMLElement>
}

export function Pagination({
  count,
  page: pageProp,
  defaultPage = 0,
  onChange,
  siblings = 1,
  compact,
  disabled,
  labels = {},
  ...props
}: PaginationProps) {
  const [value, setPage] = useControlled(pageProp, defaultPage, onChange)
  const last = Math.max(0, count - 1)
  const page = clamp(value, 0, last)
  const go = (to: number) => {
    if (!disabled && to !== page && to >= 0 && to <= last) setPage(to)
  }
  const arrow = (d: 1 | -1, icon: string, label: string) => (
    <button
      type="button"
      className="vsl-pagination__button"
      // Not `disabled`: the button just pressed would lose focus on the last page.
      aria-disabled={disabled || (d < 0 ? page === 0 : page === last) || undefined}
      aria-label={label}
      title={label}
      onClick={() => go(page + d)}
    >
      <Icon className="vsl-pagination__icon" name={icon} />
    </button>
  )
  const previous = arrow(-1, 'chevron_left', labels.previous ?? 'Previous page')
  const next = arrow(1, 'chevron_right', labels.next ?? 'Next page')
  const { className, style, rest } = rootProps('vsl-pagination', props)
  return (
    <nav aria-label={labels.nav ?? 'Pages'} {...rest} className={className} style={style}>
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
                <button
                  type="button"
                  className="vsl-pagination__button"
                  aria-label={labels.page?.(p + 1) ?? `Page ${p + 1}`}
                  aria-current={p === page ? 'page' : undefined}
                  aria-disabled={disabled || undefined}
                  onClick={() => go(p)}
                >
                  {p + 1}
                </button>
              )}
            </li>
          ))}
          <li>{next}</li>
        </ul>
      )}
    </nav>
  )
}
