'use client'
// page strip. The big page selector: a 64 --vsl-s1 pill of 34×52 page cards
// (current = --vsl-pc + 2px --vsl-primary ring, a drop target while dragging = --vsl-primary) and a dashed "add page"
// card. The small dots under a touch grid are the grid's own PageDots — this is the large control. With `onMove` a card
// drags along the strip to reorder pages (Esc puts it back), and Alt+←/→ moves the focused card; DOM only, the RN twin doesn't.
// Parts: .vsl-page-strip[data-dragging] · __page[data-current][data-hot][data-movable] · __add · __add-icon.
import { useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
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
  /** The current page, from 0. */
  page: number
  onPageChange: (page: number) => void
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
  page,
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
  const canMove = !!onMove && movable > 1
  const down = (e: ReactPointerEvent, from: number) => {
    dragged.current = false
    if (!onMove || !canMove || drag || e.button !== 0 || from >= movable) return
    const id = e.pointerId
    const x0 = e.clientX
    const rtl = isRtl(strip.current)
    // The slots as drawn (the cards scale with --vsl-scale): slot i starts halfway across the gap before it.
    const cards = [...(strip.current?.querySelectorAll<HTMLElement>('.vsl-page-strip__page') ?? [])]
      .slice(0, movable)
      .map((c) => c.getBoundingClientRect())
    const starts = cards.slice(1).map((r, i) => {
      const before = cards[i] as DOMRect
      return rtl ? (before.left + r.right) / 2 : (before.right + r.left) / 2
    })
    let to = from
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      if (!dragged.current && Math.abs(ev.clientX - x0) < 4) return
      dragged.current = true
      to = starts.filter((b) => (rtl ? ev.clientX <= b : ev.clientX >= b)).length
      setDrag({ from, to })
    }
    const end = (commit: boolean) => (ev?: PointerEvent) => {
      if (ev && ev.pointerId !== id) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', esc, true)
      setDrag(null)
      if (commit && dragged.current && to !== from) onMove(from, to)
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
  const order = Array.from({ length: count }, (_, i) => i)
  if (drag) order.splice(drag.to, 0, ...order.splice(drag.from, 1))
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
            else onPageChange(i)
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
