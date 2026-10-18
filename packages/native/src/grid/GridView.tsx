import type { ReactNode } from 'react'
import { ActivityIndicator, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { type Box, GRID, RADII, type Theme } from '@lazarus-ui/core'
import { DraggableTile } from './DraggableTile'
import { Guides } from './editMode'
import type { Pager } from './usePager'
import type { GridFeedback, GridItem } from './types'

export interface GridViewProps<T extends GridItem> {
  t: Theme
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
  /** The footprints a tile may take — resize arrows only offer these. */
  allowedSizes: (item: T) => [number, number][]
  /** A gesture landed: a move (same w/h) or a one-cell resize, in ABSOLUTE cells. Resolve it however your app
   * does — locally with core `resolveAndFit`, or by sending it to a server (show `busy` meanwhile). */
  onCommit: (key: string, box: Box) => void
  /** Omit to hide the ✕. */
  onRemove?: (key: string) => void
  /** View mode: the tile was tapped (`hold` false) or long-pressed (`hold` true). */
  onActivate?: (item: T, hold: boolean) => void
  /** Which tiles fire `onActivate` (and get the press feedback) in view mode — e.g. buttons but not read-outs.
   * Default: all. */
  canActivate?: (item: T) => boolean
  onFeedback?: (kind: GridFeedback) => void
  /** View mode: long-press on empty grid space — typically enters edit mode. */
  onLongPressEmpty?: () => void
  /** Draw a tile's content at `size` (the live footprint in px). */
  renderTile: (item: T, size: { width: number; height: number }) => ReactNode
  /** An edit in flight (e.g. waiting for a server): that tile parks dimmed at `box` with a spinner and the grid
   * swallows touches until you clear it. */
  busy?: { key: string; box: Box } | null
}

/**
 * The paged, drag-and-drop tile grid for React Native (gesture-handler + reanimated). Tiles are absolutely
 * placed by cell; edit mode adds the canon tile chrome; move/resize decisions come from @lazarus-ui/core so they
 * match the DOM `GridCanvas` exactly.
 */
export function GridView<T extends GridItem>({
  t,
  items,
  pager,
  cols,
  rows,
  cell,
  gap = GRID.gap,
  editing,
  selectedKey = null,
  onSelect,
  allowedSizes,
  onCommit,
  onRemove,
  onActivate,
  canActivate,
  onFeedback,
  onLongPressEmpty,
  renderTile,
  busy = null,
}: GridViewProps<T>) {
  const { width: screenW, height: screenH } = useWindowDimensions()
  const step = cell + gap
  const span = (n: number) => n * cell + (n - 1) * gap
  const at = (b: Box) => ({ left: b.x * step, top: (b.y - pager.pageBase) * step, width: span(b.w), height: span(b.h) })

  const emptyLongPress = Gesture.LongPress()
    .enabled(!editing && !!onLongPressEmpty)
    .minDuration(450)
    .runOnJS(true)
    .onStart(() => onLongPressEmpty?.())

  return (
    <GestureDetector gesture={pager.swipe}>
      <View style={{ width: span(cols), height: span(rows) }}>
        {/* Behind the tiles: box-none on the tile layer lets empty-area touches fall through to this. */}
        {!editing && onLongPressEmpty ? (
          <GestureDetector gesture={emptyLongPress}>
            <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          </GestureDetector>
        ) : null}
        {editing ? <Guides t={t} cell={cell} cols={cols} rows={rows} gap={gap} /> : null}

        <Animated.View
          pointerEvents="box-none"
          style={[{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }, pager.slideStyle]}
        >
          {pager.pageItems.map((p, i) => {
            if (busy && p.key === busy.key) return null
            return (
              <DraggableTile
                key={p.key}
                p={p}
                t={t}
                step={step}
                cols={cols}
                rows={rows}
                pageBase={pager.pageBase}
                box={at(p)}
                selected={selectedKey === p.key}
                allowed={allowedSizes(p)}
                others={items.filter((o) => o.key !== p.key)}
                screenW={screenW}
                screenH={screenH}
                landscape={pager.landscape}
                editing={editing}
                index={i}
                onFeedback={onFeedback}
                onSelect={() => onSelect?.(p.key)}
                onActivate={onActivate && (canActivate?.(p) ?? true) ? (hold) => onActivate(p, hold) : undefined}
                onRemove={onRemove ? () => onRemove(p.key) : undefined}
                onCommit={(b) => onCommit(p.key, b)}
                onDrag={(active) => pager.setDraggingKey(active ? p.key : null)}
                onEdge={pager.onEdge}
                renderContent={(w, h) => renderTile(p, { width: span(w), height: span(h) })}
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
                  borderRadius: RADII.widget,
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
        </Animated.View>
      </View>
    </GestureDetector>
  )
}
