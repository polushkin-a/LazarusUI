'use client'
// The pointer and keyboard plumbing of a horizontal track (Slider, VolumeFader, RangeSlider): press or drag to set the
// value (pointer capture keeps a pointer that drifts off), and the native range input's keys: arrows by a step (← / →
// mirrored in RTL), Page keys by a tenth, Home / End to the ends. Values land on the step grid that starts at `min`.
// A finger may as well be about to scroll the page: it sets nothing until it moves along the track, or is lifted where
// it came down. The track's `touch-action: pan-y` leaves a move up or down to the browser, which then cancels it here.
import { snapToStep } from '@vessel-ui/core/internal'
import { useLatest } from '@vessel-ui/core/react'
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { isRtl } from './a11y'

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

/** How far a key moves a value, or `undefined` for a key that doesn't: `±Infinity` for the ends. */
export function keyStep(e: KeyboardEvent, step: number, min: number, max: number): number | undefined {
  const big = Math.max(step, (max - min) / 10)
  const d: Record<string, number> = {
    ArrowRight: step,
    ArrowUp: step,
    ArrowLeft: -step,
    ArrowDown: -step,
    PageUp: big,
    PageDown: -big,
    Home: -Infinity,
    End: Infinity,
  }
  const by = d[e.key]
  const flip = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && isRtl(e.currentTarget)
  return by === undefined ? undefined : flip ? -by : by
}

export interface RangeTrackOptions {
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  /** The value a drag or a key ended on. */
  onChangeEnd?: (v: number) => void
  /** No pointer or keyboard input (disabled or read-only). */
  inert?: boolean
}

export function useRangeTrack({ value, min, max, step, onChange, onChangeEnd, inert }: RangeTrackOptions) {
  const [dragging, setDragging] = useState(false)
  // What a drag has asked for so far: it may end before the last change is drawn.
  const asked = useRef(value)
  const from = useRef(value)
  const now = useLatest(value)
  const set = (v: number) => {
    const next = snapToStep(v, min, max, step)
    if (next === asked.current) return
    asked.current = next
    onChange(next)
  }
  const to = (at: number) => set(min + at * (max - min))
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
        if (asked.current !== from.current) onChangeEnd?.(asked.current)
      },
    },
    inert,
  )
  const onKeyDown = (e: KeyboardEvent) => {
    const d = keyStep(e, step, min, max)
    if (d === undefined) return
    e.preventDefault()
    asked.current = value
    set(value + d)
    if (asked.current !== value) onChangeEnd?.(asked.current)
  }
  return { dragging, handlers: inert ? {} : { ...press, onKeyDown } }
}
