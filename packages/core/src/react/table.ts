import { useMemo } from 'react'
import { dateFormat } from '../intl'
import { clamp } from '../math'
import { rowKeys, nextSort, pageCount, selectionOf, type SortBy, sortRows, type SortValue, withKeys } from '../table'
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
  // The places of the rows in their order: a row is known by its place, the same one may stand in two.
  // Kept while the rows and the column are the same objects: a tick needn't sort a long list again.
  const order = useMemo(() => {
    const places = rows.map((_, i) => i)
    return dir && sortCol ? sortRows(places, dir, (i) => valueIn(sortCol, rows[i] as Row), locale) : places
  }, [rows, dir, sortCol, locale])
  const all = total ?? rows.length
  const pages = pageSize ? pageCount(all, pageSize) : 1
  const page = clamp(at, 0, pages - 1)
  const from = pageSize ? page * pageSize : 0
  const whole = total === undefined
  const places = useMemo(
    () => (pageSize && whole ? order.slice(from, from + pageSize) : order),
    [order, pageSize, whole, from],
  )
  const shown = useMemo(() => places.map((i) => rows[i] as Row), [places, rows])
  // A table whose pages come from a server has only the rows of one page.
  const start = whole ? 0 : from
  // The same until the rows or the choice change: a long table is drawn again at each few rows it scrolls.
  const getKey = useMemo(() => {
    if (rowKey) return (row: Row) => rowKey(row)
    const keys = rowKeys(rows, start)
    return (_: Row, i: number) => keys[i] as string
  }, [rowKey, rows, start])
  const keys = useMemo(() => shown.map((row, i) => getKey(row, places[i] as number)), [shown, places, getKey])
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
