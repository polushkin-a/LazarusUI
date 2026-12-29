// What a table works out from its rows: the order, the page, the selection. And the buttons of a pagination.
import { clamp } from './math'

/** What a column sorts by. */
export type SortValue = string | number | boolean | Date | null | undefined
export interface SortBy {
  /** The `key` of the column. */
  key: string
  dir: 'asc' | 'desc'
}

const isEmpty = (v: SortValue) =>
  v === null || v === undefined || v === '' || (typeof v !== 'string' && Number.isNaN(Number(v)))

/** Rows in the order of `sort`; equal ones keep theirs. Text sorts as people read it ("Item 2" before "Item 10"), and
 * rows without a value go last either way. */
export function sortRows<Row>(
  rows: readonly Row[],
  dir: SortBy['dir'],
  value: (row: Row) => SortValue,
  locale?: string,
): Row[] {
  const text = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
  const sign = dir === 'asc' ? 1 : -1
  return rows
    .map((row) => ({ row, v: value(row) }))
    .sort((a, b) => {
      if (isEmpty(a.v) || isEmpty(b.v)) return Number(isEmpty(a.v)) - Number(isEmpty(b.v))
      if (typeof a.v === 'string' || typeof b.v === 'string') return sign * text.compare(String(a.v), String(b.v))
      return sign * (Number(a.v) - Number(b.v))
    })
    .map((r) => r.row)
}

/** The sort after a press on a column's head: up, then down, then as the rows came. */
export function nextSort(sort: SortBy | null, key: string): SortBy | null {
  if (sort?.key !== key) return { key, dir: 'asc' }
  return sort.dir === 'asc' ? { key, dir: 'desc' } : null
}

/** How much of `keys` is selected. */
export function selectionOf(keys: readonly string[], selected: readonly string[]): 'all' | 'some' | 'none' {
  const set = new Set(selected)
  const n = keys.filter((k) => set.has(k)).length
  if (!n) return 'none'
  return n === keys.length ? 'all' : 'some'
}

/** Reserve explicit ids across all loaded pages before assigning positional keys to rows without one. */
export function rowKeys(rows: readonly unknown[], start: number): string[] {
  const ids = rows.map((row) => (row as { id?: unknown }).id)
  const taken = new Set(ids.map(String))
  return ids.map((id, i) => {
    if (id != null) return String(id)
    let key = `#${start + i}`
    while (taken.has(key)) key = `#${key}`
    return key
  })
}

/** The selection with `keys` put in or taken out; the rest of it stays. */
export function withKeys(selected: readonly string[], keys: readonly string[], on: boolean): string[] {
  const set = new Set(keys)
  const rest = selected.filter((k) => !set.has(k))
  return on ? [...rest, ...keys] : rest
}

/** The pages `total` items take, at least one. */
export const pageCount = (total: number, size: number): number => Math.max(1, Math.ceil(total / Math.max(1, size)))

/**
 * The buttons of a pagination: page indexes, with `null` where some are left out. The first and the last page are
 * always there, and `siblings` on either side of the current one. Their number stays the same on every page, so that
 * the buttons don't move under the pointer.
 */
export function pageItems(page: number, count: number, siblings = 1): (number | null)[] {
  const all = (n: number, from = 0) => Array.from({ length: n }, (_, i) => from + i)
  const run = siblings * 2 + 1
  if (count <= run + 4) return all(count)
  const start = clamp(page - siblings, 2, count - 2 - run)
  return [0, start > 2 ? null : 1, ...all(run, start), start + run < count - 2 ? null : count - 2, count - 1]
}
