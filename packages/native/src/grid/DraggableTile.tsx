import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { Platform, type PointerEvent, View, type ViewProps } from 'react-native'
import Animated, { runOnJS, type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import {
  type Box,
  EDGES,
  type Edge,
  type Labels,
  padPos,
  resizeBy,
  sizeLabel,
  snapMove,
  type Theme,
} from '@unspoken/vessel-ui-core'
import { clamp } from '@unspoken/vessel-ui-core/internal'
import {
  DropGhost,
  LockBadge,
  RemoveBadge,
  ResizePad,
  RotateBadge,
  SelectedRing,
  SizeChip,
} from '../components/TileChrome'
import { rad } from '../controls/base'
import { Wiggle } from './editMode'
import type { GridFeedback, GridItem } from './types'
import { type Bounds, useTileGestures } from './useTileGestures'

export interface DraggableTileProps {
  p: GridItem
  t: Theme
  step: number
  cols: number
  rows: number
  /** Absolute row of the current page's top, so a commit re-absolutises the page-local box. */
  pageBase: number
  box: { left: number; top: number; width: number; height: number }
  selected: boolean
  allowed: [number, number][]
  /** Every other tile (absolute cells) — a resize may not overlap one. */
  others: Box[]
  screenW: number
  screenH: number
  /** Where the grid stands in the window. */
  bounds?: SharedValue<Bounds | null>
  landscape: boolean
  editing: boolean
  /** Its content keeps its touches in edit mode (a blocked tile's "Bigger tile" / "Bigger cells"). */
  live?: boolean
  index: number
  onFeedback?: (kind: GridFeedback) => void
  onSelect: () => void
  onActivate?: (hold: boolean) => void
  /** View mode: the tile's double-tap action (omit when it has none — a single tap then fires at once). */
  onDouble?: () => void
  /** View mode: report touch down / up instead of tap / hold / double (useTileGestures `onPressHold`). */
  onPressHold?: (down: boolean) => void
  /** Omit to hide the ✕ (a tile that can't be removed). */
  onRemove?: () => void
  /** Commit a move/resize. Return false when the owner refused it (e.g. busy) — the tile then settles back. */
  onCommit: (geom: Box) => unknown
  /** A rotatable tile's quarter-turned box (core `rotateStep`; null = no room) — shows the ↻ badge while selected.
   * Undefined: the tile doesn't rotate. */
  rotate?: Box | null
  /** Mid-drag: the snapped drop box under the tile changed (absolute cells) — drives the live reflow. */
  onHover?: (geom: Box) => void
  /** Mid-drag: will the drop land (green ghost) or not (red "No room")? */
  dropOk?: boolean
  /** Whether the collision rules allow this box (a resize); false shows the red ghost. Default: always. */
  fits?: (geom: Box) => boolean
  onDrag: (active: boolean) => void
  onEdge: (dir: -1 | 0 | 1) => void
  /** The page strip's distance from rest (usePager) — a lifted tile cancels it to stay under the finger. */
  drift?: SharedValue<number>
  renderContent: () => React.ReactNode
  labels: Labels['grid']
  /** What a screen reader and a keyboard get on the tile (./tileA11y). */
  a11y?: ViewProps
}

// Static fill style for the Wiggle wrapper — a module const so it isn't an inline style literal.
const FILL = { flex: 1 } as const
const ABS = { position: 'absolute' } as const
// A tile's own controls while it is edited: out of reach of touch, of a screen reader (the tile has a name of its own)
// and, in a browser (react-native-web), of the Tab key.
const STILL = {
  pointerEvents: 'none',
  importantForAccessibility: 'no-hide-descendants',
  accessibilityElementsHidden: true,
  inert: true,
} as ViewProps

// One tile in its chrome. Edit mode: wiggle + ✕ (no hairline — the touch edit mode has none, and
// the web grid never draws one). Selected: 3px --vsl-primary ring, size chip and a pad on every edge; DRAG a pad to
// resize (core `resizeBy`, whole cells, a green/red ghost previews it). Long-press drags: the tile lifts and a
// ghost marks where it lands; a drop that doesn't commit glides the tile back into its cell.
export function DraggableTile({
  p,
  t,
  step,
  cols,
  rows,
  pageBase,
  box,
  selected,
  allowed,
  others,
  screenW,
  screenH,
  bounds,
  landscape,
  editing,
  live,
  index,
  onFeedback,
  onSelect,
  onActivate,
  onDouble,
  onPressHold,
  onRemove,
  onCommit,
  rotate,
  onHover,
  dropOk = true,
  fits,
  onDrag,
  onEdge,
  drift,
  renderContent,
  labels,
  a11y,
}: DraggableTileProps) {
  // A live drag-resize: the edge being dragged and how many cells it has gone. The candidate box is worked out from the
  // tile as it is now: it may change, or lose a size, under the finger.
  // Mirrored in a ref: the pad's gesture-end callback must see the latest, not its render's.
  const [resize, setResizeState] = useState<{ edge: Edge; k: number } | null>(null)
  const resizeRef = useRef(resize)
  const setResize = (r: typeof resize) => {
    resizeRef.current = r
    setResizeState(r)
  }
  // Lifted (being moved): the tile drops its chrome, like the web grid's dragged tile.
  const [lifted, setLifted] = useState(false)
  // Without its pads (locked, deselected, editing over) nothing is being resized: a pad that is gone never ends.
  const pads = editing && selected && !lifted && !p.locked
  useEffect(() => {
    if (!pads) setResize(null)
  }, [pads])
  const committed = useRef(false)
  // In a browser a mouse that outruns the lifted tile is over something else, and gesture-handler leaves a tile that is
  // a button without the pointer: the tile takes it itself. Only once lifted, so a click still lands where it was made.
  const pointer = useRef<{ el: Element; id: number } | null>(null)
  const onPointerDown =
    Platform.OS === 'web'
      ? (e: PointerEvent) => {
          pointer.current = { el: e.currentTarget as unknown as Element, id: e.nativeEvent.pointerId }
        }
      : undefined
  const keepPointer = () => {
    try {
      pointer.current?.el.setPointerCapture(pointer.current.id)
    } catch {
      // it was let go just now
    }
  }

  // Snap math lives in @unspoken/vessel-ui-core so a drop commits the exact same way as on the DOM grid — in
  // ABSOLUTE cells. Commit from the tile's LIVE grid-origin position (px/py, which survives a page flip
  // mid-drag), not `box + translation` — so the drop matches the ghost, on this page or a new one.
  const cur = { x: p.x, y: p.y, w: p.w, h: p.h }
  const commitMove = (liveX: number, liveY: number) => {
    const next = snapMove(cur, liveX, liveY, step, pageBase, cols, rows)
    committed.current = (next.x !== p.x || next.y !== p.y) && onCommit(next) !== false
  }

  const { px, py, dragSV, tapScale, tapOpacity, tileGesture, settle } = useTileGestures({
    box,
    landscape,
    screenW,
    screenH,
    bounds,
    editing,
    locked: p.locked,
    onSelect,
    onActivate,
    onDouble,
    onPressHold,
    onFeedback,
    // onEnd (commitMove) runs before onFinalize (this, false): a drop that committed nothing — same cell, refused
    // by the owner, or a cancelled drag — would otherwise leave the tile wherever the finger let go, off the grid.
    setDragging: (active) => {
      if (active) {
        committed.current = false
        keepPointer()
      } else if (!committed.current) settle()
      setLifted(active)
      onDrag(active)
    },
    onEdge,
    commitMove,
    step,
    onHoverCell: onHover ? (x, y) => onHover(snapMove(cur, x, y, step, pageBase, cols, rows)) : undefined,
    geometry: `${cols}x${rows}@${step}`,
  })

  // Pressed: scale .95 + a 6% --vsl-on veil. Dragging: lift — scale 1.04, tilted 1°, deep shadow.
  const aStyle = useAnimatedStyle(() => {
    // A lifted tile stays under the finger while the page strip slides through an edge flip.
    const d = drift && dragSV.value > 0 ? drift.value : 0
    return {
      transform: [
        { translateX: px.value - (landscape ? 0 : d) },
        { translateY: py.value - (landscape ? d : 0) },
        { scale: tapScale.value * (1 + 0.04 * dragSV.value) },
        { rotate: `${dragSV.value}deg` },
      ],
      shadowOpacity: 0.35 * dragSV.value,
      elevation: 12 * dragSV.value,
    }
  })
  const veilStyle = useAnimatedStyle(() => ({ opacity: tapOpacity.value }))
  const ghostStyle = useAnimatedStyle(() => {
    const cx = clamp(Math.round(px.value / step), 0, cols - p.w)
    const cy = clamp(Math.round(py.value / step), 0, rows - p.h)
    return { opacity: dragSV.value, transform: [{ translateX: cx * step }, { translateY: cy * step }] }
  })

  const W = box.width
  const H = box.height
  const gap = p.w * step - W // span(n) = n·step − gap
  const span = (n: number) => n * step - gap
  // A resize candidate, with a box the rules refuse counted as not free (the red ghost).
  const candFor = (edge: Edge, k: number) => {
    const c = resizeBy(cur, edge, k, allowed, others, cols, rows)
    return c?.allowed && c.free && fits && !fits(c.box) ? { ...c, free: false } : c
  }
  const canResize = (edge: Edge) =>
    [1, -1].some((k) => {
      const c = candFor(edge, k)
      return !!c && c.allowed && c.free
    })
  const endResize = (done: boolean) => {
    const r = resizeRef.current
    const c = r && candFor(r.edge, r.k)
    setResize(null)
    if (done && c?.allowed && c.free) onCommit(c.box)
  }
  const cand = pads && resize ? candFor(resize.edge, resize.k) : null

  return (
    <>
      <Animated.View pointerEvents="none" style={[ABS, { left: 0, top: 0 }, ghostStyle]}>
        <DropGhost t={t} width={W} height={H} ok={dropOk} label={dropOk ? sizeLabel(p.w, p.h) : labels.noRoom} />
      </Animated.View>
      {cand ? (
        <View
          pointerEvents="none"
          style={[ABS, { left: cand.box.x * step, top: (cand.box.y - pageBase) * step, zIndex: 30 }]}
        >
          <DropGhost
            t={t}
            width={span(cand.box.w)}
            height={span(cand.box.h)}
            ok={cand.allowed && cand.free}
            label={
              !cand.allowed
                ? labels.notSupported(sizeLabel(cand.box.w, cand.box.h))
                : cand.free
                  ? sizeLabel(cand.box.w, cand.box.h)
                  : labels.noRoom
            }
          />
        </View>
      ) : null}
      <Animated.View
        style={[
          ABS,
          { left: 0, top: 0, width: W, height: H, zIndex: lifted ? 40 : selected ? 20 : 1 },
          { shadowColor: '#000', shadowRadius: 20, shadowOffset: { width: 0, height: 18 } },
          aStyle,
        ]}
      >
        <GestureDetector gesture={tileGesture}>
          <Wiggle
            {...a11y}
            onPointerDown={onPointerDown}
            index={index}
            enabled={editing && !lifted}
            // the browser's focus outline (react-native-web) follows the tile's corners, in the theme's colour
            style={[FILL, { borderRadius: rad(t, 24), outlineColor: t.primary }]}
          >
            {/* Editing: the tile's own controls are inert — a tap selects the tile, never fires what's in it (the web
                grid's pointer-events: none). The tile gesture above still gets every touch. */}
            <View {...(editing && !live && STILL)} style={FILL}>
              {renderContent()}
            </View>
            <Animated.View
              pointerEvents="none"
              style={[
                ABS,
                { left: 0, top: 0, right: 0, bottom: 0, borderRadius: rad(t, 24), backgroundColor: t.on },
                veilStyle,
              ]}
            />
            {selected && !lifted ? <SelectedRing t={t} /> : null}
          </Wiggle>
        </GestureDetector>
        {editing && p.locked ? <LockBadge t={t} title={labels.locked} /> : null}
        {editing && onRemove && !lifted && !p.locked ? (
          <RemoveBadge t={t} onPress={onRemove} title={labels.remove} />
        ) : null}
        {editing && selected && !lifted ? (
          <SizeChip t={t} label={sizeLabel(cand?.box.w ?? p.w, cand?.box.h ?? p.h)} />
        ) : null}
        {pads && rotate !== undefined ? (
          <RotateBadge t={t} disabled={!rotate} onPress={() => rotate && onCommit(rotate)} title={labels.rotate} />
        ) : null}
        {pads &&
          EDGES.map((edge) => (
            <EdgeHandle
              key={edge}
              t={t}
              edge={edge}
              W={W}
              H={H}
              step={step}
              live={canResize(edge)}
              onMove={(k) => setResize({ edge, k })}
              onEnd={endResize}
            />
          ))}
      </Animated.View>
    </>
  )
}

// A resize pad you drag: the finger's travel along the edge's axis, in whole cells (out > 0, in < 0).
function EdgeHandle({
  t,
  edge,
  W,
  H,
  step,
  live,
  onMove,
  onEnd,
}: {
  t: Theme
  edge: Edge
  W: number
  H: number
  step: number
  live: boolean
  onMove: (k: number) => void
  /** Let go (true), or the system took the touch away (false). */
  onEnd: (done: boolean) => void
}) {
  const k = useSharedValue(0)
  // Travel is measured from the press point (absolute coords) rather than `translation*`, which RNGH's web
  // backend reports as 0 when the pointer is already moving by the time the pan activates.
  const sx = useSharedValue(0)
  const sy = useSharedValue(0)
  const pan = Gesture.Pan()
    .enabled(live)
    .minDistance(2)
    .hitSlop(12)
    .onBegin((e) => {
      k.value = 0
      sx.value = e.absoluteX
      sy.value = e.absoluteY
    })
    .onUpdate((e) => {
      const dx = e.absoluteX - sx.value
      const dy = e.absoluteY - sy.value
      const n = Math.round((edge === 'e' ? dx : edge === 'w' ? -dx : edge === 's' ? dy : -dy) / step)
      if (n !== k.value) {
        k.value = n
        runOnJS(onMove)(n)
      }
    })
    .onFinalize((_e, success) => {
      runOnJS(onEnd)(success)
    })
  return (
    <GestureDetector gesture={pan}>
      <View style={[ABS, padPos(edge, W, H), { zIndex: 5 }]}>
        <ResizePad t={t} edge={edge} live={live} />
      </View>
    </GestureDetector>
  )
}
