'use client'
// page strip. The big page selector: a 64 --vsl-s1 pill of 34×52 page cards
// (current = --vsl-pc + 2px --vsl-primary ring, a drop target while dragging = --vsl-primary) and a dashed "add page"
// card. The small one is PageDots. With `onMove` a card
// drags along the strip to reorder pages (Esc puts it back), and Alt+←/→ moves the focused card.
// Parts: .vsl-page-strip[data-dragging] · __page[data-current][data-hot][data-movable] · __add · __add-icon.
import { useControlled, useLabels, useLatest } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { moveItem } from '@unspoken/vessel-ui-core/internal'
import {
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  useEffect,
  useRef,
  useState,
} from 'react'
import { isRtl } from '../a11y'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import './pages.css'

export interface PageStripProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** How many pages there are. */
  count: number
  /** The current page, from 0 (controlled). Leave out for a strip that keeps it itself. */
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  onAdd?: () => void
  /** The page a dragged tile would land on (lights --vsl-primary). */
  hot?: number | null
  /** `page` names a card and is its tooltip, `number` stands on it; both get the page's number, from 1. `add` names the
   * add card. */
  labels?: LabelsOf<'pageStrip'>
  /** Drag a card along the strip to reorder pages: page `from` takes `to`'s place. Absent = no dragging. */
  onMove?: (from: number, to: number) => void
  /** Only the first `movable` pages drag and take a dragged one (the rest — an empty page — stay put). */
  movable?: number
  ref?: Ref<HTMLDivElement>
}

export function PageStrip({
  count,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  onAdd,
  hot,
  labels: own,
  onMove,
  movable = count,
  ref,
  ...props
}: PageStripProps) {
  const labels = useLabels('pageStrip', own)
  const { className: vslClass, style: vslStyle, rest: vslRest } = rootProps('vsl-page-strip', props)
  const [at, setPage] = useControlled(pageProp, defaultPage, onPageChange)
  const page = Math.min(at, count - 1) // the last pages may be taken away
  const strip = useRef<HTMLDivElement>(null)
  const stripRef = useMergedRef(strip, ref)
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const dragged = useRef(false) // swallow the click that ends a drag
  const refocus = useRef<number | null>(null) // after a keyboard move, the card to focus at its new place
  useEffect(() => {
    if (refocus.current == null) return
    strip.current?.querySelectorAll<HTMLElement>('.vsl-page-strip__page')[refocus.current]?.focus()
    refocus.current = null
  })
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), []) // taken away in the middle of a drag
  const canMove = !!onMove && movable > 1
  const now = useLatest({ onMove, movable }) // the pages may change under a held card
  const down = (e: ReactPointerEvent, from: number) => {
    dragged.current = false
    if (!onMove || !canMove || drag || e.button !== 0 || from >= movable) return
    const id = e.pointerId
    const { clientX: x0, clientY: y0 } = e
    // The middles of the slots as drawn: the card goes to the one nearest the pointer, in whichever row it is.
    const slots = [...(strip.current?.querySelectorAll<HTMLElement>('.vsl-page-strip__page') ?? [])]
      .slice(0, movable)
      .map((c) => c.getBoundingClientRect())
      .map((r) => [r.left + r.width / 2, r.top + r.height / 2] as const)
    let to = from
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      if (!dragged.current && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return
      dragged.current = true
      const far = slots.map(([x, y]) => Math.hypot(ev.clientX - x, ev.clientY - y))
      to = far.indexOf(Math.min(...far))
      setDrag({ from, to })
    }
    const end = (commit: boolean) => (ev?: PointerEvent) => {
      if (ev && ev.pointerId !== id) return
      stop.current = null
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', esc, true)
      setDrag(null)
      const pages = now.current
      if (commit && dragged.current && to !== from && Math.max(from, to) < pages.movable) pages.onMove?.(from, to)
      if (ev && !commit) dragged.current = false
    }
    const up = end(true)
    const cancel = end(false)
    const esc = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== 'Escape' || !dragged.current) return
      // The drag's own Esc: a dialog the strip is in stays open. The click that follows is still the drag's.
      ev.preventDefault()
      ev.stopPropagation()
      cancel()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', esc, true)
    stop.current = cancel
  }
  const key = (e: KeyboardEvent, from: number) => {
    dragged.current = false // a click by a key is no drag's
    if (!onMove || !canMove || !e.altKey || from >= movable) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const fwd = (e.key === 'ArrowRight') !== isRtl(e.currentTarget) ? 1 : -1
    const to = from + fwd
    if (to < 0 || to >= movable) return
    e.preventDefault()
    refocus.current = to
    onMove(from, to)
  }
  // While dragging, the cards already stand in the new order (each keeps its own number and key).
  const cards = Array.from({ length: count }, (_, i) => i)
  const order = drag ? moveItem(cards, drag.from, drag.to) : cards
  return (
    <div data-dragging={drag ? '' : undefined} {...vslRest} className={vslClass} style={vslStyle} ref={stripRef}>
      {order.map((i) => (
        <button
          key={i}
          type="button"
          className="vsl-page-strip__page"
          aria-current={i === page ? 'page' : undefined}
          aria-label={labels.page(i + 1)}
          aria-keyshortcuts={canMove && i < movable ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
          data-current={i === page || undefined}
          data-hot={i === hot || i === drag?.from || undefined}
          data-movable={(canMove && i < movable) || undefined}
          title={labels.page(i + 1)}
          onPointerDown={(e) => down(e, i)}
          onKeyDown={(e) => key(e, i)}
          onClick={() => {
            if (dragged.current) dragged.current = false
            else if (i !== page) setPage(i)
          }}
        >
          {labels.number(i + 1)}
        </button>
      ))}
      {onAdd && (
        <button
          type="button"
          className="vsl-page-strip__add"
          title={labels.add}
          aria-label={labels.add}
          onClick={onAdd}
        >
          <Icon className="vsl-page-strip__add-icon" name="add" />
        </button>
      )}
    </div>
  )
}
