'use client'
// PageDots: the small page control under a grid or a carousel — a 28 --vsl-s1 pill of dots, the current one a wide
// dash; stood up (`landscape`) beside a grid that pages vertically. PageStrip is the large one.
// Parts: .vsl-page-dots[data-landscape] · __dot[aria-current]. Tokens: --vsl-page-dots-size 6.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import type { HTMLAttributes, Ref } from 'react'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './pagedots.css'

export interface PageDotsProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** How many pages there are. */
  count: number
  /** The current page, from 0 (controlled). Leave out for dots that keep it themselves. */
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  /** Stands up, for pages that flip vertically. */
  landscape?: boolean
  /** `page` names a dot by its number, from 1. */
  labels?: LabelsOf<'grid'>
  ref?: Ref<HTMLDivElement>
}

export function PageDots({
  count,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  landscape,
  labels: own,
  ...props
}: PageDotsProps) {
  const labels = useLabels('grid', own)
  const [at, setPage] = useControlled(pageProp, defaultPage, onPageChange)
  const page = Math.min(at, count - 1) // the last pages may be taken away
  const { className, style, rest } = rootProps('vsl-page-dots', props)
  return (
    <div data-landscape={landscape || undefined} {...rest} className={className} style={style}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          className="vsl-page-dots__dot"
          aria-label={labels.page(i + 1)}
          aria-current={i === page ? 'page' : undefined}
          onClick={() => i !== page && setPage(i)}
        />
      ))}
    </div>
  )
}
