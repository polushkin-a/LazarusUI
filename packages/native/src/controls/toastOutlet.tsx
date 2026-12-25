// A Dialog and a Drawer are native windows of their own, over everything in the app's: a toast shown while one is open
// would lie under it. So each of them has an outlet, and the toasts move to the one opened last until it closes. Not
// part of the public API.
import { Fragment, type ReactNode, useEffect, useId, useSyncExternalStore } from 'react'

type Regions = readonly (readonly [string, ReactNode])[]

let outlets: readonly string[] = []
let regions: Regions = []
const listeners = new Set<() => void>()
const changed = () => {
  for (const f of listeners) f()
}
const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
const top = () => outlets.at(-1)
const shown = () => regions
const covered = () => outlets.length > 0
const nothing = () => undefined
const never = () => false
const EMPTY: Regions = []
const none = () => EMPTY

/** Where toasts are drawn while the window it is in is the last one opened. */
export function ToastOutlet() {
  const id = useId()
  useEffect(() => {
    outlets = [...outlets, id]
    changed()
    return () => {
      outlets = outlets.filter((o) => o !== id)
      changed()
    }
  }, [id])
  const mine = useSyncExternalStore(subscribe, top, nothing) === id
  const all = useSyncExternalStore(subscribe, shown, none)
  return mine ? all.map(([key, node]) => <Fragment key={key}>{node}</Fragment>) : null
}

/** Draws `node` in place, or in the outlet of the window that covers it. */
export function useToastOutlet(node: ReactNode): ReactNode {
  const id = useId()
  const away = useSyncExternalStore(subscribe, covered, never)
  // With every render, as `node` is new each time; the outlet draws it, not this component, so it doesn't loop.
  useEffect(() => {
    if (!away) return
    regions = regions.some(([k]) => k === id)
      ? regions.map((r) => (r[0] === id ? [id, node] : r))
      : [...regions, [id, node]]
    changed()
  })
  useEffect(() => {
    if (!away) return
    return () => {
      regions = regions.filter(([k]) => k !== id)
      changed()
    }
  }, [away, id])
  return away ? null : node
}
