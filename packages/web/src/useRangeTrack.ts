'use client'
// The pointer and keyboard plumbing of a horizontal range track (Slider, VolumeFader): press or drag to set the value
// (pointer capture keeps a finger that drifts off), and the native range input's keys — arrows by a step (← / →
// mirrored in RTL), Page keys by a tenth, Home / End to the ends. Values land on the step grid that starts at `min`.
import { snapToStep } from '@vessel-ui/core/internal'
import { type KeyboardEvent, type PointerEvent, useState } from 'react'
import { isRtl } from './a11y'

export interface RangeTrackOptions {
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  /** No pointer or keyboard input (disabled or read-only). */
  inert?: boolean
}

export function useRangeTrack({ value, min, max, step, onChange, inert }: RangeTrackOptions) {
  const [dragging, setDragging] = useState(false)
  const set = (v: number) => {
    const next = snapToStep(v, min, max, step)
    if (next !== value) onChange(next)
  }
  const at = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    // The track runs from the inline start: right-to-left layouts measure from the right edge.
    const x = isRtl(e.currentTarget) ? r.right - e.clientX : e.clientX - r.left
    set(min + (x / r.width) * (max - min))
  }
  const big = Math.max(step, (max - min) / 10)
  const KEYS: Record<string, number> = {
    ArrowRight: step,
    ArrowUp: step,
    ArrowLeft: -step,
    ArrowDown: -step,
    PageUp: big,
    PageDown: -big,
    Home: -Infinity,
    End: Infinity,
  }
  const stop = () => setDragging(false)
  const handlers = inert
    ? {}
    : {
        onKeyDown: (e: KeyboardEvent) => {
          const d = KEYS[e.key]
          if (d === undefined) return
          e.preventDefault()
          const flip = isRtl(e.currentTarget) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? -1 : 1
          set(value + d * flip)
        },
        onPointerDown: (e: PointerEvent) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture?.(e.pointerId)
          setDragging(true)
          at(e)
        },
        onPointerMove: (e: PointerEvent) => dragging && at(e),
        onPointerUp: stop,
        onPointerCancel: stop,
        onLostPointerCapture: stop,
      }
  return { dragging, handlers }
}
