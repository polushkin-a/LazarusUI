// The rows of a Table that scroll under its head: those in sight are drawn, empty Views keep the height of the rest
// (useRows in core). Not a FlatList: inside another list of the app one stops scrolling on its own.
import { useIsoLayoutEffect, useRows } from '@unspoken/vessel-ui-core/react'
import { type ReactNode, useEffect, useRef } from 'react'
import { type LayoutChangeEvent, ScrollView, type ScrollViewInstance, View } from 'react-native'

interface Options {
  keys: string[]
  /** The least height of a row. */
  row: number
  /** How high the rows may be together before they scroll; without it they all stand. */
  height: number | undefined
  /** What names the order and the page: a new one starts at its top. */
  order: string
}

export function useTableRows({ keys, row, height, order }: Options) {
  const list = useRows({ limited: height !== undefined, keys, guess: row })
  const scroll = useRef<ScrollViewInstance>(null)
  const top = useRef(0)
  useEffect(() => {
    top.current = 0
    scroll.current?.scrollTo({ y: 0, animated: false })
  }, [order])
  // Rows of another least height: what is known of those out of sight is no longer so.
  const was = useRef(row)
  useIsoLayoutEffect(() => {
    if (was.current !== row) {
      was.current = row
      const drawn = new Set(list.parts.map((p) => 'row' in p && keys[p.row]))
      for (const k of list.heights.keys()) if (!drawn.has(k)) list.heights.delete(k)
      list.redraw()
    }
    list.place(top.current, height ?? 0)
  })

  // `aria-rowcount` and `aria-rowindex` are read on the web only, like `aria-sort`.
  const nth = (i: number) => ({ 'aria-rowindex': i }) as object
  return {
    /** For the table and for the row of its heads: how many rows there are when not all are drawn. */
    count: list.on ? ({ 'aria-rowcount': keys.length + 1 } as object) : undefined,
    head: list.on ? nth(1) : undefined,
    /** For the cells of the row `i`: they tell that the keyboard is in it. (A Pressable row hears of itself alone.) */
    cell: (i: number) => (list.on ? { onFocus: () => list.setFocus(keys[i] as string) } : undefined),
    /** For the row `i`: which one it is; and it tells its height, while there are few too: more may come. */
    row: (i: number) => {
      const key = keys[i] as string
      return height !== undefined
        ? {
            ...(list.on && nth(i + 2)),
            onLayout: (e: LayoutChangeEvent) => {
              const now = e.nativeEvent.layout.height
              const known = list.heights.get(key) ?? row
              list.heights.set(key, now)
              if (list.on && Math.abs(known - now) > 0.5) list.redraw()
            },
          }
        : undefined
    },
    /** The rows, or `none` when there are none. */
    draw: (body: (i: number) => ReactNode, none: ReactNode) => {
      const inside = keys.length
        ? list.parts.map((p) =>
            'row' in p ? (
              body(p.row)
            ) : (
              <View key={`the rows from ${p.from}`} aria-hidden style={{ height: p.height }} />
            ),
          )
        : none
      return height === undefined ? (
        inside
      ) : (
        <ScrollView
          ref={scroll}
          nestedScrollEnabled
          tabIndex={0}
          role="rowgroup"
          style={{ maxHeight: height }}
          scrollEventThrottle={16}
          onScroll={(e) => {
            top.current = e.nativeEvent.contentOffset.y
            list.place(top.current, height)
          }}
        >
          {inside}
        </ScrollView>
      )
    },
  }
}
