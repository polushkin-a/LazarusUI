import { useMemo, useReducer, useRef, useState } from 'react'

/** A shorter list draws all its rows. */
const LONG = 100
/** Rows drawn before anything is known of the place (on the server, in the first pass). */
const FIRST = 40
/** The edges of what is drawn go by this many rows, so that a scroll does not draw the list at each one. */
const STEP = 8

/** What stands in a list: a row by its index, or the empty height of those left out from index `from` on. */
export type RowPart = { row: number } | { from: number; height: number }

/**
 * The rows of a long scrolling list that are in sight, with a view's height more above and below; empty heights stand in
 * for the rest and keep the height of the whole. Rows may differ in height: one counts as `guess` until its own is put
 * into `heights`, and then `redraw` is to be called.
 * The row that had the focus last stays drawn wherever it is, and its neighbours too, so Tab goes from it to the next.
 */
export function useRows({ limited, keys, guess }: { limited: boolean; keys: string[]; guess: number }) {
  const on = limited && keys.length > LONG
  const [[from, to], setRange] = useState<[number, number]>([0, FIRST])
  const [focus, setFocus] = useState<string | null>(null)
  const [version, redraw] = useReducer((n: number) => n + 1, 0)
  const heights = useRef(new Map<string, number>()).current

  /** Where each row begins, and the last one ends. */
  const starts = useMemo(() => {
    const at = [0]
    if (!on) return at
    let y = 0
    for (const k of keys) at.push((y += heights.get(k) ?? guess))
    // A log whose rows come and go for days does not keep the height of each.
    if (heights.size > keys.length * 2) {
      const here = new Set(keys)
      for (const k of heights.keys()) if (!here.has(k)) heights.delete(k)
    }
    return at
  }, [on, keys, guess, version, heights])
  const startOf = (i: number) => starts[i] as number

  /** The row that is `y` below the top of the first one; past an end, the row at that end. */
  const rowAt = (y: number) => {
    let [lo, hi] = [0, keys.length - 1]
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (startOf(mid) <= y) lo = mid
      else hi = mid - 1
    }
    return lo
  }

  /** Draws what belongs to a view `high` high, scrolled down by `top`. */
  const place = (top: number, high: number) => {
    if (!on) return
    // Rows that have gone may leave the scroll below the last one, until the place itself comes back.
    const y = Math.max(0, Math.min(top, startOf(keys.length) - high))
    const a = Math.floor(rowAt(y - high) / STEP) * STEP
    const b = Math.ceil((rowAt(y + 2 * high) + 1) / STEP) * STEP
    setRange((r) => (r[0] === a && r[1] === b ? r : [a, b]))
  }

  const parts = useMemo(() => {
    if (!on) return keys.map((_, row): RowPart => ({ row }))
    const kept = focus === null ? -1 : keys.indexOf(focus)
    const list: RowPart[] = []
    let next = 0
    const gap = (end: number) => {
      if (end > next) list.push({ from: next, height: startOf(end) - startOf(next) })
    }
    const add = (a: number, b: number) => {
      for (let row = Math.max(a, next); row < Math.min(b, keys.length); row++) {
        gap(row)
        list.push({ row })
        next = row + 1
      }
    }
    const near = () => kept >= 0 && add(kept - 1, kept + 2)
    if (kept < from) near()
    add(from, to)
    near()
    gap(keys.length)
    return list
  }, [on, keys, starts, from, to, focus])

  return { on, parts, starts, heights, redraw, rowAt, place, setFocus }
}
