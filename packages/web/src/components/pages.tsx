// v2 page strip (canon: PC - Home, under the deck). The big page selector: a 64 --s1 pill of 34×52 page cards
// (current = --pc + 2px --primary ring, a drop target while dragging = --primary) and a dashed "add page" card.
// The small dots inside the phone are the grid's own PageDots — this is the PC-scale control. With `onMove` a card
// drags along the strip to reorder pages (Lazarus docs/interactions/PAGES.md §6); DOM only, the RN twin doesn't.
import { type PointerEvent as ReactPointerEvent, type HTMLAttributes, useRef, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, sc, fs } from '../system'

const Strip = styled.div`
  height: ${sc(64)};
  box-sizing: border-box;
  padding: ${sc(6)};
  border-radius: 24px;
  background: var(--s1);
  display: inline-flex;
  align-items: center;
  gap: ${sc(6)};
`
const Card = styled.button<{ $on: boolean; $hot: boolean }>`
  width: ${sc(34)};
  height: ${sc(52)};
  box-sizing: border-box;
  padding: ${sc(5)};
  border: none;
  border-radius: 12px;
  background: ${(p) => (p.$hot ? 'var(--primary)' : p.$on ? 'var(--pc)' : 'var(--s2)')};
  box-shadow: ${(p) => (p.$on ? '0 0 0 2px var(--primary)' : 'none')};
  color: ${(p) => (p.$hot ? 'var(--on-primary)' : p.$on ? 'var(--on-pc)' : 'var(--on-var)')};
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  font-family: var(--font-mono);
  font-size: ${fs(11)};
  font-weight: 700;
  cursor: pointer;
  transition:
    box-shadow 0.23s var(--fx),
    background-color 0.23s var(--fx),
    transform 0.36s var(--sp-fast);
  &:hover {
    filter: brightness(1.12);
  }
  &:active {
    transform: scale(0.92);
  }
`
const Add = styled.button`
  width: ${sc(34)};
  height: ${sc(52)};
  border: none;
  border-radius: 12px;
  background: transparent;
  box-shadow: inset 0 0 0 1.5px var(--outline);
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    background: var(--s2);
    color: var(--on);
  }
`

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
  ...props
}: PageStripProps) {
  const {
    className: lzClass,
    style: lzStyle,
    rest: lzRest,
  } = rootProps('lz-PageStrip', props as typeof props & { ref?: unknown })
  const strip = useRef<HTMLDivElement>(null)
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
  return (
    <Strip {...lzRest} className={lzClass} style={lzStyle} ref={strip}>
      {order.map((i) => (
        <Card
          key={i}
          $on={i === page}
          $hot={i === hot || i === drag?.from}
          title={title(i)}
          style={onMove && i < movable && movable > 1 ? { cursor: drag ? 'grabbing' : 'grab' } : undefined}
          onPointerDown={(e) => down(e, i)}
          onClick={() => {
            if (dragged.current) dragged.current = false
            else onPage(i)
          }}
        >
          {label(i)}
        </Card>
      ))}
      {onAdd && (
        <Add title="Add page" onClick={onAdd}>
          <Icon name="add" size={20} color="currentColor" />
        </Add>
      )}
    </Strip>
  )
}
