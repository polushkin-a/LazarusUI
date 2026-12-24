'use client'
// Table: rows of data under named columns. It can sort by a column, select rows, open a row on a press and split into
// pages. A table wider than its place scrolls sideways; with `maxHeight` it scrolls under its head.
// A plain <table>, no grid of keys: Tab goes through its controls. The first column names the row (<th scope="row">).
// With `onRowClick` its content is a <button> stretched over the row, as in ListRow; controls in other cells stay above.
// Parts: .vsl-table[data-dense] · __scroll · __table · __caption · __head · __sort · __sort-icon[data-dir] ·
// __row[data-selected][data-action] · __cell[data-align] · __action · __check · __empty · __footer · __range.
// Tokens: --vsl-table-bg (--vsl-s1) · --vsl-table-radius 18 · --vsl-table-row-height 48 (dense 36) ·
// --vsl-table-cell-padding 14 · --vsl-table-font-size 14, and Pagination's.
import {
  clamp,
  keysOf,
  nextSort,
  pageCount,
  type SortBy,
  type SortValue,
  selectionOf,
  sortRows,
  withKeys,
} from '@vessel-ui/core'
import { type HTMLAttributes, type ReactNode, type Ref, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type Size, type StyleProps, toCss, useControlled } from '../system'
import { Check } from './check'
import { Pagination, type PaginationProps } from './pagination'
import { Skeleton } from './progress'
import './table.css'

export interface TableColumn<Row> {
  /** Names the column: in `sort`, and the field of a row it shows unless `value` says otherwise. */
  key: string
  title: string
  /** What the cell shows as text and sorts by. Default: `row[key]`. */
  value?: (row: Row) => SortValue
  /** What the cell shows, when it isn't the text of `value`. */
  render?: (row: Row) => ReactNode
  /** Default `start`; numbers read best at the `end`. */
  align?: 'start' | 'center' | 'end'
  width?: Size
  minWidth?: Size
  /** Its head sorts by it: up, down, and back to the order of `rows`. */
  sortable?: boolean
}

export interface TableProps<Row>
  extends Omit<StyleProps, 'height' | 'maxHeight'>,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'onSelect'> {
  columns: TableColumn<Row>[]
  rows: readonly Row[]
  /** What tells a row from the others. Default: its `id`, or its place in the table (`#0`) if it has none. */
  rowKey?: (row: Row) => string
  /** A title above, which also names the table. */
  caption?: ReactNode
  /** Names the table without a visible title. */
  'aria-label'?: string
  /** The order (controlled), `null` for that of `rows`. Leave out for a table that keeps it itself. */
  sort?: SortBy | null
  defaultSort?: SortBy | null
  onSort?: (sort: SortBy | null) => void
  /** `rows` come sorted already (by a server): only show the order and report `onSort`. */
  manualSort?: boolean
  /** Adds a column of checkboxes. The one in the head takes the rows on the page. */
  selectable?: boolean
  /** Keys of the selected rows (controlled). */
  selected?: string[]
  defaultSelected?: string[]
  onSelect?: (keys: string[]) => void
  /** Makes the rows pressable. */
  onRowClick?: (row: Row) => void
  /** Rows per page; leave out for all of them at once. */
  pageSize?: number
  /** The page, from 0 (controlled). */
  page?: number
  defaultPage?: number
  onPage?: (page: number) => void
  /** Rows on all pages when `rows` hold one page only (from a server). */
  total?: number
  /** Rows are on their way: grey lines in place of none, or the old ones dimmed. */
  loading?: boolean
  /** Shown in place of rows when there are none. Default "Nothing to show". */
  empty?: ReactNode
  /** Lower rows. */
  dense?: boolean
  /** The rows scroll under the head when they are higher than this. */
  maxHeight?: Size
  /** Language of the text order and of dates. Default: the browser's. */
  locale?: string
  /** Texts (i18n). `range` stands by the pages: "1–10 of 57". */
  labels?: {
    selectAll?: string
    selectRow?: (name: string) => string
    loading?: string
    range?: (from: number, to: number, total: number) => string
    pages?: PaginationProps['labels']
  }
  ref?: Ref<HTMLDivElement>
}

function valueIn<Row>(c: TableColumn<Row>, row: Row): SortValue {
  return c.value ? c.value(row) : (row as Record<string, SortValue>)[c.key]
}
const textOf = (v: SortValue, locale?: string) =>
  v == null ? '' : v instanceof Date ? v.toLocaleDateString(locale) : String(v)

export function Table<Row>({
  columns,
  rows,
  rowKey,
  caption,
  'aria-label': ariaLabel,
  sort: sortProp,
  defaultSort = null,
  onSort,
  manualSort,
  selectable,
  selected: selectedProp,
  defaultSelected = [],
  onSelect,
  onRowClick,
  pageSize,
  page: pageProp,
  defaultPage = 0,
  onPage,
  total,
  loading,
  empty = 'Nothing to show',
  dense,
  maxHeight,
  locale,
  labels = {},
  ...props
}: TableProps<Row>) {
  const [sort, setSort] = useControlled<SortBy | null>(sortProp, defaultSort, onSort)
  const [selected, setSelected] = useControlled<string[]>(selectedProp, defaultSelected, onSelect)
  const [at, setPage] = useControlled(pageProp, defaultPage, onPage)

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
  const shown = pageSize && total === undefined ? sorted.slice(from, from + pageSize) : sorted
  const start = total === undefined ? 0 : from
  const keyOf = useMemo(() => rowKey ?? keysOf(rows, start), [rowKey, rows, start])
  const keys = shown.map(keyOf)
  const chosen = new Set(selected)

  const scroll = useRef<HTMLDivElement>(null)
  // Another page or order starts at its top.
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0
  }, [page, sort?.key, dir])
  const { scrolls, narrow } = usePlace(scroll)
  const captionId = useId()
  const cells = columns.length + (selectable ? 1 : 0)

  const head = (c: TableColumn<Row>) => {
    const own = sort?.key === c.key ? sort.dir : undefined
    return (
      <th
        key={c.key}
        scope="col"
        className="vsl-table__head"
        data-align={c.align}
        aria-sort={own && (own === 'asc' ? 'ascending' : 'descending')}
        style={{ width: toCss(c.width), minWidth: toCss(c.minWidth) }}
      >
        {c.sortable ? (
          <button
            type="button"
            className="vsl-table__sort"
            onClick={() => {
              setSort(nextSort(sort, c.key))
              if (page) setPage(0)
            }}
          >
            {c.title}
            <Icon
              className="vsl-table__sort-icon"
              data-dir={own}
              name={own === 'desc' ? 'arrow_downward' : 'arrow_upward'}
            />
          </button>
        ) : (
          c.title
        )}
      </th>
    )
  }
  const body = (row: Row, i: number) => {
    const key = keys[i] as string
    const on = chosen.has(key)
    const first = columns[0]
    const name = first ? textOf(valueIn(first, row), locale) || key : key
    return (
      <tr
        key={key}
        className="vsl-table__row"
        data-selected={on || undefined}
        data-action={onRowClick ? '' : undefined}
      >
        {selectable && (
          <td className="vsl-table__check">
            <Check
              on={on}
              aria-label={labels.selectRow?.(name) ?? `Select ${name}`}
              onChange={(v) => setSelected(withKeys(selected, [key], v))}
            />
          </td>
        )}
        {columns.map((c, n) => {
          const content = c.render ? c.render(row) : textOf(valueIn(c, row), locale)
          if (n > 0)
            return (
              <td key={c.key} className="vsl-table__cell" data-align={c.align}>
                {content}
              </td>
            )
          return (
            <th key={c.key} scope="row" className="vsl-table__cell" data-align={c.align}>
              {onRowClick ? (
                <button
                  type="button"
                  className="vsl-table__action vsl-unbutton"
                  // an empty cell has no text to name it
                  aria-label={content == null || content === '' ? name : undefined}
                  onClick={() => onRowClick(row)}
                >
                  {content}
                </button>
              ) : (
                content
              )}
            </th>
          )
        })}
      </tr>
    )
  }
  const state = selectionOf(keys, selected)
  const { className, style, rest } = rootProps('vsl-table', props)
  const named = { 'aria-label': ariaLabel, 'aria-labelledby': caption != null && !ariaLabel ? captionId : undefined }
  return (
    <div {...rest} data-dense={dense || undefined} className={className} style={style}>
      {caption != null && (
        <div className="vsl-table__caption" id={captionId}>
          {caption}
        </div>
      )}
      <div
        ref={scroll}
        className="vsl-table__scroll"
        style={{ maxHeight: toCss(maxHeight) }}
        // A place that scrolls has to be reachable by the keyboard, and named.
        {...(scrolls && { role: 'region', tabIndex: 0, ...named })}
      >
        <table className="vsl-table__table" {...named} aria-busy={loading || undefined}>
          <thead>
            <tr>
              {selectable && (
                <td className="vsl-table__head vsl-table__check">
                  <Check
                    on={state === 'all'}
                    mixed={state === 'some'}
                    disabled={!keys.length}
                    aria-label={labels.selectAll ?? 'Select all'}
                    onChange={() => setSelected(withKeys(selected, keys, state !== 'all'))}
                  />
                </td>
              )}
              {columns.map(head)}
            </tr>
          </thead>
          <tbody>
            {shown.map(body)}
            {!shown.length &&
              (loading ? (
                Array.from({ length: Math.min(pageSize ?? 3, 5) }, (_, i) => (
                  <tr key={i} className="vsl-table__row" aria-hidden>
                    <td className="vsl-table__cell" colSpan={cells}>
                      <Skeleton height={14} width={`${80 - ((i * 17) % 40)}%`} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="vsl-table__empty" colSpan={cells}>
                    {empty}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <span className="vsl-visually-hidden" role="status">
        {loading ? (labels.loading ?? 'Loading…') : ''}
      </span>
      {pageSize && all > 0 ? (
        <div className="vsl-table__footer">
          <span className="vsl-table__range">
            {(labels.range ?? ((a, b, n) => `${a}–${b} of ${n}`))(from + 1, Math.min(from + pageSize, all), all)}
          </span>
          {pages > 1 && (
            <Pagination compact={narrow} count={pages} page={page} onChange={setPage} labels={labels.pages} />
          )}
        </div>
      ) : null}
    </div>
  )
}

/** Whether the content of an element is larger than it, and whether it is too narrow for a row of page numbers. */
function usePlace(ref: React.RefObject<HTMLElement | null>) {
  const [scrolls, setScrolls] = useState(false)
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      setScrolls(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
      setNarrow(el.clientWidth > 0 && el.clientWidth < 380)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => ro.disconnect()
  }, [ref])
  return { scrolls, narrow }
}
