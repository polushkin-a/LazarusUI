'use client'
// v2 page strip (canon: PC - Home, under the deck). The big page selector: a 64 --s1 pill of 34×52 page cards
// (current = --pc + 2px --primary ring, a drop target while dragging = --primary) and a dashed "add page" card.
// The small dots inside the phone are the grid's own PageDots — this is the PC-scale control. With `onMove` a card
// drags along the strip to reorder pages; DOM only, the RN twin doesn't.
// Parts: .lz-page-strip[data-dragging] · __page[data-current][data-hot][data-movable] · __add · __add-icon.
import { type HTMLAttributes, type PointerEvent as ReactPointerEvent, type Ref, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import './pages.css'

const SLOT = 40 // a card (34) + the gap (6)

export interface PageStripProps
  extends StyleProps,
    NativeProps<
      HTMLAttributes<HTMLDivElement>,
      'pages' | 'page' | 'onPage' | 'onAdd' | 'hot' | 'label' | 'title' | 'onMove' | 'movable'
    > {
  pages: number
  page: number
  onPage: (i: number) => void
  onAdd?: () => void
  /** The page a dragged tile would land on (lights --primary). */
  hot?: number | null
  label?: (i: number) => string
  title?: (i: number) => string
  /** Drag a card along the strip to reorder pages: page `from` takes `to`'s place. Absent = no dragging. */
  onMove?: (from: number, to: number) => void
  /** Only the first `movable` pages drag and take a dragged one (the rest — an empty page — stay put). */
  movable?: number
  ref?: Ref<HTMLDivElement>
}

export function PageStrip({
  pages,
  page,
  onPage,
  onAdd,
  hot,
  label = (i) => String(i + 1),
  title = (i) => `Page ${i + 1}`,
  onMove,
  movable = pages,
  ref,
  ...props
}: PageStripProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-page-strip', props)
  const strip = useRef<HTMLDivElement>(null)
  const stripRef = useMergedRef(strip, ref)
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const dragged = useRef(false) // swallow the click that ends a drag
  const down = (e: ReactPointerEvent, from: number) => {
    dragged.current = false
    if (!onMove || e.button !== 0 || from >= movable || movable < 2) return
    const x0 = e.clientX
    const left = (strip.current?.getBoundingClientRect().left ?? 0) + 6 // the strip's padding
    let to = from
    const move = (ev: PointerEvent) => {
      if (!dragged.current && Math.abs(ev.clientX - x0) < 4) return
      dragged.current = true
      to = Math.max(0, Math.min(movable - 1, Math.floor((ev.clientX - left + 3) / SLOT)))
      setDrag({ from, to })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setDrag(null)
      if (dragged.current && to !== from) onMove(from, to)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  // While dragging, the cards already stand in the new order (each keeps its own number and key).
  const order = Array.from({ length: pages }, (_, i) => i)
  if (drag) order.splice(drag.to, 0, ...order.splice(drag.from, 1))
  const canMove = !!onMove && movable > 1
  return (
    <div data-dragging={drag ? '' : undefined} {...lzRest} className={lzClass} style={lzStyle} ref={stripRef}>
      {order.map((i) => (
        <button
          key={i}
          type="button"
          className="lz-page-strip__page"
          data-current={i === page || undefined}
          data-hot={i === hot || i === drag?.from || undefined}
          data-movable={(canMove && i < movable) || undefined}
          title={title(i)}
          onPointerDown={(e) => down(e, i)}
          onClick={() => {
            if (dragged.current) dragged.current = false
            else onPage(i)
          }}
        >
          {label(i)}
        </button>
      ))}
      {onAdd && (
        <button type="button" className="lz-page-strip__add" title="Add page" aria-label="Add page" onClick={onAdd}>
          <Icon className="lz-page-strip__add-icon" name="add" />
        </button>
      )}
    </div>
  )
}
