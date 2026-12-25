import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'

/** A layout effect in the browser and on a device, a plain effect on the server (where layout effects warn). */
export const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** The newest `value`, for a listener or a timer that outlives the render it was made in. Read it there, not while
 * rendering: it is written once the render is on the screen. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value)
  useIsoLayoutEffect(() => {
    ref.current = value
  })
  return ref
}
