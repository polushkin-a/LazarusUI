'use client'
// Which rows of a long scrolling table are drawn (useRows in core), by the sizes the browser gives them. A row not drawn
// yet counts as high as those drawn first; when it turns out otherwise, the rows in sight stay where they are.
import { useIsoLayoutEffect, useLatest, useRows } from '@unspoken/vessel-ui-core/react'
import { type FocusEvent, type RefObject, useEffect, useRef, useState } from 'react'

/** A row's height before any is drawn. */
const GUESS = 48

interface Options {
  /** The box that scrolls, with one <table> in it. Without `limited` it is as high as its rows and draws them all. */
  scroll: RefObject<HTMLDivElement | null>
  limited: boolean
  keys: string[]
  /** What names the order and the page: a new one starts at its top. */
  order: string
  /** What the sizes depend on besides the width of the place: they are taken anew when it changes. */
  look: string
}

export function useRowWindow({ scroll, limited, keys, order, look }: Options) {
  // The widths the columns came to. Held, or they would shift with the texts of the rows that scroll in.
  const [widths, setWidths] = useState<number[] | null>(null)
  const known = useRef({
    /** What a row not drawn yet counts as. */
    row: 0,
    look: '',
    /** Whether the columns need more than the width of the place, whatever the rows. */
    wide: false,
    /** The rows for which the columns were last let go. */
    freed: '',
    order,
    /** The first row in sight, and where it began. */
    first: null as { key: string; at: number } | null,
    /** How far the place was scrolled, and whether the browser has cut that since: the content was shorter meanwhile. */
    top: 0,
    cut: false,
  }).current
  const rows = useRows({ limited, keys, guess: known.row || GUESS })
  const { on, starts, heights } = rows

  const place = () => {
    const el = scroll.current
    if (!el?.clientHeight) return
    known.top = el.scrollTop
    known.first = null
    if (!on) return
    const first = rows.rowAt(el.scrollTop)
    if (el.scrollTop > 0) known.first = { key: keys[first] as string, at: starts[first] as number }
    rows.place(el.scrollTop, el.clientHeight)
  }

  /** Takes the sizes of what is drawn; once they are all known, the rows in sight go back to where they were. */
  const measure = () => {
    const el = scroll.current
    if (!limited || !el?.clientHeight) return
    if (el.scrollTop < known.top && el.scrollTop + el.clientHeight > el.scrollHeight - 2) known.cut = true
    const now = `${el.clientWidth} ${look}`
    if (known.look !== now) {
      Object.assign(known, { look: now, row: 0, freed: '' })
      heights.clear()
      if (widths) return setWidths(null) // and again without them
    }
    const drawn = new Map<string, number>()
    // A transform around it changes what the browser says of the sizes; `offsetWidth` is rounded, though.
    const { width } = el.getBoundingClientRect()
    const scale = Math.abs(width - el.offsetWidth) < 1 ? 1 : width / el.offsetWidth
    for (const [i, tr] of Array.from(el.querySelector('tbody')?.children ?? []).entries()) {
      const key = keys[on ? Number(tr.getAttribute('aria-rowindex')) - 2 : i]
      if (key !== undefined && !drawn.has(key)) drawn.set(key, tr.getBoundingClientRect().height / scale)
    }
    const mean = [...drawn.values()].reduce((sum, h) => sum + h, 0) / drawn.size || 0
    if (!on) {
      // All rows are there. Their heights are for when more come, or the scroll would not be where it was.
      for (const [key, height] of drawn) heights.set(key, height)
      Object.assign(known, { row: mean, cut: false })
      return place()
    }
    const over = el.scrollWidth > el.clientWidth + 1
    if (!widths) {
      known.wide = over
      const heads = el.querySelector('tr')?.children ?? []
      // Rounded down: a hair too much would make the table scroll sideways.
      setWidths(Array.from(heads, (th) => Math.floor(Number.parseFloat(getComputedStyle(th).width) * 10) / 10 || 0))
    } else if (over && !known.wide) {
      // A longer word has scrolled in: the columns share the width anew, rather than reach out of the place. Once for
      // the same rows, whatever comes of it.
      const these = [...drawn.keys()].join()
      if (known.freed !== these) {
        known.freed = these
        return setWidths(null)
      }
    }
    let changed = false
    if (!known.row && mean) {
      known.row = mean
      changed = true
    }
    for (const [key, height] of drawn) {
      if (Math.abs((heights.get(key) ?? known.row) - height) > 0.5) changed = true
      heights.set(key, height)
    }
    if (changed) return rows.redraw()
    const { first } = known
    const at = first ? starts[keys.indexOf(first.key)] : undefined
    const moved = first && at !== undefined ? at - first.at : 0
    if (known.cut || Math.abs(moved) > 0.5) el.scrollTop = (known.cut ? known.top : el.scrollTop) + moved
    known.cut = false
    place()
  }
  const latest = useLatest(measure)

  useIsoLayoutEffect(() => {
    if (known.order !== order) {
      known.order = order
      Object.assign(known, { first: null, top: 0, cut: false })
      if (scroll.current) scroll.current.scrollTop = 0
    }
    measure()
  })
  // The place gets another width, or a row another height without a new drawing (a picture has loaded).
  useEffect(() => {
    const el = scroll.current
    if (!on || !el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => latest.current())
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => ro.disconnect()
  }, [on, scroll, latest])

  return {
    /** Whether some rows are left out. */
    on,
    parts: rows.parts,
    widths: on ? widths : null,
    onScroll: place,
    /** For the body of the table. */
    onFocus: (e: FocusEvent) => {
      const row = (e.target as Element).closest('[aria-rowindex]')?.getAttribute('aria-rowindex')
      const key = keys[Number(row) - 2]
      if (key !== undefined) rows.setFocus(key)
    },
  }
}
