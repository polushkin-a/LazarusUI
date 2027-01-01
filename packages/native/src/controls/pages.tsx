// RN twin of web/components/pages — PageStrip: a 64 --vsl-s1 pill of 34×52 page cards (current = --vsl-pc + 2px
// --vsl-primary ring, drop target = --vsl-primary), more rows of them where they don't fit one, and an "add page" card.
// With `onMove` a card drags to another place; a screen reader has actions for it.
import { useControlled, useLabels, useLatest } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf, Theme } from '@unspoken/vessel-ui-core'
import { moveItem } from '@unspoken/vessel-ui-core/internal'
import { useRef, useState } from 'react'
import { type LayoutRectangle, PanResponder, Text, View } from 'react-native'
import { Icon } from '../icons/Icon'
import { mono, NO_SELECT, Squish, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** How far a finger goes with a card before it is a drag. */
const SLOP = 6

export function PageStrip({
  count,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  onAdd,
  hot,
  onMove,
  movable = count,
  labels: own,
  t: tp,
  ...box
}: {
  /** How many pages there are. */
  count: number
  /** The current page, from 0 (controlled). Leave out for a strip that keeps it itself. */
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  onAdd?: () => void
  /** The page a dragged tile would land on (lights --vsl-primary). */
  hot?: number | null
  /** Drag a card to reorder pages: page `from` takes `to`'s place. Absent = no dragging. */
  onMove?: (from: number, to: number) => void
  /** Only the first `movable` pages drag and take a dragged one (the rest — an empty page — stay put). */
  movable?: number
  /** `page` names a card, `number` stands on it; both get the page's number, from 1. `add` names the add card;
   * `moveBack` and `moveForward` are the screen-reader actions of a card that moves. */
  labels?: LabelsOf<'pageStrip'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('pageStrip', own)
  const t = useT(tp)
  const [at, setPage] = useControlled(pageProp, defaultPage, onPageChange)
  const page = Math.min(at, count - 1) // the last pages may be taken away
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const canMove = !!onMove && movable > 1
  // Where the cards stand, by their number; as they stood when the drag began, while one is on.
  const places = useRef<(LayoutRectangle | undefined)[]>([])
  const now = useLatest({ movable, canMove, onMove })
  // One pan per card, kept from render to render: a drag redraws the strip under itself.
  const pans = useRef<Record<number, ReturnType<typeof PanResponder.create>>>({}).current
  const panOf = (from: number) => {
    const held = pans[from]
    if (held) return held
    let slots: (readonly [number, number])[] = []
    let to = from
    const end = (commit: boolean) => () => {
      setDrag(null)
      if (commit && to !== from && Math.max(from, to) < now.current.movable) now.current.onMove?.(from, to)
    }
    const pan = PanResponder.create({
      // The press on the card is taken over once the finger moves: a drag turns no page.
      onMoveShouldSetPanResponderCapture: (_, g) =>
        now.current.canMove && from < now.current.movable && Math.hypot(g.dx, g.dy) > SLOP,
      onPanResponderGrant: () => {
        const middle = (r: LayoutRectangle | undefined) =>
          r ? ([r.x + r.width / 2, r.y + r.height / 2] as const) : ([Number.NaN, 0] as const)
        slots = Array.from({ length: now.current.movable }, (_, i) => middle(places.current[i]))
        to = from
        setDrag({ from, to })
      },
      onPanResponderMove: (_, g) => {
        const [x, y] = slots[from] ?? [0, 0]
        const far = slots.map(([sx, sy]) => Math.hypot(x + g.dx - sx, y + g.dy - sy))
        const near = far.indexOf(Math.min(...far))
        if (near < 0 || near === to) return
        to = near
        setDrag({ from, to })
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: end(true),
      onPanResponderTerminate: end(false),
    })
    pans[from] = pan
    return pan
  }
  // While dragging, the cards already stand in the new order (each keeps its own number and key).
  const cards = Array.from({ length: count }, (_, i) => i)
  const order = drag ? moveItem(cards, drag.from, drag.to) : cards
  const card = (i: number) => {
    const on = i === page
    const isHot = i === hot || i === drag?.from
    return (
      <Squish
        scale={0.92}
        a11y={{ label: labels.page(i + 1), current: on, ...(canMove && i < movable ? actions(i) : {}) }}
        onPress={() => !on && setPage(i)}
        style={() =>
          sized(t, {
            width: 34,
            minHeight: 52,
            padding: 5,
            borderRadius: rad(t, 12),
            backgroundColor: isHot ? t.primary : on ? t.pc : t.s2,
            // outside the card; not an outline, which is the browser's focus ring
            boxShadow: on ? `0 0 0 2px ${t.primary}` : 'none',
            justifyContent: 'flex-end',
            alignItems: 'center',
          })
        }
      >
        <Text style={sized(t, { ...mono(700), fontSize: 11, color: isHot ? t.onPrimary : on ? t.onPc : t.onVar })}>
          {labels.number(i + 1)}
        </Text>
      </Squish>
    )
  }
  /** Moving a card without a gesture. */
  const actions = (i: number) => {
    const list = [
      ...(i > 0 ? [{ name: 'moveBack', label: labels.moveBack }] : []),
      ...(i < movable - 1 ? [{ name: 'moveForward', label: labels.moveForward }] : []),
    ]
    return {
      actions: list,
      onAction: (name: string) => {
        if (list.some((a) => a.name === name)) onMove?.(i, name === 'moveBack' ? i - 1 : i + 1)
      },
    }
  }
  return (
    <View
      {...handleProps(box)}
      style={[
        sized(t, {
          minHeight: 64,
          maxWidth: '100%',
          padding: 6,
          borderRadius: rad(t, 24),
          backgroundColor: t.s1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
        }),
        boxStyle(box),
      ]}
    >
      {order.map((i) => (
        <View
          key={i}
          onLayout={(e) => {
            if (!drag) places.current[i] = e.nativeEvent.layout
          }}
          style={canMove ? NO_SELECT : undefined}
          {...(canMove && i < movable ? { ...panOf(i).panHandlers } : {})}
        >
          {card(i)}
        </View>
      ))}
      {onAdd ? (
        <Squish
          scale={0.92}
          a11y={{ label: labels.add }}
          onPress={onAdd}
          style={({ hovered }) =>
            sized(t, {
              width: 34,
              minHeight: 52,
              borderRadius: rad(t, 12),
              borderWidth: 1.5,
              borderColor: t.outline,
              backgroundColor: hovered ? t.s2 : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            })
          }
        >
          {({ hovered }) => <Icon name="add" size={px(t, 20)} color={hovered ? t.on : t.onVar} />}
        </Squish>
      ) : null}
    </View>
  )
}
