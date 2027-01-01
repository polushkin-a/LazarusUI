import { useEffect, useMemo, useRef } from 'react'
import { type SharedValue, useSharedValue, withSpring, withTiming, runOnJS } from 'react-native-reanimated'
import { Gesture } from 'react-native-gesture-handler'
import { useLatest } from '@unspoken/vessel-ui-core/react'
import type { GridFeedback } from './types'

// As --vsl-sp-fast on the web (360ms, a light overshoot), for tiles settling into new cells
const SPRING = { damping: 18, stiffness: 260, mass: 1 }

/** A box in window px. */
export interface Bounds {
  left: number
  top: number
  right: number
  bottom: number
}

export interface TileGesturesConfig {
  box: { left: number; top: number; width: number; height: number }
  landscape: boolean
  screenW: number
  screenH: number
  /** Where the grid stands in the window: one that doesn't fill it flips its page at its own edge. */
  bounds?: SharedValue<Bounds | null>
  editing: boolean
  /** A locked tile: edit mode selects it but never lifts it. */
  locked?: boolean
  onSelect: () => void
  /** Fire the tile (view mode): `hold` is true for a long-press. */
  onActivate?: (hold: boolean) => void
  /** View mode: the tile has a double-tap action. Only then a single tap waits a beat to rule a second one out. */
  onDouble?: () => void
  /** View mode: the tile reports touch down (true) and up (false) instead of tap / hold / double — a key held for
   * as long as the finger stays. */
  onPressHold?: (down: boolean) => void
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
   * place instead of springing there — the whole grid re-lays at once, not tile by tile. */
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
  bounds,
  editing,
  locked = false,
  onSelect,
  onActivate,
  onDouble,
  onPressHold,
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

  // Glide to the model's cell on a spring — whenever the model (or the live-reflow preview) moves
  // the tile, and on demand (`settle`) after a drop that didn't commit.
  const settle = () => {
    px.value = withSpring(box.left, SPRING)
    py.value = withSpring(box.top, SPRING)
  }
  const lastGeometry = useRef(geometry)
  // A drag owns px / py until it's let go: a page flip under a held tile moves its box, not the tile.
  const held = useRef(false)
  useEffect(() => {
    if (held.current) {
      lastGeometry.current = geometry
      cb.current.onHoverCell?.(px.value, py.value) // the same spot is another cell on the new page
      return
    }
    if (lastGeometry.current === geometry) return settle()
    lastGeometry.current = geometry
    px.value = box.left
    py.value = box.top
  }, [box.left, box.top, geometry])

  // The gestures are built once (and again only when a primitive below changes), never per render. Their worklets
  // are copied to the UI runtime, and every copy kept the JS callbacks it closed over alive — this render's props,
  // the host's whole state through `onActivate` — until the UI runtime's rare GC: a screen redrawn on every
  // data tick grew the JS heap by ~360 KB per render. So the worklets call these
  // stable trampolines, which read the latest callbacks from a ref.
  const cb = useLatest({
    editing,
    onSelect,
    onActivate,
    onDouble,
    onPressHold,
    onFeedback,
    setDragging,
    onEdge,
    commitMove,
    onHoverCell,
  })
  // Whether this touch reported a press — its release is sent once, and only then.
  const pressed = useRef<((down: boolean) => void) | null>(null)
  const js = useMemo(
    () => ({
      beginDrag: () => {
        held.current = true
        cb.current.setDragging(true)
      },
      endDrag: () => {
        held.current = false
        cb.current.setDragging(false)
        cb.current.onEdge(0)
      },
      hover: (x: number, y: number) => cb.current.onHoverCell?.(x, y),
      edge: (dir: -1 | 0 | 1) => cb.current.onEdge(dir),
      commit: (x: number, y: number) => {
        held.current = false // let go: the tile follows the model again, the commit's new cell first
        cb.current.commitMove(x, y)
      },
      tap: () => {
        const c = cb.current
        if (c.editing) c.onSelect()
        else if (c.onActivate) {
          c.onFeedback?.('tap')
          c.onActivate(false)
        }
      },
      double: () => {
        const c = cb.current
        if (!c.onDouble) return
        c.onFeedback?.('tap')
        c.onDouble()
      },
      pressDown: () => {
        const c = cb.current
        if (!c.onPressHold || pressed.current) return
        pressed.current = c.onPressHold
        c.onFeedback?.('tap')
        c.onPressHold(true)
      },
      pressUp: () => {
        const release = pressed.current
        pressed.current = null
        release?.(false)
      },
      // View mode: a long-press fires the tile's hold behaviour (it does NOT enter edit mode — that's a long-press
      // on empty grid space, or the app's own edit button).
      hold: () => {
        const c = cb.current
        if (!c.onActivate) return
        c.onFeedback?.('hold')
        c.onActivate(true)
      },
    }),
    [],
  )

  // Pressed: scale .95 under a 6% --vsl-on veil, springing back on release.
  const tapScale = useSharedValue(1)
  const tapOpacity = useSharedValue(0)
  const canActivate = !!onActivate
  const isClickable = editing || canActivate
  const hovers = !!onHoverCell
  const hasDouble = !editing && !!onDouble
  const pressHold = !editing && !!onPressHold
  const lifts = editing && !locked

  // A tile taken away under the finger (live data, a page flip) never hears the touch end, and nor does one that takes
  // other gestures from now on (edit mode starts or ends while it is held): let go of it here.
  useEffect(
    () => () => {
      js.pressUp()
      if (held.current) js.endDrag()
      dragSV.value = withTiming(0, { duration: 150 })
      tapScale.value = withTiming(1, { duration: 150 })
      tapOpacity.value = withTiming(0, { duration: 150 })
    },
    [js, pressHold, lifts, dragSV, tapScale, tapOpacity],
  )

  const tileGesture = useMemo(() => {
    // Drag only happens in edit mode; in view mode the tile never moves.
    const move = Gesture.Pan()
      .enabled(lifts)
      .activateAfterLongPress(500)
      .onStart(() => {
        // Not as the finger lands: live data may move the tile before it is lifted.
        sx.value = px.value
        sy.value = py.value
        edgeDir.value = 0
        cell.value = ''
        dragSV.value = withTiming(1, { duration: 150 })
        runOnJS(js.beginDrag)()
      })
      .onUpdate((e) => {
        px.value = sx.value + e.translationX
        py.value = sy.value + e.translationY
        const c = `${Math.round(px.value / step)}:${Math.round(py.value / step)}`
        if (hovers && c !== cell.value) {
          cell.value = c
          runOnJS(js.hover)(px.value, py.value)
        }
        const b = bounds?.value
        const [at, from, to, end] = landscape
          ? [e.absoluteY, b?.top, b?.bottom, screenH]
          : [e.absoluteX, b?.left, b?.right, screenW]
        const dir = at < Math.max(EDGE_ZONE, from ?? 0) ? -1 : at > Math.min(end - EDGE_ZONE, to ?? end) ? 1 : 0
        if (dir !== edgeDir.value) {
          edgeDir.value = dir
          runOnJS(js.edge)(dir as -1 | 0 | 1)
        }
      })
      .onEnd((_e, success) => {
        if (!success) return // the system took the touch (a call, another gesture): put the tile back, move nothing
        // px/py are the tile's live grid-origin position (survives a page flip); the ghost reads the same
        // values, so the drop lands exactly where it previewed.
        runOnJS(js.commit)(px.value, py.value)
      })
      .onFinalize(() => {
        dragSV.value = withTiming(0, { duration: 150 })
        runOnJS(js.endDrag)()
      })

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
        runOnJS(js.tap)()
      })

    // View-mode long-press on an action tile → run its hold behaviour (`onActivate(true)`).
    const hold = Gesture.LongPress()
      .enabled(!editing && canActivate)
      .minDuration(450)
      .runOnJS(true) // pure-JS callback (fires the tile's hold action) — no worklet needed
      .onStart(js.hold)

    // A double tap (only on a tile that has one) wins over a single; the single then waits for it to fail.
    const double = Gesture.Tap().enabled(hasDouble).numberOfTaps(2).maxDelay(260).runOnJS(true).onEnd(js.double)

    // A press-and-release tile: active the moment the finger lands, released when it lifts (or slides off) —
    // with the same pressed look as a tap.
    if (pressHold) {
      const press = Gesture.LongPress()
        .minDuration(0)
        .maxDistance(40)
        .onStart(() => {
          tapScale.value = withTiming(0.95, { duration: 100 })
          tapOpacity.value = withTiming(0.06, { duration: 100 })
          runOnJS(js.pressDown)()
        })
        .onFinalize(() => {
          tapScale.value = withTiming(1, { duration: 150 })
          tapOpacity.value = withTiming(0, { duration: 150 })
          runOnJS(js.pressUp)()
        })
      return Gesture.Exclusive(move, press)
    }

    return Gesture.Exclusive(move, hold, double, tap)
  }, [
    editing,
    lifts,
    hasDouble,
    pressHold,
    isClickable,
    canActivate,
    hovers,
    step,
    landscape,
    screenW,
    screenH,
    bounds,
    js,
    px,
    py,
    sx,
    sy,
    edgeDir,
    dragSV,
    cell,
    tapScale,
    tapOpacity,
  ])

  return { px, py, dragSV, tapScale, tapOpacity, tileGesture, settle }
}
