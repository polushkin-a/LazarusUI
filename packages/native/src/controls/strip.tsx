// A row of options that scrolls sideways when it is longer than its place, with the chosen one kept in sight: the
// inside of Segmented, Tabs and ScrollableTabs.
import { type ReactNode, useEffect, useRef } from 'react'
import { type LayoutChangeEvent, ScrollView, type ScrollViewInstance, type ViewStyle } from 'react-native'

/** What part of the row shows, from its left edge in px. */
export interface StripView {
  x: number
  view: number
  content: number
}

/** `pad`: what lies over each end of the row (an arrow); the chosen option stands clear of it. */
export function useStrip(value: string, onView?: (v: StripView) => void, pad = 0) {
  const ref = useRef<ScrollViewInstance>(null)
  const at = useRef<StripView>({ x: 0, view: 0, content: 0 })
  const items = useRef<Record<string, { x: number; width: number }>>({})
  const show = () => {
    const item = items.current[value]
    const { x, view, content } = at.current
    if (!item || !view) return
    const near = item.x - pad < x ? item.x - pad : Math.max(x, item.x + item.width + pad - view)
    const to = Math.max(0, content ? Math.min(near, content - view) : near)
    if (to !== x) ref.current?.scrollTo({ x: to, animated: false })
  }
  useEffect(show, [value])
  const update = (part: Partial<StripView>) => {
    Object.assign(at.current, part)
    onView?.(at.current)
  }
  return {
    scrollBy: (d: number) => ref.current?.scrollTo({ x: Math.max(0, at.current.x + d), animated: true }),
    /** Goes on each option, so the chosen one can be found. */
    item: (v: string) => ({
      onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
        items.current[v] = { x: layout.x, width: layout.width }
        if (v === value) show()
      },
    }),
    scroll: {
      ref,
      onLayout: (e: LayoutChangeEvent) => {
        update({ view: e.nativeEvent.layout.width })
        show()
      },
      onContentSizeChange: (content: number) => update({ content }),
      onScroll: (e: { nativeEvent: { contentOffset: { x: number } } }) => update({ x: e.nativeEvent.contentOffset.x }),
    },
  }
}

export function Strip({
  strip,
  style,
  children,
}: {
  strip: ReturnType<typeof useStrip>
  /** Of the row the options stand in. */
  style: ViewStyle
  children: ReactNode
}) {
  return (
    <ScrollView
      {...strip.scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      contentContainerStyle={style}
    >
      {children}
    </ScrollView>
  )
}
