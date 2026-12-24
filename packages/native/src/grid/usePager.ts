import { useEffect, useMemo, useRef, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { Gesture } from 'react-native-gesture-handler'
import { contentPages, EDGE_DWELL_MS, nextFlipPage } from '@vessel-ui/core'
import { clamp } from '@vessel-ui/core/internal'
import type { GridItem } from './types'

export interface PagerConfig<T extends GridItem> {
  items: T[]
  rows: number
  /** Distance between pages on the swipe strip, px. Default: the screen width (landscape: height) — neighbours
   * slide in from the screen edge like home screens. Pass the visible width when the grid isn't full-screen. */
  stride?: number
  /** Landscape pages flip vertically. */
  landscape: boolean
  /** Swiping between pages is a view-mode gesture; in edit mode a drag held at the edge flips instead. */
  editing: boolean
}

// The edge dwell is a wait, not decoration: with "reduce motion" on reanimated would end it at once and flip page after
// page.
const ALWAYS = { reduceMotion: ReduceMotion.Never }
const SETTLE = { duration: 280, easing: Easing.out(Easing.cubic) }
const RUBBER = 0.3 // drag past the first/last page moves the strip this fraction of the finger
const FLICK = 500 // px/s — a fast flick turns the page however short it was

/**
 * Paging for a `GridView`: which page shows, the swipe between pages, and the edit-mode "hold a dragged tile at
 * the screen edge → fill → pulse → flip" cue. Headless — pass the result to `GridView`, `EdgeCue` and
 * `PageDots`, which can sit anywhere in your layout.
 */
export function usePager<T extends GridItem>({ items, rows, stride: strideOpt, landscape, editing }: PagerConfig<T>) {
  const [page, setPage] = useState(0)
  // The tile being dragged stays on the page list while its finger carries it across pages.
  const [draggingKey, setDraggingKey] = useState<string | null>(null)

  const pages = contentPages(items, rows)
  const totalPages = Math.max(pages, page + 1)
  const pageBase = page * rows
  const pageItems = items.filter((w) => Math.floor(w.y / rows) === page || w.key === draggingKey)

  // Keep the page in range when the layout changes: a page past the last one with tiles (emptied) steps back to it.
  // Only on a change of the layout, with no tile held — a drop onto a fresh page waits for its commit (it may be a
  // round-trip to the host) on that page, where the tile then lands; letting go alone mustn't turn the page back.
  // The layout, not the array: a host that rebuilds `items` for live data (same places) is no change.
  const layout = items.map((w) => `${w.key}:${w.x},${w.y},${w.w},${w.h}`).join(' ')
  const seenLayout = useRef(layout)
  useEffect(() => {
    if (seenLayout.current === layout) return
    seenLayout.current = layout
    if (!draggingKey && page > 0 && page >= pages) setPage(pages - 1)
  }, [layout, page, pages, draggingKey])

  const flipRef = useRef({ page, maxPage: pages })
  flipRef.current = { page, maxPage: pages }

  const [edgeSide, setEdgeSide] = useState<number>(0)
  const edgeProgress = useSharedValue(0)
  const arrowScale = useSharedValue(1)

  const flipDuringDrag = (dir: number): boolean => {
    const { page: p, maxPage } = flipRef.current
    const next = nextFlipPage(p, dir, maxPage)
    if (next === p) return false
    setPage(next)
    return true
  }

  const afterDwell = (dir: number) => {
    if (flipDuringDrag(dir)) armEdgeFill(dir)
    else {
      setEdgeSide(0)
      edgeProgress.value = 0
    }
  }

  const armEdgeFill = (dir: number) => {
    edgeProgress.value = 0
    edgeProgress.value = withTiming(1, { ...ALWAYS, duration: EDGE_DWELL_MS, easing: Easing.linear }, (fin) => {
      if (!fin) return
      arrowScale.value = withSequence(
        withTiming(1.5, { ...ALWAYS, duration: 110, easing: Easing.out(Easing.quad) }),
        withTiming(1, { ...ALWAYS, duration: 140, easing: Easing.in(Easing.quad) }, (f2) => {
          if (f2) runOnJS(afterDwell)(dir)
        }),
      )
    })
  }

  /** A dragged tile entered (-1 / 1) or left (0) a screen edge. */
  const onEdge = (dir: number) => {
    cancelAnimation(edgeProgress)
    cancelAnimation(arrowScale)
    arrowScale.value = 1
    setEdgeSide(dir)
    if (dir !== 0) armEdgeFill(dir)
    else edgeProgress.value = withTiming(0, { duration: 150 })
  }

  // Pages lie on a strip, one screen apart (like a phone's home screens); `offset` is the strip's scroll
  // (-page * stride at rest). The swipe drives it under the finger; any other page change glides it there.
  const { width: screenW, height: screenH } = useWindowDimensions()
  const stride = strideOpt ?? (landscape ? screenH : screenW)
  const offset = useSharedValue(0)
  const swipeStart = useSharedValue(0)
  const swiped = useRef(false) // the swipe already animated the strip to this page
  const lastStride = useRef(stride)
  useEffect(() => {
    const to = -page * stride
    const rotated = lastStride.current !== stride
    lastStride.current = stride
    if (swiped.current) swiped.current = false
    else offset.value = rotated ? to : withTiming(to, SETTLE)
  }, [page, stride, offset])

  // Up to one blank page past the last with tiles (as a drag flips there) — an "add page" opens it.
  const goToPage = (next: number) => setPage(clamp(next, 0, Math.max(totalPages - 1, pages)))
  // Bumped as a swipe starts: the (memoised) neighbour pages redraw with current values just before they slide in.
  const [peek, setPeek] = useState(0)
  const bumpPeek = () => setPeek((n) => n + 1)
  const settleOn = (next: number) => {
    swiped.current = true
    setPage(next)
  }

  // No deps array: on native reanimated tracks the worklet's closure (page, stride) itself and warns on one.
  const drift = useDerivedValue(() => offset.value + page * stride)
  const stripStyle = useAnimatedStyle(() => ({
    transform: [landscape ? { translateY: offset.value } : { translateX: offset.value }],
  }))
  const edgeFillStyle = useAnimatedStyle(() => ({ opacity: edgeProgress.value }))
  const arrowStyle = useAnimatedStyle(() => ({ transform: [{ scale: arrowScale.value }] }))

  // The neighbours a swipe reveals — drawn static (GridView), the dragged tile stays on the live page.
  const sidePages = [page - 1, page + 1]
    .filter((n) => n >= 0 && n < totalPages)
    .map((n) => ({ page: n, items: items.filter((w) => Math.floor(w.y / rows) === n && w.key !== draggingKey) }))

  // View mode: the strip follows the finger along the paging axis (UI thread), rubber-banding past the ends, and
  // settles on the nearest page on release — a flick or 30 % of a screen turns it.
  // Built once per mode / shape, not per render — its worklets would otherwise pile up in the UI runtime holding
  // this render's closures (see useTileGestures). The JS side is reached through stable trampolines.
  const last = totalPages - 1
  const jsRef = useRef({ bumpPeek, settleOn })
  jsRef.current = { bumpPeek, settleOn }
  const js = useMemo(
    () => ({ peek: () => jsRef.current.bumpPeek(), settle: (to: number) => jsRef.current.settleOn(to) }),
    [],
  )
  const swipe = useMemo(() => {
    const base = Gesture.Pan()
      .enabled(!editing)
      .onStart(() => {
        cancelAnimation(offset)
        swipeStart.value = offset.value
        runOnJS(js.peek)()
      })
      .onUpdate((e) => {
        const at = swipeStart.value + (landscape ? e.translationY : e.translationX)
        const min = -last * stride
        offset.value = at > 0 ? at * RUBBER : at < min ? min + (at - min) * RUBBER : at
      })
      .onEnd((e, success) => {
        const d = !success ? 0 : landscape ? e.translationY : e.translationX
        const v = !success ? 0 : landscape ? e.velocityY : e.velocityX
        const from = Math.round(-swipeStart.value / stride)
        const dir = d < -stride * 0.3 || v < -FLICK ? 1 : d > stride * 0.3 || v > FLICK ? -1 : 0
        const to = clamp(from + dir, 0, last)
        offset.value = withTiming(-to * stride, SETTLE)
        if (to !== from) runOnJS(js.settle)(to)
      })
    return landscape ? base.activeOffsetY([-12, 12]) : base.activeOffsetX([-12, 12])
  }, [editing, landscape, last, stride, offset, swipeStart, js])

  return {
    page,
    totalPages,
    pageBase,
    pageItems,
    sidePages,
    peek,
    stride,
    goToPage,
    landscape,
    stripStyle,
    drift,
    edgeSide,
    edgeFillStyle,
    arrowStyle,
    swipe,
    onEdge,
    draggingKey,
    setDraggingKey,
  }
}

export type Pager<T extends GridItem = GridItem> = ReturnType<typeof usePager<T>>
