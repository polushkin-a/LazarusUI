import { useMemo } from 'react'
import { dateFormat } from '../intl'
import { clamp } from '../math'
import { keysOf, nextSort, pageCount, selectionOf, type SortBy, sortRows, type SortValue, withKeys } from '../table'
import { useControlled } from './controlled'

interface Column<Row> {
  key: string
  value?: (row: Row) => SortValue
}

const valueIn = <Row>(c: Column<Row>, row: Row): SortValue =>
  c.value ? c.value(row) : (row as Record<string, SortValue>)[c.key]

/** What a Table keeps: the order, the page and the selection, and the rows they leave to show. */
export function useTable<Row>({
  columns,
  rows,
  rowKey,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  manualSort,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  pageSize,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  total,
  locale,
}: {
  columns: Column<Row>[]
  rows: readonly Row[]
  rowKey?: (row: Row) => string
  sort?: SortBy | null
  defaultSort?: SortBy | null
  onSortChange?: (sort: SortBy | null) => void
  manualSort?: boolean
  selected?: string[]
  defaultSelected?: string[]
  onSelectedChange?: (keys: string[]) => void
  pageSize?: number
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  total?: number
  locale?: string
}) {
  const [sort, setSort] = useControlled<SortBy | null>(sortProp, defaultSort, onSortChange)
  const [selected, setSelected] = useControlled<string[]>(selectedProp, defaultSelected, onSelectedChange)
  const [at, setPage] = useControlled(pageProp, defaultPage, onPageChange)

  const sortCol = manualSort ? undefined : columns.find((c) => c.key === sort?.key)
  const dir = sort?.dir
  // Kept while the rows and the column are the same objects: a tick needn't sort a long list again.
  const sorted = useMemo(
    () => (dir && sortCol ? sortRows(rows, dir, (r) => valueIn(sortCol, r), locale) : rows),
    [rows, dir, sortCol, locale],
  )
  const all = total ?? rows.length
  const pages = pageSize ? pageCount(all, pageSize) : 1
  const page = clamp(at, 0, pages - 1)
  const from = pageSize ? page * pageSize : 0
  const shown = useMemo(
    () => (pageSize && total === undefined ? sorted.slice(from, from + pageSize) : sorted),
    [sorted, pageSize, total === undefined, from],
  )
  const start = total === undefined ? 0 : from
  const keyOf = useMemo(() => rowKey ?? keysOf(rows, start), [rowKey, rows, start])
  // The same until the rows or the choice change: a long table is drawn again at each few rows it scrolls.
  const keys = useMemo(() => shown.map(keyOf), [shown, keyOf])
  const chosen = useMemo(() => new Set(selected), [selected])
  const state = useMemo(() => selectionOf(keys, selected), [keys, selected])

  const textIn = (c: Column<Row>, row: Row) => {
    const v = valueIn(c, row)
    return v == null ? '' : v instanceof Date && !Number.isNaN(+v) ? dateFormat(locale).format(v) : String(v)
  }
  return {
    sort,
    /** A press on the head of a column. */
    sortBy: (key: string) => {
      setSort(nextSort(sort, key))
      if (page) setPage(0)
    },
    /** The rows to draw, and their keys. */
    shown,
    keys,
    /** Rows on all pages. */
    all,
    /** The place of the first and after the last row shown, for "1–10 of 57". */
    from,
    to: pageSize ? Math.min(from + pageSize, all) : all,
    page,
    pages,
    setPage,
    isSelected: (key: string) => chosen.has(key),
    /** How much of the page is selected. */
    state,
    select: (key: string, on: boolean) => setSelected(withKeys(selected, [key], on)),
    selectPage: () => setSelected(withKeys(selected, keys, state !== 'all')),
    /** The text of a cell. */
    textIn,
    /** What a row is called: the text of its first column, else its key. */
    nameOf: (row: Row, key: string) => (columns[0] && textIn(columns[0], row)) || key,
  }
}
