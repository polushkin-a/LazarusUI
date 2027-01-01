'use client'
// The pointer and keyboard plumbing of a horizontal track (Slider, Fader, RangeSlider): press or drag to set the
// value (pointer capture keeps a pointer that drifts off), and the native range input's keys: arrows by a step (← / →
// mirrored in RTL), Page keys by a tenth, Home / End to the ends. The ruler knows the values it can take.
// A finger may as well be about to scroll the page: it sets nothing until it moves along the track, or is lifted where
// it came down. The track's `touch-action: pan-y` leaves a move up or down to the browser, which then cancels it here.
import type { Ruler } from '@unspoken/vessel-ui-core/internal'
import { useLatest } from '@unspoken/vessel-ui-core/react'
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { chord, isRtl } from './a11y'

/** How far a finger moves along the track before it is a drag, px. */
const SLOP = 4

/**
 * One pointer on a track: `onStart` where it takes hold, with the place it came down at, `onMove` as it goes on, `onEnd`
 * when it lets go. Places are along the track from 0 to 1, from the inline start. Any other finger is ignored.
 */
export function useTrackPress(
  on: { onStart: (at: number, down: number) => void; onMove: (at: number) => void; onEnd: () => void },
  inert?: boolean,
) {
  const press = useRef<{ id: number; x: number; from: number; held: boolean } | null>(null)
  const letGo = useLatest(on.onEnd)
  // Switched off under a finger: it holds nothing any more.
  useEffect(() => {
    if (!inert || !press.current) return
    press.current = null
    letGo.current()
  }, [inert, letGo])
  if (inert) return {}
  const at = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    // The track runs from the inline start: right-to-left layouts measure from the right edge.
    return (isRtl(e.currentTarget) ? r.right - e.clientX : e.clientX - r.left) / r.width
  }
  const end = (e: PointerEvent) => {
    const p = press.current
    if (p?.id !== e.pointerId) return
    press.current = null
    if (!p.held && e.type === 'pointerup') {
      on.onStart(at(e), p.from) // a tap
      on.onEnd()
    } else if (p.held) on.onEnd()
  }
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0 || press.current) return
      const held = e.pointerType !== 'touch'
      press.current = { id: e.pointerId, x: e.clientX, from: at(e), held }
      e.currentTarget.setPointerCapture?.(e.pointerId)
      if (held) on.onStart(at(e), at(e))
    },
    onPointerMove: (e: PointerEvent) => {
      const p = press.current
      if (p?.id !== e.pointerId) return
      if (p.held) return on.onMove(at(e))
      if (Math.abs(e.clientX - p.x) < SLOP) return
      p.held = true
      on.onStart(at(e), p.from)
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  }
}

/** Where a key takes a value, or `undefined` for a key that doesn't move it. */
export function keyTo(e: KeyboardEvent, value: number, { min, max, next, page, snap }: Ruler): number | undefined {
  if (chord(e)) return
  const ahead = isRtl(e.currentTarget) ? -1 : 1
  switch (e.key) {
    case 'ArrowRight':
      return next(value, ahead)
    case 'ArrowLeft':
      return next(value, ahead > 0 ? -1 : 1)
    case 'ArrowUp':
      return next(value, 1)
    case 'ArrowDown':
      return next(value, -1)
    case 'PageUp':
      return page(value, 1)
    case 'PageDown':
      return page(value, -1)
    case 'Home':
      return snap(min)
    case 'End':
      return snap(max)
  }
}

export interface RangeTrackOptions {
  value: number
  ruler: Ruler
  onChange: (v: number) => void
  /** The value a drag or a key ended on. */
  onChangeEnd?: (v: number) => void
  /** No pointer or keyboard input (disabled or read-only). */
  inert?: boolean
}

export function useRangeTrack({ value, ruler, onChange, onChangeEnd, inert }: RangeTrackOptions) {
  const [dragging, setDragging] = useState(false)
  // What a drag has asked for so far: it may end before the last change is drawn.
  const asked = useRef(value)
  const from = useRef(value)
  const now = useLatest(value)
  const set = (next: number) => {
    if (next === asked.current) return
    asked.current = next
    onChange(next)
  }
  const to = (at: number) => set(ruler.snap(ruler.valueAt(at)))
  const press = useTrackPress(
    {
      onStart: (at) => {
        setDragging(true)
        from.current = asked.current = now.current
        to(at)
      },
      onMove: to,
      onEnd: () => {
        setDragging(false)
        // The limits may have moved since the last move.
        if (asked.current !== from.current) onChangeEnd?.(ruler.within(asked.current))
      },
    },
    inert,
  )
  const onKeyDown = (e: KeyboardEvent) => {
    const next = keyTo(e, value, ruler)
    if (next === undefined) return
    e.preventDefault()
    asked.current = value
    set(next)
    if (asked.current !== value) onChangeEnd?.(asked.current)
  }
  return { dragging, handlers: inert ? {} : { ...press, onKeyDown } }
}
