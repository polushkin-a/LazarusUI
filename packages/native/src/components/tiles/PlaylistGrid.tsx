import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Image, Platform, Pressable, Text, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Art } from './nowPlayingParts'

export interface PlaylistItem {
  title: string
  /** Cover image uri; the gradient placeholder without one. */
  cover?: string
}

export interface PlaylistGridProps {
  t: Theme
  box: WidgetBox
  items: PlaylistItem[]
  /** A cover was pressed — start that playlist. */
  onPick?: (index: number) => void
}

const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const
const GAP = 8
const PAD = 10
const DOTS = 14
// The dashboard pager's feel (grid/usePager): settle, rubber band past the ends, flick speed.
const SETTLE_MS = 280
const RUBBER = 0.3
const FLICK = 500

const glide = (offset: Animated.Value, x: number) =>
  Animated.timing(offset, {
    toValue: x,
    duration: SETTLE_MS,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: Platform.OS !== 'web',
  }).start()

/**
 * The wall's pages on a strip, one tile-width apart, paged like the dashboard: the strip follows the finger,
 * rubber-bands past the first/last page and settles on release — a flick or 30 % of the tile turns the page. The
 * pan claims the finger past 8px in ANY direction, before the dashboard's pager does (12px, sideways in portrait,
 * vertically in landscape), so touching the wall never scrolls the dashboard; taps stay with the covers.
 */
function useStrip(pages: number, width: number) {
  const [at, setAt] = useState(0)
  const pg = Math.min(at, pages - 1)
  const offset = useRef(new Animated.Value(0)).current
  const start = useRef(0)
  useEffect(() => glide(offset, -pg * width), [offset, pg, width])

  const last = pages - 1
  const gesture = Gesture.Pan()
    .minDistance(8)
    .runOnJS(true)
    .onStart(() => {
      start.current = -pg * width
      offset.stopAnimation((v) => {
        start.current = v
      })
    })
    .onUpdate((e) => {
      const x = start.current + e.translationX
      const min = -last * width
      offset.setValue(x > 0 ? x * RUBBER : x < min ? min + (x - min) * RUBBER : x)
    })
    .onEnd((e) => {
      const from = Math.round(-start.current / width)
      const d = e.translationX
      const dir = d < -width * 0.3 || e.velocityX < -FLICK ? 1 : d > width * 0.3 || e.velocityX > FLICK ? -1 : 0
      const to = Math.max(0, Math.min(last, from + dir))
      if (to === pg) glide(offset, -to * width)
      else setAt(to)
    })
    .onFinalize((_e, ok) => {
      if (!ok) glide(offset, -pg * width) // the grid's long-press drag took the finger
    })
  return { pg, setAt, offset, gesture }
}

/** One cover: art filling the cell, the name over a bottom scrim. */
function Cover({ t, item, size, label }: { t: Theme; item: PlaylistItem; size: number; label: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: 14, overflow: 'hidden' }}>
      {item.cover ? (
        <Image source={{ uri: item.cover }} resizeMode="cover" style={{ width: size, height: size }} />
      ) : (
        <Art t={t} size={size} radius={0} />
      )}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 6,
          paddingTop: 10,
          paddingBottom: 5,
          backgroundColor: 'rgba(0,0,0,0.45)',
        }}
      >
        <Text numberOfLines={1} style={{ fontFamily: FONT.uiBold, fontSize: label, fontWeight: '700', color: '#fff' }}>
          {item.title}
        </Text>
      </View>
    </View>
  )
}

/**
 * The user's playlists as a tap-to-play wall of covers. 2×2 and up lays out one cover per grid cell (4×4 and up
 * one per 2×2 cells), in pages you swipe through (or click the dots); 1×1 is one cover per page. Presses are the
 * tile's own (the grid must not treat the whole tile as one tap target).
 */
export function PlaylistGrid({ t, box, items, onPick }: PlaylistGridProps) {
  const cw = Math.max(1, Math.round((box.width + 16) / 90))
  const ch = Math.max(1, Math.round((box.height + 16) / 90))
  const one = cw === 1 && ch === 1
  // One cover per cell, or per 2×2 cells once the tile fits at least 2×2 such covers.
  const span = cw >= 4 && ch >= 4 ? 2 : 1
  const cols = one ? 1 : Math.floor(cw / span)
  const rows = one ? 1 : Math.floor(ch / span)
  const per = cols * rows
  const pages = Math.max(1, Math.ceil(items.length / per))
  const { pg, setAt, offset, gesture } = useStrip(pages, box.width)

  if (!items.length) {
    return (
      <Tile t={t} style={box}>
        <View style={[FILL, { alignItems: 'center', justifyContent: 'center', padding: 10 }]}>
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: t.onVar, textAlign: 'center' }}>No playlists</Text>
        </View>
      </Tile>
    )
  }

  // Only the current page and its neighbours draw; the rest hold their place on the strip.
  const strip = (render: (p: number) => ReactNode) => (
    <Animated.View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: pages * box.width,
        height: box.height,
        flexDirection: 'row',
        transform: [{ translateX: offset }],
      }}
    >
      {Array.from({ length: pages }, (_, p) => (
        <View key={p} style={{ width: box.width, height: box.height }}>
          {Math.abs(p - pg) <= 1 ? render(p) : null}
        </View>
      ))}
    </Animated.View>
  )

  // ── 1×1: one cover per page ──
  if (one) {
    const size = Math.min(box.width, box.height)
    return (
      <GestureDetector gesture={gesture}>
        <View style={[box, { borderRadius: 24, overflow: 'hidden' }]}>
          {strip((p) => (
            <Pressable onPress={() => onPick?.(p)} style={FILL}>
              <Cover t={t} item={items[p]} size={size} label={10.5} />
            </Pressable>
          ))}
          {items.length > 1 ? (
            <Text
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 6,
                right: 8,
                fontFamily: FONT.monoBold,
                fontSize: 10,
                color: '#fff',
                opacity: 0.85,
              }}
            >
              {pg + 1}/{items.length}
            </Text>
          ) : null}
        </View>
      </GestureDetector>
    )
  }

  // ── Grid ──
  const dots = pages > 1 ? DOTS : 0
  const size = Math.floor(
    Math.min((box.width - 2 * PAD - (cols - 1) * GAP) / cols, (box.height - 2 * PAD - dots - (rows - 1) * GAP) / rows),
  )
  // The covers' block is centred: the px the whole-pixel cover size leaves over split evenly on both sides (floored,
  // so the row never comes up a hair short and wraps).
  const padX = Math.floor((box.width - cols * size - (cols - 1) * GAP) / 2)
  const padY = Math.floor((box.height - dots - rows * size - (rows - 1) * GAP) / 2)
  return (
    <GestureDetector gesture={gesture}>
      <Tile t={t} style={box}>
        {strip((p) => (
          <View
            style={[
              FILL,
              {
                paddingHorizontal: padX,
                paddingTop: padY,
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: GAP,
                alignContent: 'flex-start',
              },
            ]}
          >
            {items.slice(p * per, (p + 1) * per).map((item, i) => (
              <Pressable key={`${p * per + i}:${item.title}`} onPress={() => onPick?.(p * per + i)}>
                <Cover t={t} item={item} size={size} label={size > 160 ? 14 : size > 90 ? 12 : 10.5} />
              </Pressable>
            ))}
          </View>
        ))}
        {pages > 1 ? (
          // Page dots — tells the wall scrolls, and a click target on the PC (no swipe with a mouse).
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 4, height: DOTS, flexDirection: 'row' }}>
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 2 }}>
              {Array.from({ length: pages }, (_, p) => (
                <Pressable key={p} onPress={() => setAt(p)} hitSlop={4} style={{ padding: 3 }}>
                  <View
                    style={{
                      width: p === pg ? 14 : 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: p === pg ? t.primary : t.outline,
                    }}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </Tile>
    </GestureDetector>
  )
}
