import { useEffect, useRef } from 'react'
import { useSharedValue, withSpring, withTiming, runOnJS } from 'react-native-reanimated'
import { Gesture } from 'react-native-gesture-handler'
import type { GridFeedback } from './types'

// ≈ canon --sp-fast (360ms, a light overshoot) for tiles settling into new cells
const SPRING = { damping: 18, stiffness: 260, mass: 1 }

export interface TileGesturesConfig {
  box: { left: number; top: number; width: number; height: number }
  landscape: boolean
  screenW: number
  screenH: number
  editing: boolean
  onSelect: () => void
  /** Fire the tile (view mode): `hold` is true for a long-press. */
  onActivate?: (hold: boolean) => void
  /** Haptics / sound for a view-mode tap or hold — the app decides how it feels. */
  onFeedback?: (kind: GridFeedback) => void
  setDragging: (d: boolean) => void
  onEdge: (dir: -1 | 0 | 1) => void
  /** Commit a move from the tile's live on-screen position (grid-origin px), not a finger delta — so a
   * page flip mid-drag doesn't desync the drop from the ghost. */
  commitMove: (liveX: number, liveY: number) => void
  /** Cell pitch (cell + gap) — the drag reports `onHoverCell` only when the snapped cell changes. */
  step: number
  /** The dragged tile crossed into another cell (live grid-origin px) — drives the live reflow. */
  onHoverCell?: (liveX: number, liveY: number) => void
  /** The grid's shape (e.g. "4x8@93"). When it changes (a rotation, a new cell size) the tile jumps to its new
   * place instead of springing there — the whole deck re-lays at once, not tile by tile. */
  geometry?: string
}

const EDGE_ZONE = 36

// A tile's gestures: tap (select in edit mode / fire in view mode), long-press hold, and the edit-mode
// long-press drag. Resize lives on the edge pads (DraggableTile). `settle` glides the tile back into its
// cell — for a drop that committed nothing.
export function useTileGestures({
  box,
  landscape,
  screenW,
  screenH,
  editing,
  onSelect,
  onActivate,
  onFeedback,
  setDragging,
  onEdge,
  commitMove,
  step,
  onHoverCell,
  geometry,
}: TileGesturesConfig) {
  const px = useSharedValue(box.left)
  const py = useSharedValue(box.top)
  const sx = useSharedValue(0)
  const sy = useSharedValue(0)
  const edgeDir = useSharedValue(0)
  const dragSV = useSharedValue(0)
  const cell = useSharedValue('')

  // Glide to the model's cell on the canon spring — whenever the model (or the live-reflow preview) moves
  // the tile, and on demand (`settle`) after a drop that didn't commit.
  const settle = () => {
    px.value = withSpring(box.left, SPRING)
    py.value = withSpring(box.top, SPRING)
  }
  const lastGeometry = useRef(geometry)
  useEffect(() => {
    if (lastGeometry.current === geometry) return settle()
    lastGeometry.current = geometry
    px.value = box.left
    py.value = box.top
  }, [box.left, box.top, geometry])

  const beginDrag = () => setDragging(true)

  const onTap = () => {
    if (editing) {
      onSelect()
    } else if (onActivate) {
      onFeedback?.('tap')
      onActivate(false)
    }
  }

  // View mode: a long-press fires the tile's hold behaviour (it does NOT enter edit mode — that's a
  // long-press on empty grid space, or the app's own edit button).
  const onHold = () => {
    if (!onActivate) return
    onFeedback?.('hold')
    onActivate(true)
  }

  // Drag only happens in edit mode now; in view mode the tile never moves.
  const move = Gesture.Pan()
    .enabled(editing)
    .activateAfterLongPress(500)
    .onBegin(() => {
      sx.value = px.value
      sy.value = py.value
    })
    .onStart(() => {
      edgeDir.value = 0
      cell.value = ''
      dragSV.value = withTiming(1, { duration: 150 })
      runOnJS(beginDrag)()
    })
    .onUpdate((e) => {
      px.value = sx.value + e.translationX
      py.value = sy.value + e.translationY
      const c = `${Math.round(px.value / step)}:${Math.round(py.value / step)}`
      if (onHoverCell && c !== cell.value) {
        cell.value = c
        runOnJS(onHoverCell)(px.value, py.value)
      }
      const dir = landscape
        ? e.absoluteY < EDGE_ZONE
          ? -1
          : e.absoluteY > screenH - EDGE_ZONE
            ? 1
            : 0
        : e.absoluteX < EDGE_ZONE
          ? -1
          : e.absoluteX > screenW - EDGE_ZONE
            ? 1
            : 0
      if (dir !== edgeDir.value) {
        edgeDir.value = dir
        runOnJS(onEdge)(dir as -1 | 0 | 1)
      }
    })
    .onEnd(() => {
      // px/py are the tile's live grid-origin position (survives a page flip); the ghost reads the same
      // values, so the drop lands exactly where it previewed.
      runOnJS(commitMove)(px.value, py.value)
    })
    .onFinalize(() => {
      dragSV.value = withTiming(0, { duration: 150 })
      runOnJS(setDragging)(false)
      runOnJS(onEdge)(0)
    })

  // Canon "Pressed": scale .95 under a 6% --on veil, springing back on release.
  const tapScale = useSharedValue(1)
  const tapOpacity = useSharedValue(0)
  const isClickable = editing || !!onActivate

  const tap = Gesture.Tap()
    .enabled(isClickable)
    .onBegin(() => {
      tapScale.value = withTiming(0.95, { duration: 100 })
      tapOpacity.value = withTiming(0.06, { duration: 100 })
    })
    .onFinalize(() => {
      tapScale.value = withTiming(1, { duration: 150 })
      tapOpacity.value = withTiming(0, { duration: 150 })
    })
    .onEnd(() => {
      runOnJS(onTap)()
    })

  // View-mode long-press on an action tile → run its hold behaviour (close/force-close).
  const hold = Gesture.LongPress()
    .enabled(!editing && !!onActivate)
    .minDuration(450)
    .runOnJS(true) // pure-JS callback (fires the tile's hold action) — no worklet needed
    .onStart(() => {
      onHold()
    })

  const tileGesture = Gesture.Exclusive(move, hold, tap)

  return { px, py, dragSV, tapScale, tapOpacity, tileGesture, settle }
}
