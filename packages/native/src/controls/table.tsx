// RN twin of web/components/table — Table. A phone has no table layout: columns share the width evenly unless they have
// a `width`, and the table scrolls sideways once they don't fit.
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, type ScrollViewInstance, Text, View, type ViewProps } from 'react-native'
import {
  clamp,
  nextSort,
  pageCount,
  type SortBy,
  type SortValue,
  selectionOf,
  sortRows,
  type Theme,
  withKeys,
} from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, isText, pstate, ui, useControlled, useT } from './base'
import { Skeleton } from './feedback'
import { Check } from './fields'
import { Pagination, type PaginationLabels } from './pagination'
import { boxStyle, type StyleProps } from '../system'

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
  /** Points. Columns without one share what is left. */
  width?: number
  /** Least width of a column without a `width`. Default 96. */
  minWidth?: number
  /** Its head sorts by it: up, down, and back to the order of `rows`. */
  sortable?: boolean
}

const CHECK = 44
const JUSTIFY = { start: 'flex-start', center: 'center', end: 'flex-end' } as const
const byId = (row: unknown) => String((row as { id?: unknown }).id)
function valueIn<Row>(c: TableColumn<Row>, row: Row): SortValue {
  return c.value ? c.value(row) : (row as Record<string, SortValue>)[c.key]
}
const textOf = (v: SortValue, locale?: string) =>
  v == null ? '' : v instanceof Date ? v.toLocaleDateString(locale) : String(v)

/**
 * Table: rows of data under named columns. It can sort by a column, select rows, open a row on a press and split into
 * pages. It draws every row it shows: give a long list a `pageSize`.
 */
export function Table<Row>({
  columns,
  rows,
  rowKey = byId,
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
  t: tp,
  ...box
}: {
  columns: TableColumn<Row>[]
  rows: readonly Row[]
  /** What tells a row from the others. Default: its `id`. */
  rowKey?: (row: Row) => string
  /** A title above, which also names the table. */
  caption?: string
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
  maxHeight?: number
  /** Language of the text order and of dates. Default: the device's. */
  locale?: string
  /** Texts (i18n). `range` stands by the pages: "1–10 of 57". `ascending` and `descending` are said of a column. */
  labels?: {
    selectAll?: string
    selectRow?: (name: string) => string
    ascending?: string
    descending?: string
    loading?: string
    range?: (from: number, to: number, total: number) => string
    pages?: PaginationLabels
  }
  t?: Theme
} & Omit<StyleProps, 'height' | 'maxHeight'>) {
  const t = useT(tp)
  const [sort, setSort] = useControlled<SortBy | null>(sortProp, defaultSort, onSort)
  const [selected, setSelected] = useControlled<string[]>(selectedProp, defaultSelected, onSelect)
  const [at, setPage] = useControlled(pageProp, defaultPage, onPage)
  const [place, setPlace] = useState(0)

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
  const keys = shown.map(rowKey)
  const chosen = new Set(selected)

  const scroll = useRef<ScrollViewInstance>(null)
  // Another page or order starts at its top.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false })
  }, [page, sort?.key, dir])

  const need = columns.reduce((sum, c) => sum + (c.width ?? c.minWidth ?? 96), selectable ? CHECK : 0)
  const wide = place > 0 && need > place
  const line = { flexDirection: 'row', alignItems: 'center', minHeight: dense ? 36 : 48 } as const
  const cellOf = (c: TableColumn<Row>) =>
    ({
      ...(c.width === undefined ? { flex: 1, minWidth: 0 } : { width: c.width }),
      paddingHorizontal: 14,
      paddingVertical: 6,
      alignItems: JUSTIFY[c.align ?? 'start'],
    }) as const
  const tick = (label: string, on: boolean, mixed: boolean, off: boolean, onPress: () => void) => (
    <View style={{ width: CHECK, alignItems: 'center' }}>
      <Pressable
        {...a11yProps({ role: 'checkbox', label, state: { checked: mixed ? 'mixed' : on } }, off)}
        disabled={off}
        hitSlop={10}
        onPress={onPress}
      >
        <Check on={on} mixed={mixed} t={t} />
      </Pressable>
    </View>
  )
  const head = (c: TableColumn<Row>) => {
    const own = sort?.key === c.key ? sort.dir : undefined
    const spoken = own === 'asc' ? (labels.ascending ?? 'ascending') : (labels.descending ?? 'descending')
    const name = (
      <Text numberOfLines={1} style={{ ...ui(600), fontSize: 12.5, color: own ? t.on : t.onVar }}>
        {c.title}
      </Text>
    )
    // `aria-sort` is read on the web only: on a phone the button says the order.
    const aria = { 'aria-sort': own && (own === 'asc' ? 'ascending' : 'descending') } as ViewProps
    return (
      <View key={c.key} role="columnheader" {...aria} style={cellOf(c)}>
        {c.sortable ? (
          <Pressable
            {...a11yProps({ label: own ? `${c.title}, ${spoken}` : c.title })}
            hitSlop={10}
            onPress={() => {
              setSort(nextSort(sort, c.key))
              if (page) setPage(0)
            }}
            style={{ flexDirection: c.align === 'end' ? 'row-reverse' : 'row', alignItems: 'center', gap: 4 }}
          >
            {(s) => (
              <>
                {name}
                <View style={{ opacity: own ? 1 : pstate(s).hovered ? 0.5 : 0 }}>
                  <Icon
                    name={own === 'desc' ? 'arrow_downward' : 'arrow_upward'}
                    size={15}
                    color={own ? t.primary : t.onVar}
                  />
                </View>
              </>
            )}
          </Pressable>
        ) : (
          name
        )}
      </View>
    )
  }
  const body = (row: Row, i: number) => {
    const key = keys[i] as string
    const on = chosen.has(key)
    const first = columns[0]
    const name = first ? textOf(valueIn(first, row), locale) || key : key
    const cell = (c: TableColumn<Row>, n: number) => {
      const content = c.render ? c.render(row) : textOf(valueIn(c, row), locale)
      const drawn = isText(content) ? (
        <Text
          style={{
            ...ui(n ? 400 : 600),
            fontSize: 14,
            lineHeight: 19,
            color: on ? t.onPc : t.on,
            textAlign: c.align === 'center' ? 'center' : undefined,
            fontVariant: c.align === 'end' ? ['tabular-nums'] : undefined,
          }}
        >
          {content}
        </Text>
      ) : (
        content
      )
      return (
        <View key={c.key} role={n ? 'cell' : 'rowheader'} style={cellOf(c)}>
          {!n && onRowClick ? (
            // What a screen reader and the keyboard press; a finger can press the row anywhere.
            <Pressable {...a11yProps({ label: name })} onPress={() => onRowClick(row)}>
              {drawn}
            </Pressable>
          ) : (
            drawn
          )}
        </View>
      )
    }
    const cells = (
      <>
        {selectable
          ? tick(labels.selectRow?.(name) ?? `Select ${name}`, on, false, false, () =>
              setSelected(withKeys(selected, [key], !on)),
            )
          : null}
        {columns.map(cell)}
      </>
    )
    const look = {
      ...line,
      borderTopWidth: i ? 1 : 0,
      borderColor: t.outline,
      opacity: loading ? 0.5 : 1,
    }
    return onRowClick ? (
      <Pressable
        key={key}
        accessible={false}
        tabIndex={-1}
        role="row"
        onPress={() => onRowClick(row)}
        style={(s) => ({
          ...look,
          backgroundColor: on ? t.pc : pstate(s).pressed || pstate(s).hovered ? t.s2 : 'transparent',
        })}
      >
        {cells}
      </Pressable>
    ) : (
      <View key={key} role="row" style={{ ...look, backgroundColor: on ? t.pc : 'transparent' }}>
        {cells}
      </View>
    )
  }
  const none = loading ? (
    Array.from({ length: Math.min(pageSize ?? 3, 5) }, (_, i) => (
      <View key={i} style={{ ...line, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderColor: t.outline }}>
        <Skeleton height={14} width={`${80 - ((i * 17) % 40)}%`} t={t} />
      </View>
    ))
  ) : (
    <View style={{ paddingVertical: 32, paddingHorizontal: 14, alignItems: 'center' }}>
      {isText(empty) ? (
        <Text style={{ ...ui(400), fontSize: 14, textAlign: 'center', color: t.onVar }}>{empty}</Text>
      ) : (
        empty
      )}
    </View>
  )
  const state = selectionOf(keys, selected)
  const list = shown.length ? shown.map(body) : none
  const table = (
    <View
      role="table"
      accessibilityLabel={ariaLabel ?? caption}
      aria-busy={!!loading}
      // Not left to the content: a long text would widen the table past its place in place of wrapping.
      style={place > 0 ? { width: Math.max(place, need) } : { flexGrow: 1 }}
    >
      <View role="row" style={{ ...line, borderBottomWidth: 1, borderColor: t.outline }}>
        {selectable
          ? tick(labels.selectAll ?? 'Select all', state === 'all', state === 'some', !keys.length, () =>
              setSelected(withKeys(selected, keys, state !== 'all')),
            )
          : null}
        {columns.map(head)}
      </View>
      {maxHeight ? (
        <ScrollView ref={scroll} nestedScrollEnabled style={{ maxHeight: Math.max(0, maxHeight - (dense ? 37 : 49)) }}>
          {list}
        </ScrollView>
      ) : (
        list
      )}
    </View>
  )
  return (
    <View
      style={[
        { borderWidth: 1, borderColor: t.outline, borderRadius: 18, backgroundColor: t.s1, overflow: 'hidden' },
        boxStyle(box),
      ]}
    >
      {caption ? (
        <Text
          style={{ ...ui(700), fontSize: 15, color: t.on, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 6 }}
        >
          {caption}
        </Text>
      ) : null}
      <View onLayout={(e) => setPlace(e.nativeEvent.layout.width)}>
        <ScrollView horizontal scrollEnabled={wide} contentContainerStyle={{ flexGrow: 1 }}>
          {table}
        </ScrollView>
      </View>
      {loading ? (
        <Text accessibilityLiveRegion="polite" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}>
          {labels.loading ?? 'Loading…'}
        </Text>
      ) : null}
      {pageSize && all > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            columnGap: 16,
            rowGap: 8,
            minHeight: 52,
            paddingVertical: 7,
            paddingStart: 14,
            paddingEnd: 8,
            borderTopWidth: 1,
            borderColor: t.outline,
          }}
        >
          <Text style={{ ...ui(400), fontSize: 12.5, fontVariant: ['tabular-nums'], color: t.onVar }}>
            {(labels.range ?? ((a, b, n) => `${a}–${b} of ${n}`))(from + 1, Math.min(from + pageSize, all), all)}
          </Text>
          {pages > 1 ? (
            <Pagination
              compact={place > 0 && place < 380}
              count={pages}
              page={page}
              onChange={setPage}
              labels={labels.pages}
              t={t}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
