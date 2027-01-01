// RN twin of web/components/table — Table. A phone has no table layout: columns share the width evenly unless they have
// a `width`, and the table scrolls sideways once they don't fit.
import { useLabels, useLocale, useTable } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { type ReactNode, useState } from 'react'
import { Pressable, ScrollView, Text, View, type ViewProps } from 'react-native'
import type { SortBy, Theme } from '@unspoken/vessel-ui-core'
import { Icon } from '../icons/Icon'
import { a11yProps, isText, pstate, ui, useT, rad, px, sized } from './base'
import { Skeleton } from './feedback'
import { Check } from './check'
import { Pagination } from './pagination'
import { useTableRows } from './tableRows'
import type { TableColumn } from './tableColumn'
import { boxStyle, handleProps, type StyleProps } from '../system'

export type { TableColumn } from './tableColumn'

const CHECK = 44
const JUSTIFY = { start: 'flex-start', center: 'center', end: 'flex-end' } as const

/**
 * Table: rows of data under named columns. It can sort by a column, select rows, open a row on a press and split into
 * pages. Of a long table with `maxHeight` only the rows in sight are drawn; without it all are: give a long list one of
 * the two.
 */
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
  empty: emptyProp,
  dense,
  maxHeight,
  locale: ownLocale,
  labels: own,
  t: tp,
  ...box
}: {
  columns: TableColumn<Row>[]
  rows: readonly Row[]
  /** What tells a row from the others. Default: its `id`, or its place in the table (`#0`) if it has none. */
  rowKey?: (row: Row) => string
  /** A title above, which also names the table. */
  caption?: string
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
  maxHeight?: number
  /** Language of the text order and of dates. Default: the device's. */
  locale?: string
  /** Its texts. */
  labels?: LabelsOf<'table'> & { pages?: LabelsOf<'pagination'> }
  t?: Theme
} & Omit<StyleProps, 'height' | 'maxHeight'>) {
  const labels = useLabels('table', own)
  const locale = useLocale(ownLocale)
  const empty = emptyProp ?? labels.empty
  const t = useT(tp)
  const model = useTable({
    ...{ columns, rows, rowKey, locale, manualSort, pageSize, total },
    ...{ sort: sortProp, defaultSort, onSortChange },
    ...{ selected: selectedProp, defaultSelected, onSelectedChange },
    ...{ page: pageProp, defaultPage, onPageChange },
  })
  const { sort, shown, keys, page, pages, all, state } = model
  const [place, setPlace] = useState(0)

  const high = px(t, dense ? 36 : 48)
  const list = useTableRows({
    keys,
    row: high,
    height: maxHeight ? Math.max(0, maxHeight - high - 1) : undefined,
    order: `${page} ${sort?.key} ${sort?.dir}`,
  })

  const need = columns.reduce((sum, c) => sum + (c.width ?? c.minWidth ?? px(t, 96)), selectable ? px(t, CHECK) : 0)
  const wide = place > 0 && need > place
  const line = { flexDirection: 'row', alignItems: 'center', minHeight: dense ? 36 : 48 } as const
  const cellOf = (c: TableColumn<Row>) =>
    ({
      ...(c.width === undefined ? { flex: 1, minWidth: 0 } : { width: c.width }),
      paddingHorizontal: px(t, 14),
      paddingVertical: px(t, 6),
      alignItems: JUSTIFY[c.align ?? 'start'],
    }) as const
  const tick = (label: string, on: boolean, mixed: boolean, off: boolean, onPress: () => void, more?: ViewProps) => (
    <View role="cell" {...more} style={sized(t, { width: CHECK, alignItems: 'center' })}>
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
    const spoken = own === 'asc' ? labels.ascending : labels.descending
    const name = (
      <Text numberOfLines={1} style={sized(t, { ...ui(600), fontSize: 12.5, color: own ? t.on : t.onVar })}>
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
            onPress={() => model.sortBy(c.key)}
            style={sized(t, { flexDirection: c.align === 'end' ? 'row-reverse' : 'row', alignItems: 'center', gap: 4 })}
          >
            {(s) => (
              <>
                {name}
                <View style={{ opacity: own ? 1 : pstate(s).hovered ? 0.5 : 0 }}>
                  <Icon
                    name={own === 'desc' ? 'arrow_downward' : 'arrow_upward'}
                    size={px(t, 15)}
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
  const body = (i: number) => {
    const row = shown[i] as Row
    const key = keys[i] as string
    const on = model.isSelected(key)
    const name = model.nameOf(row, key)
    const cell = (c: TableColumn<Row>, n: number) => {
      const content = c.render ? c.render(row) : model.textIn(c, row)
      const drawn = isText(content) ? (
        <Text
          style={sized(t, {
            ...ui(n ? 400 : 600),
            fontSize: 14,
            lineHeight: 19,
            color: on ? t.onPc : t.on,
            textAlign: c.align === 'center' ? 'center' : undefined,
            fontVariant: c.align === 'end' ? ['tabular-nums' as const] : undefined,
          })}
        >
          {content}
        </Text>
      ) : (
        content
      )
      return (
        <View key={c.key} role={n ? 'cell' : 'rowheader'} {...list.cell(i)} style={cellOf(c)}>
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
        {selectable ? tick(labels.selectRow(name), on, false, false, () => model.select(key, !on), list.cell(i)) : null}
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
        {...list.row(i)}
        accessible={false}
        tabIndex={-1}
        role="row"
        onPress={() => onRowClick(row)}
        style={(s) =>
          sized(t, {
            ...look,
            backgroundColor: on ? t.pc : pstate(s).pressed || pstate(s).hovered ? t.s2 : 'transparent',
          })
        }
      >
        {cells}
      </Pressable>
    ) : (
      <View
        key={key}
        {...list.row(i)}
        role="row"
        style={sized(t, { ...look, backgroundColor: on ? t.pc : 'transparent' })}
      >
        {cells}
      </View>
    )
  }
  const none = loading ? (
    Array.from({ length: Math.min(pageSize ?? 3, 5) }, (_, i) => (
      <View
        key={i}
        style={sized(t, { ...line, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderColor: t.outline })}
      >
        <Skeleton height={px(t, 14)} width={`${80 - ((i * 17) % 40)}%`} t={t} />
      </View>
    ))
  ) : (
    <View style={sized(t, { paddingVertical: 32, paddingHorizontal: 14, alignItems: 'center' })}>
      {isText(empty) ? (
        <Text style={sized(t, { ...ui(400), fontSize: 14, textAlign: 'center', color: t.onVar })}>{empty}</Text>
      ) : (
        empty
      )}
    </View>
  )
  const table = (
    <View
      role="table"
      {...list.count}
      accessibilityLabel={ariaLabel ?? caption}
      aria-busy={!!loading}
      // Not left to the content: a long text would widen the table past its place in place of wrapping.
      style={place > 0 ? { width: Math.max(place, need) } : { flexGrow: 1 }}
    >
      <View role="row" {...list.head} style={sized(t, { ...line, borderBottomWidth: 1, borderColor: t.outline })}>
        {selectable ? tick(labels.selectAll, state === 'all', state === 'some', !keys.length, model.selectPage) : null}
        {columns.map(head)}
      </View>
      {list.draw(body, none)}
    </View>
  )
  return (
    <View
      {...handleProps(box)}
      style={[
        sized(t, {
          borderWidth: 1,
          borderColor: t.outline,
          borderRadius: rad(t, 18),
          backgroundColor: t.s1,
          overflow: 'hidden',
        }),
        boxStyle(box),
      ]}
    >
      {caption ? (
        <Text
          style={sized(t, {
            ...ui(700),
            fontSize: 15,
            color: t.on,
            paddingHorizontal: 14,
            paddingTop: 14,
            paddingBottom: 6,
          })}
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
          {labels.loading}
        </Text>
      ) : null}
      {pageSize && all > 0 ? (
        <View
          style={sized(t, {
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
          })}
        >
          <Text style={sized(t, { ...ui(400), fontSize: 12.5, fontVariant: ['tabular-nums'], color: t.onVar })}>
            {labels.range(model.from + 1, model.to, all)}
          </Text>
          {pages > 1 ? (
            <Pagination
              compact={place > 0 && place < px(t, 380)}
              count={pages}
              page={page}
              onPageChange={model.setPage}
              labels={own?.pages}
              t={t}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
