'use client'
// The layer a lifted tile floats in: the browser's top layer (a manual popover), so nothing clips, scales or covers it
// — not a scrolling or transformed ancestor, not a modal <dialog> the grid sits in — while it stays inside the canvas
// in the DOM and so keeps the theme, knobs and fonts of the scope the grid is in.
import { type CSSProperties, type ReactNode, type Ref, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useIsoLayoutEffect } from '../a11y'

export function DragLayer({
  ref,
  style,
  children,
}: {
  ref: Ref<HTMLDivElement>
  style: CSSProperties
  children: ReactNode
}) {
  const layer = useRef<HTMLDivElement>(null)
  // Only ever rendered mid-drag, so never on a server.
  const topLayer = typeof HTMLElement.prototype.showPopover === 'function'
  useIsoLayoutEffect(() => {
    const el = layer.current
    if (!topLayer || !el) return
    el.showPopover()
    return () => el.hidePopover()
  }, [topLayer])
  const tile = (
    // A picture of the tile: nothing in it can be reached.
    <div ref={layer} className="vsl-grid-drag" popover={topLayer ? 'manual' : undefined} inert>
      <div ref={ref} className="vsl-grid-drag__box" style={style}>
        {children}
      </div>
    </div>
  )
  // A browser without popovers (before 2024): a <body> portal, unclipped but outside the theme scope.
  return topLayer ? tile : createPortal(tile, document.body)
}
