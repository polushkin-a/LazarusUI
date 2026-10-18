import { useEffect, useRef, useState } from 'react'
import {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { Gesture } from 'react-native-gesture-handler'
import { contentPages, EDGE_DWELL_MS, nextFlipPage } from '@lazarus-ui/core'
import type { GridItem } from './types'

export interface PagerConfig<T extends GridItem> {
  items: T[]
  rows: number
  /** Grid size in px — a page flip slides by one grid width (portrait) / height (landscape). */
  gridW: number
  gridH: number
  /** Landscape pages flip vertically. */
  landscape: boolean
  /** Swiping between pages is a view-mode gesture; in edit mode a drag held at the edge flips instead. */
  editing: boolean
}

/**
 * Paging for a `GridView`: which page shows, the swipe between pages, and the edit-mode "hold a dragged tile at
 * the screen edge → fill → pulse → flip" cue. Headless — pass the result to `GridView`, `EdgeCue` and
 * `PageDots`, which can sit anywhere in your layout.
 */
export function usePager<T extends GridItem>({ items, rows, gridW, gridH, landscape, editing }: PagerConfig<T>) {
  const [page, setPage] = useState(0)
  // The tile being dragged stays on the page list while its finger carries it across pages.
  const [draggingKey, setDraggingKey] = useState<string | null>(null)

  const pages = contentPages(items, rows)
  const totalPages = Math.max(pages, page + 1)
  const pageBase = page * rows
  const pageItems = items.filter((w) => Math.floor(w.y / rows) === page || w.key === draggingKey)

  // Keep the page in range when items change (except mid-drag onto a fresh page).
  useEffect(() => {
    if (!draggingKey && page > 0 && page >= totalPages) setPage(totalPages - 1)
  }, [page, totalPages, draggingKey])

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
    edgeProgress.value = withTiming(1, { duration: EDGE_DWELL_MS, easing: Easing.linear }, (fin) => {
      if (!fin) return
      arrowScale.value = withSequence(
        withTiming(1.5, { duration: 110, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 140, easing: Easing.in(Easing.quad) }, (f2) => {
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

  // Slide-in for a page change (swipe or dot tap).
  const slide = useSharedValue(0)
  const goToPage = (next: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, next))
    if (clamped === page) return
    slide.value = (clamped > page ? 1 : -1) * (landscape ? gridH : gridW)
    slide.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) })
    setPage(clamped)
  }

  const slideStyle = useAnimatedStyle(() => ({
    transform: [landscape ? { translateY: slide.value } : { translateX: slide.value }],
  }))
  const edgeFillStyle = useAnimatedStyle(() => ({ opacity: edgeProgress.value }))
  const arrowStyle = useAnimatedStyle(() => ({ transform: [{ scale: arrowScale.value }] }))

  // View mode: a swipe along the paging axis flips pages. Plain-JS callback (sets state) on the JS thread.
  const swipeBase = Gesture.Pan().enabled(!editing).runOnJS(true)
  const swipe = (landscape ? swipeBase.activeOffsetY([-20, 20]) : swipeBase.activeOffsetX([-20, 20])).onEnd((e) => {
    const main = landscape ? e.translationY : e.translationX
    const cross = landscape ? e.translationX : e.translationY
    if (Math.abs(main) > 40 && Math.abs(main) > Math.abs(cross) * 1.3) goToPage(page + (main < 0 ? 1 : -1))
  })

  return {
    page,
    totalPages,
    pageBase,
    pageItems,
    goToPage,
    landscape,
    slideStyle,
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
