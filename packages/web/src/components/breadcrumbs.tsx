'use client'
// v2 Breadcrumbs (canon: Ref - Components §15): a 32 back square (dim at the root), muted crumbs, the current one bold,
// a collapsed middle "…", crumb hover → --primary underline, and an "open next ›" affordance.
// APG breadcrumb: a labelled <nav> around an ordered list; crumbs are buttons, the current one and the "…" are text.
// Tokens: --lz-crumb-font-size 14 · --lz-helper-font-size 12. Parts: .lz-breadcrumbs · __back[aria-disabled] ·
// __back-icon · __list · __item · __separator · __crumb[aria-current][data-ellipsis] · __next.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './breadcrumbs.css'

export interface BreadcrumbsProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>> {
  /** The trail, root first. */
  path: string[]
  /** A crumb was clicked (its index). */
  onNavigate?: (i: number) => void
  onBack?: () => void
  /** Dim the back square at the root. */
  canBack?: boolean
  /** Hide the back square. */
  hideBack?: boolean
  /** Collapse the middle to "…" when longer than 3. */
  collapse?: boolean
  /** Adds an "open next ›" affordance. */
  onDeeper?: () => void
  /** Separator between crumbs (default `/`). */
  separator?: ReactNode
  /** Texts (i18n). */
  labels?: { nav?: string; back?: string; deeper?: string }
  ref?: Ref<HTMLElement>
}
export function Breadcrumbs({
  path,
  onNavigate,
  onBack,
  canBack = true,
  hideBack,
  collapse,
  onDeeper,
  separator = '/',
  labels = {},
  ...props
}: BreadcrumbsProps) {
  // Collapse the middle to "…" when the trail is long.
  const parts: { label: string; i: number; ellipsis?: boolean }[] =
    collapse && path.length > 3
      ? [
          { label: path[0], i: 0 },
          { label: '…', i: -1, ellipsis: true },
          { label: path[path.length - 1], i: path.length - 1 },
        ]
      : path.map((label, i) => ({ label, i }))
  const { className, style, rest } = rootProps('lz-breadcrumbs', props)
  const back = labels.back ?? 'Back'
  return (
    <nav aria-label={labels.nav ?? 'Breadcrumb'} {...(rest as object)} className={className} style={style}>
      {!hideBack && (
        <button
          type="button"
          className="lz-breadcrumbs__back"
          aria-disabled={canBack ? undefined : true}
          onClick={canBack ? onBack : undefined}
          title={back}
          aria-label={back}
        >
          <Icon className="lz-breadcrumbs__back-icon" name="chevron_left" />
        </button>
      )}
      <ol className="lz-breadcrumbs__list">
        {parts.map((p, k) => {
          const cur = p.i === path.length - 1
          return (
            <li key={`${p.label}-${k}`} className="lz-breadcrumbs__item">
              {k > 0 && (
                <span className="lz-breadcrumbs__separator" aria-hidden>
                  {separator}
                </span>
              )}
              {cur || p.ellipsis ? (
                <span
                  className="lz-breadcrumbs__crumb"
                  aria-current={cur ? 'page' : undefined}
                  data-ellipsis={p.ellipsis || undefined}
                >
                  {p.label}
                </span>
              ) : (
                <button type="button" className="lz-breadcrumbs__crumb" onClick={() => onNavigate?.(p.i)}>
                  {p.label}
                </button>
              )}
            </li>
          )
        })}
      </ol>
      {onDeeper && (
        <button type="button" className="lz-breadcrumbs__next" onClick={onDeeper}>
          {labels.deeper ?? 'open next ›'}
        </button>
      )}
    </nav>
  )
}
