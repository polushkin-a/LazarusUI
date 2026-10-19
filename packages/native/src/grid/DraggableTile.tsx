import type React from 'react'
import { useEffect, useState } from 'react'
import { Pressable } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { GestureDetector } from 'react-native-gesture-handler'
import {
  arrowPos,
  type Box,
  EDGES,
  type Edge,
  padPos,
  resizeStep,
  sizeLabel,
  snapMove,
  type Theme,
} from '@lazarus-ui/core'
import {
  DropGhost,
  EditOutline,
  RemoveBadge,
  ResizeArrow,
  ResizePad,
  SelectedRing,
  SizeChip,
} from '../components/TileChrome'
import { Wiggle } from './editMode'
import type { GridFeedback, GridItem } from './types'
import { useTileGestures } from './useTileGestures'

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
  /** Every other tile (absolute cells) — an arrow step may not overlap one. */
  others: Box[]
  screenW: number
  screenH: number
  landscape: boolean
  editing: boolean
  index: number
  onFeedback?: (kind: GridFeedback) => void
  onSelect: () => void
  onActivate?: (hold: boolean) => void
  /** Omit to hide the ✕ (a tile that can't be removed). */
  onRemove?: () => void
  onCommit: (geom: Box) => void
  /** Mid-drag: the snapped drop box under the tile changed (absolute cells) — drives the live reflow. */
  onHover?: (geom: Box) => void
  /** Mid-drag: will the drop land (green ghost) or not (red "No room")? */
  dropOk?: boolean
  onDrag: (active: boolean) => void
  onEdge: (dir: -1 | 0 | 1) => void
  renderContent: (w: number, h: number) => React.ReactNode
}

// Static fill style for the Wiggle wrapper — a module const so it isn't an inline style literal.
const FILL = { flex: 1 } as const
const ABS = { position: 'absolute' } as const

// One tile in its canon "Tile states" chrome (the same picture the DOM grid draws). Edit mode: hairline outline + wiggle + ✕. Selected: 3px --primary ring, size chip and a pad on
// every edge; tapping a live pad swaps it for its grow/shrink arrows, tapping an arrow steps one cell (core
// `resizeStep`, shared with the PC). Long-press drags: the tile lifts and a ghost marks where it lands.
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
  landscape,
  editing,
  index,
  onFeedback,
  onSelect,
  onActivate,
  onRemove,
  onCommit,
  onHover,
  dropOk = true,
  onDrag,
  onEdge,
  renderContent,
}: DraggableTileProps) {
  // The pad tapped open (showing its arrows); closes when the tile is deselected.
  const [openEdge, setOpenEdge] = useState<Edge | null>(null)
  useEffect(() => {
    if (!selected) setOpenEdge(null)
  }, [selected])

  // Snap math lives in @lazarus-ui/core so a drop commits the exact same way as on the DOM grid — in
  // ABSOLUTE cells. Commit from the tile's LIVE grid-origin position (px/py, which survives a page flip
  // mid-drag), not `box + translation` — so the drop matches the ghost, on this page or a new one.
  const cur = { x: p.x, y: p.y, w: p.w, h: p.h }
  const commitMove = (liveX: number, liveY: number) => {
    const next = snapMove(cur, liveX, liveY, step, pageBase, cols, rows)
    if (next.x !== p.x || next.y !== p.y) onCommit(next)
  }

  const { px, py, dragSV, tapScale, tapOpacity, tileGesture } = useTileGestures({
    box,
    landscape,
    screenW,
    screenH,
    editing,
    onSelect,
    onActivate,
    onFeedback,
    setDragging: onDrag,
    onEdge,
    commitMove,
    step,
    onHoverCell: onHover ? (x, y) => onHover(snapMove(cur, x, y, step, pageBase, cols, rows)) : undefined,
  })

  // Pressed: scale .95 + a 6% --on veil. Dragging: lift — scale 1.04, tilted 1°, deep shadow.
  const aStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: px.value },
      { translateY: py.value },
      { scale: tapScale.value * (1 + 0.04 * dragSV.value) },
      { rotate: `${dragSV.value}deg` },
    ],
    shadowOpacity: 0.35 * dragSV.value,
    elevation: 12 * dragSV.value,
  }))
  const veilStyle = useAnimatedStyle(() => ({ opacity: tapOpacity.value }))
  const ghostStyle = useAnimatedStyle(() => {
    const cx = Math.max(0, Math.min(cols - p.w, Math.round(px.value / step)))
    const cy = Math.max(0, Math.min(rows - p.h, Math.round(py.value / step)))
    return { opacity: dragSV.value, transform: [{ translateX: cx * step }, { translateY: cy * step }] }
  })

  const W = box.width
  const H = box.height
  const stepOf = (edge: Edge, dir: 1 | -1) => resizeStep(cur, edge, dir, allowed, others, cols, rows)
  const commitStep = (b: Box) => {
    setOpenEdge(null)
    onCommit(b)
  }

  return (
    <>
      <Animated.View pointerEvents="none" style={[ABS, { left: 0, top: 0 }, ghostStyle]}>
        <DropGhost t={t} width={W} height={H} ok={dropOk} label={dropOk ? sizeLabel(p.w, p.h) : 'No room'} />
      </Animated.View>
      <Animated.View
        style={[
          ABS,
          { left: 0, top: 0, width: W, height: H, zIndex: selected ? 20 : 1 },
          { shadowColor: '#000', shadowRadius: 20, shadowOffset: { width: 0, height: 18 } },
          aStyle,
        ]}
      >
        <GestureDetector gesture={tileGesture}>
          <Wiggle index={index} enabled={editing} style={FILL}>
            {renderContent(p.w, p.h)}
            <Animated.View
              pointerEvents="none"
              style={[
                ABS,
                { left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24, backgroundColor: t.on },
                veilStyle,
              ]}
            />
            {editing && !selected ? <EditOutline t={t} /> : null}
            {selected ? <SelectedRing t={t} /> : null}
          </Wiggle>
        </GestureDetector>
        {editing && onRemove ? <RemoveBadge t={t} onPress={onRemove} /> : null}
        {editing && selected ? <SizeChip t={t} label={sizeLabel(p.w, p.h)} /> : null}
        {editing &&
          selected &&
          EDGES.map((edge) => {
            const grow = stepOf(edge, 1)
            const shrink = stepOf(edge, -1)
            if (openEdge === edge && (grow || shrink)) {
              return [grow, shrink].map((b, i) =>
                b ? (
                  <Pressable
                    key={`${edge}${i}`}
                    hitSlop={10}
                    onPress={() => commitStep(b)}
                    style={[ABS, arrowPos(edge, i === 0, W, H), { zIndex: 6 }]}
                  >
                    <ResizeArrow t={t} edge={edge} grow={i === 0} />
                  </Pressable>
                ) : null,
              )
            }
            return (
              <Pressable
                key={edge}
                hitSlop={8}
                disabled={!grow && !shrink}
                onPress={() => setOpenEdge(edge)}
                style={[ABS, padPos(edge, W, H), { zIndex: 5 }]}
              >
                <ResizePad t={t} edge={edge} live={!!(grow || shrink)} />
              </Pressable>
            )
          })}
      </Animated.View>
    </>
  )
}
