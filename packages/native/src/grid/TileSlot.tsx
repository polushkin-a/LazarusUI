// One tile of a GridView, between the grid and its DraggableTile: it draws again only when something about this tile
// changed, not on every render of the grid (a screen of live data renders on each tick, and a tile is gestures,
// animated styles and accessibility actions as well as its content).
import { memo, type ReactNode, type RefObject, useRef } from 'react'
import { View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import {
  type Box,
  type CollisionRules,
  type Labels,
  previewMove,
  rotateStep,
  type Theme,
} from '@unspoken/vessel-ui-core'
import { sameFields } from '@unspoken/vessel-ui-core/internal'
import { isRtl } from '../controls/base'
import { DraggableTile } from './DraggableTile'
import { tileA11y } from './tileA11y'
import type { GridFeedback, GridItem } from './types'
import type { Bounds } from './useTileGestures'

/** What a tile calls, and reads when an action runs. */
export interface GridHandlers<T extends GridItem> {
  items: T[]
  rules?: CollisionRules<T>
  onSelect?: (key: string) => void
  onCommit: (key: string, box: Box) => unknown
  onRemove?: (key: string) => void
  onActivate?: (item: T, hold: boolean, double?: boolean) => void
  onPressHold?: (item: T, down: boolean) => void
  onFeedback?: (kind: GridFeedback, item?: T) => void
  /** The cell a dragged tile is over, null when it's where it was. */
  setHover: (hover: { key: string; to: Box } | null) => void
  onDrag: (key: string | null) => void
  onEdge: (dir: number) => void
  goToPage: (page: number) => void
}

// The board itself is always left to right (GridView); what the app draws on it reads the app's way.
const RTL = { flex: 1, direction: 'rtl' } as const
export const inAppDirection = (content: ReactNode) => (isRtl() ? <View style={RTL}>{content}</View> : content)

interface ContentProps<T extends GridItem> {
  item: T
  renderTile: (item: T, size: { width: number; height: number }) => ReactNode
  width: number
  height: number
}
/** What the app draws in the tile: the tile's own states (a drag, a resize, the selection) don't draw it again. */
const TileContent = memo(
  function TileContent<T extends GridItem>({ item, renderTile, width, height }: ContentProps<T>) {
    return inAppDirection(renderTile(item, { width, height }))
  },
  ({ item: a, ...prev }, { item: b, ...next }) => sameFields(a, b) && sameFields(prev, next),
) as <T extends GridItem>(props: ContentProps<T>) => ReactNode

interface TileSlotProps<T extends GridItem> {
  /** The grid's latest handlers: one object for its whole life. */
  grid: RefObject<GridHandlers<T>>
  t: Theme
  item: T
  index: number
  left: number
  top: number
  width: number
  height: number
  step: number
  cols: number
  rows: number
  pageBase: number
  screenW: number
  screenH: number
  /** Where the grid stands in the window. */
  bounds?: SharedValue<Bounds | null>
  landscape: boolean
  drift?: SharedValue<number>
  editing: boolean
  selected: boolean
  busy: boolean
  live: boolean
  /** View mode: it takes taps, a double tap, or reports touch down / up. */
  taps: boolean
  double: boolean
  pressHold: boolean
  removable: boolean
  canRotate: boolean
  allowed: [number, number][]
  /** The layout and the rules, for a selected tile only: its pads show where it can grow. */
  items?: T[]
  rules?: CollisionRules<T>
  dropOk: boolean
  renderTile: ContentProps<T>['renderTile']
  labels: Labels['grid']
}

function Slot<T extends GridItem>({
  grid,
  item: p,
  left,
  top,
  width,
  height,
  busy,
  taps,
  double,
  pressHold,
  removable,
  canRotate,
  allowed,
  items = [],
  rules,
  renderTile,
  labels,
  ...tile
}: TileSlotProps<T>) {
  const { cols, rows, editing, selected } = tile
  const committed = useRef(false)
  const others = items.filter((o) => o.key !== p.key)
  // Do the rules allow a resize or turn to `b`? Drawn with this render's layout; asked by an action, with the latest.
  const allow = (g: Pick<GridHandlers<T>, 'items' | 'rules'>, b: Box) =>
    !g.rules || previewMove(g.items, p.key, b, cols, rows, g.rules).valid
  const fits = (b: Box) => allow({ items, rules }, b)
  const turn = editing && selected && canRotate ? rotateStep(p, allowed, others, cols, rows) : undefined
  const select = () => grid.current.onSelect?.(p.key)
  const activate = (hold: boolean) => grid.current.onActivate?.(p, hold)
  const twice = double ? () => grid.current.onActivate?.(p, false, true) : undefined
  const press = (down: boolean) => grid.current.onPressHold?.(p, down)
  const remove = removable ? () => grid.current.onRemove?.(p.key) : undefined
  const commit = (b: Box) => {
    const ok = grid.current.onCommit(p.key, b)
    committed.current = ok !== false
    return ok
  }
  return (
    <DraggableTile
      {...tile}
      p={p}
      box={{ left, top, width, height }}
      allowed={allowed}
      others={others}
      onFeedback={(kind) => grid.current.onFeedback?.(kind, p)}
      onSelect={select}
      onActivate={taps ? activate : undefined}
      onDouble={twice}
      onPressHold={pressHold ? press : undefined}
      onRemove={remove}
      a11y={tileA11y({
        item: p,
        layout: () => grid.current,
        cols,
        rows,
        editing,
        busy,
        selected,
        allowed,
        canRotate,
        ruled: (b) => (b && allow(grid.current, b) ? b : null),
        onSelect: select,
        // a held key goes down and up again
        onTap: pressHold
          ? () => {
              press(true)
              press(false)
            }
          : taps
            ? () => activate(false)
            : undefined,
        onLongPress: taps && !pressHold ? () => activate(true) : undefined,
        onDoubleTap: pressHold ? undefined : twice,
        onCommit: commit,
        onRemove: remove,
        goToPage: (page) => grid.current.goToPage(page),
        labels,
      })}
      rotate={turn && (fits(turn) ? turn : null)}
      onCommit={commit}
      onHover={(to) => grid.current.setHover(to.x === p.x && to.y === p.y ? null : { key: p.key, to })}
      fits={rules ? fits : undefined}
      onDrag={(active) => {
        grid.current.onDrag(active ? p.key : null)
        if (active) committed.current = false
        // a cancelled drag or a drop back where it started commits nothing — drop the preview now, and show the page
        // the tile is on
        else if (!committed.current) {
          grid.current.setHover(null)
          if (grid.current.items.some((w) => w.key === p.key)) grid.current.goToPage(Math.floor(p.y / rows))
        }
      }}
      onEdge={(dir) => grid.current.onEdge(dir)}
      renderContent={() => <TileContent item={p} renderTile={renderTile} width={width} height={height} />}
      labels={labels}
    />
  )
}

export const TileSlot = memo(
  Slot,
  ({ item: a, allowed: wasAllowed, ...prev }, { item: b, allowed, ...next }) =>
    sameFields(a, b) && String(wasAllowed) === String(allowed) && sameFields(prev, next),
) as typeof Slot
