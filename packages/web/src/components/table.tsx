'use client'
// Table: rows of data under named columns. It can sort by a column, select rows, open a row on a press and split into
// pages. A table wider than its place scrolls sideways; with `maxHeight` it scrolls under its head.
// A long table with `maxHeight` draws only the rows in sight (../useRowWindow).
// A plain <table>, no grid of keys: Tab goes through its controls. The first column names the row (<th scope="row">).
// With `onRowClick` its content is a <button> stretched over the row, as in ListRow; controls in other cells stay above.
// Parts: .vsl-table[data-dense] · __scroll · __table · __caption · __head · __sort · __sort-icon[data-dir] ·
// __row[data-selected][data-action] · __cell[data-align] · __action · __check · __empty · __footer · __range.
// Tokens: --vsl-table-bg (--vsl-s1) · --vsl-table-radius 18 · --vsl-table-row-height 48 (dense 36) ·
// --vsl-table-cell-padding 14 · --vsl-table-font-size 14, and Pagination's.
import { useLabels, useLocale, useTable } from '@unspoken/vessel-ui-core/react'
import type { SortBy, SortValue, LabelsOf } from '@unspoken/vessel-ui-core'
import { type HTMLAttributes, type ReactNode, type Ref, useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { useRowWindow } from '../useRowWindow'
import { type NativeProps, rootProps, type Size, type StyleProps, toCss } from '../system'
import { Check } from './check'
import { Pagination } from './pagination'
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
  onSortChange?: (sort: SortBy | null) => void
  /** `rows` come sorted already (by a server): only show the order and report `onSortChange`. */
  manualSort?: boolean
  /** Adds a column of checkboxes. The one in the head takes the rows on the page. */
  selectable?: boolean
  /** Keys of the selected rows (controlled). */
  selected?: string[]
  defaultSelected?: string[]
  onSelectedChange?: (keys: string[]) => void
  /** Makes the rows pressable. */
  onRowClick?: (row: Row) => void
  /** Rows per page; leave out for all of them at once. */
  pageSize?: number
  /** The page, from 0 (controlled). */
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  /** Rows on all pages when `rows` hold one page only (from a server). */
  total?: number
  /** Rows are on their way: grey lines in place of none, or the old ones dimmed. */
  loading?: boolean
  /** Shown in place of rows when there are none. Default: `labels.empty`. */
  empty?: ReactNode
  /** Lower rows. */
  dense?: boolean
  /** The rows scroll under the head when they are higher than this. Of more than 100 only those in sight are drawn, so a
   * cell of a long table is not to keep in itself what the user types. */
  maxHeight?: Size
  /** Language of the text order and of dates. Default: that of the VesselProvider, else the browser's. */
  locale?: string
  /** Its texts. `range` stands by the pages: "1–10 of 57". */
  labels?: LabelsOf<'table'> & { pages?: LabelsOf<'pagination'> }
  ref?: Ref<HTMLDivElement>
}

export function Table<Row>({
  columns,
  rows,
  rowKey,
  caption,
  'aria-label': ariaLabel,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  manualSort,
  selectable,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  onRowClick,
  pageSize,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  total,
  loading,
  empty,
  dense,
  maxHeight,
  locale: ownLocale,
  labels: own,
  ...props
}: TableProps<Row>) {
  const labels = useLabels('table', own)
  const locale = useLocale(ownLocale)
  const table = useTable({
    ...{ columns, rows, rowKey, locale, manualSort, pageSize, total },
    ...{ sort: sortProp, defaultSort, onSortChange },
    ...{ selected: selectedProp, defaultSelected, onSelectedChange },
    ...{ page: pageProp, defaultPage, onPageChange },
  })
  const { sort, shown, keys, page, pages, all, state } = table

  const scroll = useRef<HTMLDivElement>(null)
  const view = useRowWindow({
    ...{ scroll, keys, limited: maxHeight !== undefined },
    order: `${page} ${sort?.key} ${sort?.dir}`,
    look: `${dense} ${selectable} ${columns.map((c) => [c.key, c.width, c.minWidth])}`,
  })
  const { scrolls, narrow } = usePlace(scroll)
  const captionId = useId()
  const cells = columns.length + (selectable ? 1 : 0)

  const head = (c: TableColumn<Row>, n: number) => {
    const own = sort?.key === c.key ? sort.dir : undefined
    return (
      <th
        key={c.key}
        scope="col"
        className="vsl-table__head"
        data-align={c.align}
        aria-sort={own && (own === 'asc' ? 'ascending' : 'descending')}
        style={{ width: toCss(c.width), minWidth: view.widths?.[n + (selectable ? 1 : 0)] ?? toCss(c.minWidth) }}
      >
        {c.sortable ? (
          <button type="button" className="vsl-table__sort" onClick={() => table.sortBy(c.key)}>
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
  const body = (i: number) => {
    const row = shown[i] as Row
    const key = keys[i] as string
    const on = table.isSelected(key)
    const name = table.nameOf(row, key)
    return (
      <tr
        key={key}
        className="vsl-table__row"
        aria-rowindex={view.on ? i + 2 : undefined}
        data-selected={on || undefined}
        data-action={onRowClick ? '' : undefined}
      >
        {selectable && (
          <td className="vsl-table__check">
            <Check on={on} aria-label={labels.selectRow(name)} onChange={(v) => table.select(key, v)} />
          </td>
        )}
        {columns.map((c, n) => {
          const content = c.render ? c.render(row) : table.textIn(c, row)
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
        style={{ maxHeight: toCss(maxHeight), overflowAnchor: view.on ? 'none' : undefined }}
        onScroll={view.onScroll}
        // A place that scrolls has to be reachable by the keyboard, and named.
        {...(scrolls && { role: 'region', tabIndex: 0, ...named })}
      >
        <table
          className="vsl-table__table"
          {...named}
          aria-busy={loading || undefined}
          aria-rowcount={view.on ? keys.length + 1 : undefined}
        >
          <thead>
            <tr aria-rowindex={view.on ? 1 : undefined}>
              {selectable && (
                <td className="vsl-table__head vsl-table__check">
                  <Check
                    on={state === 'all'}
                    mixed={state === 'some'}
                    disabled={!keys.length}
                    aria-label={labels.selectAll}
                    onChange={table.selectPage}
                  />
                </td>
              )}
              {columns.map(head)}
            </tr>
          </thead>
          <tbody onFocus={view.onFocus}>
            {view.parts.map((p) =>
              'row' in p ? (
                body(p.row)
              ) : (
                <tr key={`the rows from ${p.from}`} aria-hidden>
                  <td className="vsl-table__gap" colSpan={cells} style={{ height: p.height }} />
                </tr>
              ),
            )}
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
                    {empty ?? labels.empty}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <span className="vsl-visually-hidden" role="status">
        {loading ? labels.loading : ''}
      </span>
      {pageSize && all > 0 ? (
        <div className="vsl-table__footer">
          <span className="vsl-table__range">{labels.range(table.from + 1, table.to, all)}</span>
          {pages > 1 && (
            <Pagination compact={narrow} count={pages} page={page} onPageChange={table.setPage} labels={own?.pages} />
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
