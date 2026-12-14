import { useEffect, useSyncExternalStore } from 'react'

// Whether a tile has a modal sheet open (the Discord mixer, …). The app can hold its own re-renders meanwhile — a
// live deck re-renders on every telemetry tick, and on a busy JS thread that starves the sheet's gestures (the
// mixer fader saw 100–200 ms stalls). Counted, so two sheets can't clear each other's flag.
let open = 0
const listeners = new Set<() => void>()
const emit = () => {
  for (const l of listeners) l()
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Mark a tile overlay as open for as long as `active` is true (call from the sheet's component). */
export function useTileOverlay(active: boolean): void {
  useEffect(() => {
    if (!active) return
    open++
    emit()
    return () => {
      open--
      emit()
    }
  }, [active])
}

/** True while any tile overlay is open. */
export function useTileOverlayOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open > 0,
    () => false,
  )
}
