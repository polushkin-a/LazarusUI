import { useLabels, useLatest } from '@unspoken/vessel-ui-core/react'
import { memo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  type StyleProp,
  useWindowDimensions,
  View,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import {
  type Box,
  type CollisionRules,
  gapFor,
  type LabelsOf,
  previewMove,
  RADII,
  type Theme,
} from '@unspoken/vessel-ui-core'
import { isRtl, rad } from '../controls/base'
import { Guides } from './editMode'
import { type GridHandlers, inAppDirection, TileSlot } from './TileSlot'
import type { Pager } from './usePager'
import type { GridFeedback, GridItem } from './types'
import type { Bounds } from './useTileGestures'

const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const
// The board is laid out in px from its left edge, as on the web, and a finger moves in px too; in a right-to-left app
// React Native would swap `left` and `right`. What the app draws in a tile reads its own way again (TileSlot).
const board = () => (isRtl() ? { direction: 'ltr' as const } : null)

/**
 * A neighbour page on the swipe strip — off screen until a swipe reveals it. It re-renders only when its layout
 * (`shape`) changes or a swipe starts (`version`), not on every parent render: a screen of live data re-renders on each
 * tick, and redrawing two hidden pages with it tripled the JS work (and starved gestures like a
 * slider's drag). Values are refreshed as the finger starts the swipe, so what slides in is current.
 */
const SidePage = memo(
  function SidePage({
    style,
    render,
  }: {
    style: StyleProp<ViewStyle>
    shape: string
    version: number
    render: () => ReactNode
  }) {
    return (
      <View pointerEvents="none" style={style}>
        {render()}
      </View>
    )
  },
  (a, b) => a.shape === b.shape && a.version === b.version,
)

export interface GridViewProps<T extends GridItem> {
  t: Theme
  /** The layout. Keep the array identity stable until the layout really changes (state, not a per-render
   * `.map`) — a new array ends the preview a drop leaves until its layout comes. */
  items: T[]
  /** From `usePager` — the same object drives `EdgeCue` and `PageDots`. */
  pager: Pager<T>
  cols: number
  rows: number
  /** Cell size in px (see `cellSize` / `maxCellFor` in core). */
  cell: number
  gap?: number
  /** Edit mode: tiles wiggle, get a ✕, drag on long-press, resize from their pads. */
  editing: boolean
  selectedKey?: string | null
  onSelect?: (key: string | null) => void
  /** The footprints a tile may take — a drag-resize only commits these. */
  allowedSizes: (item: T) => [number, number][]
  /** A gesture landed: a move (same w/h) or a resize, in ABSOLUTE cells. Resolve it however your app does —
   * locally with core `previewMove(items, key, box, cols, rows, rules).layout`, or by asking a backend (show `busy`
   * meanwhile). Return false to refuse it (e.g. still busy): the tile then glides back into its cell. */
  onCommit: (key: string, box: Box) => unknown
  /** What a drop does to the tiles in its way — swap, push, compact, locked tiles, rules of your own (core
   * `CollisionRules`). Drives the live reflow and the red ghost of a refused move or resize; commit with the same
   * rules. Default: every built-in rule on. */
  rules?: CollisionRules<T>
  /** Omit to hide the ✕. */
  onRemove?: (key: string) => void
  /** Tiles that may turn a quarter (w ↔ h) from a ↻ badge while selected in edit mode (core `rotateStep`; the
   * turn commits through `onCommit`). Omit = none rotate. */
  canRotate?: (item: T) => boolean
  /** Tiles whose content keeps its touches in edit mode (a blocked tile's fixes). Default: none. */
  liveTile?: (item: T) => boolean
  /** View mode: the tile was tapped (`hold` false), long-pressed (`hold` true) or double-tapped (`double` true). */
  onActivate?: (item: T, hold: boolean, double?: boolean) => void
  /** Which tiles fire `onActivate` (and get the press feedback) in view mode — e.g. buttons but not read-outs.
   * Such a tile is one button to a screen reader, so return false for one with controls of its own. Default: all. */
  canActivate?: (item: T) => boolean
  /** Which of those also take a double tap (their single tap then waits a beat for a second one). Default: none. */
  canDouble?: (item: T) => boolean
  /** Tiles that report touch down / up through `onPressHold` instead of tap / hold / double (a key held while the
   * finger stays). Default: none. */
  canPressHold?: (item: T) => boolean
  onPressHold?: (item: T, down: boolean) => void
  /** A tactile moment on a tile — `item` lets the app feel it the tile's own way. */
  onFeedback?: (kind: GridFeedback, item?: T) => void
  /** View mode: long-press on empty grid space — typically enters edit mode. */
  onLongPressEmpty?: () => void
  /** Draw a tile's content at `size` (the live footprint in px). A tile is drawn again when its item or its size
   * changes, and all of them when this function does: keep it stable (`useCallback`) if the grid's parent renders
   * often. */
  renderTile: (item: T, size: { width: number; height: number }) => ReactNode
  /** An edit in flight (e.g. waiting for a server): that tile parks dimmed at `box` with a spinner and the grid
   * swallows touches until you clear it. */
  busy?: { key: string; box: Box } | null
  /** Where the page swipe works, laid out around the grid — e.g. `{ flex: 1, alignSelf: 'stretch', … }` with
   * your own alignment, so a swipe on the spare space beside the grid flips pages too. Default: only over the
   * grid itself. */
  area?: StyleProp<ViewStyle>
  /** Its texts: of the tile chrome and the ghosts, and what a screen reader hears and offers on a tile. */
  labels?: LabelsOf<'grid'>
}

/**
 * The paged, drag-and-drop tile grid for React Native (gesture-handler + reanimated). Tiles are absolutely
 * placed by cell; edit mode adds the tile chrome; move/resize decisions come from @unspoken/vessel-ui-core so they
 * match the DOM `GridCanvas` exactly.
 */
export function GridView<T extends GridItem>({
  t,
  items,
  pager,
  cols,
  rows,
  cell,
  gap = gapFor(cell),
  editing,
  selectedKey = null,
  onSelect,
  allowedSizes,
  onCommit,
  onRemove,
  canRotate,
  liveTile,
  onActivate,
  canActivate,
  canDouble,
  canPressHold,
  onPressHold,
  onFeedback,
  onLongPressEmpty,
  renderTile,
  busy = null,
  area,
  labels: own,
  rules,
}: GridViewProps<T>) {
  const labels = useLabels('grid', own)
  // Where the grid stands in the window, measured as it is laid out and again as a tile is lifted (it may have scrolled).
  const root = useRef<ViewInstance>(null)
  const bounds = useSharedValue<Bounds | null>(null)
  const measure = () =>
    root.current?.measureInWindow((left, top, w, h) => {
      bounds.value = w && h ? { left, top, right: left + w, bottom: top + h } : null
    })
  const { width: screenW, height: screenH } = useWindowDimensions()
  const step = cell + gap
  const span = (n: number) => n * cell + (n - 1) * gap
  const at = (b: Box, base = pager.pageBase) => ({
    left: b.x * step,
    top: (b.y - base) * step,
    width: span(b.w),
    height: span(b.h),
  })
  // A page's slot on the strip (grid-sized, shifted n strides).
  const slot = (n: number) =>
    pager.landscape
      ? { top: n * pager.stride, bottom: -n * pager.stride }
      : { left: n * pager.stride, right: -n * pager.stride }

  // Live reflow: while a tile hovers a cell, the others are placed where the drop would leave them (core
  // `previewMove` — the same resolveAndFit the owner commits), and glide there. The preview outlives the drop
  // until the layout actually changes (a server round-trip under `busy`), so nothing snaps back in between. Live data
  // that changes it under a tile still in hand only works the preview out anew.
  const [hover, setHover] = useState<{ key: string; to: Box } | null>(null)
  const preview = useMemo(
    () => (hover ? previewMove(items, hover.key, hover.to, cols, rows, rules) : null),
    [hover, items, cols, rows, rules],
  )
  const shown = new Map((preview?.layout ?? items).map((w) => [w.key, w]))
  const inHand = useRef(false)
  useEffect(() => {
    if (!inHand.current) setHover(null)
  }, [items])
  const wasBusy = useRef(false)
  useEffect(() => {
    if (wasBusy.current && !busy) setHover(null)
    wasBusy.current = !!busy
  }, [busy])

  // What a tile calls and reads when something happens to it: always this render's, through one object that never
  // changes, so a new callback is no reason to draw the tile again.
  const latest = useLatest<GridHandlers<T>>({
    items,
    rules,
    onSelect,
    onCommit: (key, box) => {
      inHand.current = false
      return onCommit(key, box)
    },
    onRemove,
    onActivate,
    onPressHold,
    onFeedback,
    setHover,
    onDrag: (key) => {
      inHand.current = !!key
      if (key) measure()
      pager.setDraggingKey(key)
    },
    onEdge: pager.onEdge,
    goToPage: pager.goToPage,
  })

  const emptyLongPress = Gesture.LongPress()
    .enabled(!editing && !!onLongPressEmpty)
    .minDuration(450)
    .runOnJS(true)
    .onStart(() => onLongPressEmpty?.())

  const grid = (
    <View ref={root} onLayout={measure} style={[{ width: span(cols), height: span(rows) }, board()]}>
      {/* Behind the tiles: box-none on the tile layer lets empty-area touches fall through to this. */}
      {!editing && onLongPressEmpty ? (
        <GestureDetector gesture={emptyLongPress}>
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        </GestureDetector>
      ) : null}
      {editing ? <Guides t={t} cell={cell} cols={cols} rows={rows} gap={gap} /> : null}

      {/* The page strip: neighbours sit one stride away (static — a swipe only reveals them), the live page at
            its own slot; the strip's transform scrolls between them. The container must clip (the app's). */}
      <Animated.View pointerEvents="box-none" style={[FILL, pager.stripStyle]}>
        {pager.sidePages.map((side) => (
          <SidePage
            key={side.page}
            style={[FILL, slot(side.page)]}
            shape={JSON.stringify([
              [side.page, rows, cell, gap, pager.stride, pager.landscape],
              side.items.map((p) => [p.key, p.x, p.y, p.w, p.h]),
            ])}
            version={pager.peek}
            render={() =>
              side.items.map((p) => (
                <View key={p.key} style={{ position: 'absolute', ...at(p, side.page * rows) }}>
                  {inAppDirection(renderTile(p, { width: span(p.w), height: span(p.h) }))}
                </View>
              ))
            }
          />
        ))}
        <View pointerEvents="box-none" style={[FILL, slot(pager.page)]}>
          {pager.pageItems.map((p, i) => {
            if (busy && p.key === busy.key) return null
            const dragging = hover?.key === p.key
            const selected = selectedKey === p.key
            const taps = !!onActivate && (canActivate?.(p) ?? true)
            return (
              <TileSlot
                key={p.key}
                grid={latest}
                t={t}
                item={p}
                index={i}
                {...at(dragging ? p : (shown.get(p.key) ?? p))}
                step={step}
                cols={cols}
                rows={rows}
                pageBase={pager.pageBase}
                screenW={screenW}
                screenH={screenH}
                bounds={bounds}
                landscape={pager.landscape}
                drift={pager.drift}
                editing={editing}
                selected={selected}
                busy={!!busy}
                live={!!liveTile?.(p)}
                taps={taps}
                double={taps && !!canDouble?.(p)}
                pressHold={!!onPressHold && !!canPressHold?.(p)}
                removable={!!onRemove}
                canRotate={!!canRotate?.(p)}
                allowed={allowedSizes(p)}
                items={selected ? items : undefined}
                rules={selected ? rules : undefined}
                dropOk={dragging ? (preview?.valid ?? true) : true}
                renderTile={renderTile}
                labels={labels}
              />
            )
          })}

          {busy ? (
            <>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  ...at(busy.box),
                  borderRadius: rad(t, RADII.widget),
                  backgroundColor: t.s1,
                  opacity: 0.55,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ActivityIndicator color={t.primary} />
              </View>
              <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 100 }} />
            </>
          ) : null}
        </View>
      </Animated.View>
    </View>
  )
  return <GestureDetector gesture={pager.swipe}>{area ? <View style={area}>{grid}</View> : grid}</GestureDetector>
}
