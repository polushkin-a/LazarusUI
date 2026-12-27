// A queue of toasts, with no framework in it: `show` from anywhere (an event handler, a request's catch), and a
// `ToastRegion` of either renderer draws what `get` returns.

export interface ToastOptions {
  /** Showing a toast with the `id` of one that is up replaces it in place ("Uploading…" → "Done"). */
  id?: string
  tone?: 'info' | 'ok' | 'warn' | 'crit'
  title: string
  text?: string
  /** Leading icon (default per tone): a name, a path or an element. */
  icon?: string | object
  /** A button; pressing it also closes the toast. */
  action?: { label: string; onClick: () => void }
  /** Seconds before it closes itself; `null` (or `Infinity`) keeps it until it is closed. Default 5, and `null` for
   * `crit`: an error must not go away unread. */
  duration?: number | null
}
export interface ToastItem extends ToastOptions {
  id: string
  duration: number | null
  /** Goes up each time the toast is replaced: its countdown starts over. */
  version: number
  /** Closed, and playing its way out. */
  leaving: boolean
}
export interface Toaster {
  /** Queue a toast (a string is its title); returns its id. */
  show: (toast: ToastOptions | string) => string
  close: (id: string) => void
  /** Close every toast and empty the queue. */
  clear: () => void
  /** The toasts on screen, oldest first. The same array until something changes. */
  get: () => readonly ToastItem[]
  /** Calls `fn` after each change; returns the undo. */
  subscribe: (fn: () => void) => () => void
}

/** How long a closed toast stays for its exit animation, ms. */
export const TOAST_EXIT_MS = 200

/** Whether a countdown of so many seconds ends. A timer set for `Infinity`, or for more than it can count (24 days), would
 * fire at once instead. */
export const runsOut = (seconds: number): boolean => seconds * 1000 < 2 ** 31

/** Make a toast queue: at most `max` toasts are on screen, the rest wait for their turn. */
export function createToaster({ max = 3 }: { max?: number } = {}): Toaster {
  let all: ToastItem[] = []
  let shown: readonly ToastItem[] = []
  let made = 0
  const listeners = new Set<() => void>()
  const set = (next: ToastItem[]) => {
    all = next
    shown = all.slice(0, max)
    for (const fn of [...listeners]) fn()
  }
  const leave = (gone: (t: ToastItem) => boolean) => {
    const going = shown.filter((t) => gone(t) && !t.leaving).map((t) => `${t.id}@${t.version}`)
    const queued = all.slice(max).some(gone)
    if (!going.length && !queued) return
    set(all.flatMap((t, i) => (!gone(t) ? [t] : i < max ? [{ ...t, leaving: true }] : [])))
    // The same toast, still leaving: one shown again in the meantime stays, and one closed again has its own time.
    if (going.length)
      setTimeout(() => set(all.filter((t) => !(t.leaving && going.includes(`${t.id}@${t.version}`)))), TOAST_EXIT_MS)
  }
  return {
    show(toast) {
      const o = typeof toast === 'string' ? { title: toast } : toast
      const id = o.id ?? `toast-${++made}`
      const old = all.find((t) => t.id === id)
      const seconds = o.duration === undefined ? (o.tone === 'crit' ? null : 5) : o.duration
      const item: ToastItem = {
        ...o,
        id,
        duration: seconds !== null && runsOut(seconds) ? seconds : null,
        version: old ? old.version + 1 : 0,
        leaving: false,
      }
      set(old ? all.map((t) => (t === old ? item : t)) : [...all, item])
      return id
    },
    close: (id) => leave((t) => t.id === id),
    clear: () => leave(() => true),
    get: () => shown,
    subscribe(fn) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}
