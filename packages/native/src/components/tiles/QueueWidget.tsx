import { type ReactNode, useEffect, useRef } from 'react'
import { Animated, Easing, Image, Platform, Text, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Art, Equalizer } from './nowPlayingParts'

export interface QueueItem {
  title: string
  artist?: string
  /** Cover image uri; the gradient placeholder without one. */
  cover?: string
}

export interface QueueProps {
  t: Theme
  box: WidgetBox
  /** What plays next, in order. */
  items: QueueItem[]
  /** The song playing now — first, marked. */
  now?: QueueItem
  /** Whether `now` is playing (its equalizer moves) or paused. */
  playing?: boolean
  /** Still fetching — reads "Loading…" instead of "Queue is empty". */
  loading?: boolean
}

const PAD = 12
const GAP = 10
const HEAD = 24 // the "Queue" header row with its gap
const ROW = 42 // a list row's cover
const TEXT = 36 // a card's title + artist under its cover
const RUBBER = 0.3 // dragging past either end moves the list this fraction of the finger
const NATIVE = Platform.OS !== 'web'

function Cover({ t, uri, size, radius }: { t: Theme; uri?: string; size: number; radius: number }) {
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius }} />
  return <Art t={t} size={size} radius={radius} />
}

/**
 * Drag-to-scroll along one axis: the content follows the finger, rubber-bands past either end, coasts on a
 * flick. The pan claims the finger past 8px in any direction — before the dashboard pager (12px) — so touching the
 * list never flips the page. `reset` glides back to the start (a new song: the list starts at what's playing).
 */
function useDragScroll(horizontal: boolean, reset: unknown) {
  const off = useRef(new Animated.Value(0)).current
  const at = useRef(0)
  const start = useRef(0)
  const view = useRef(0)
  const content = useRef(0)
  const clamp = (x: number) => Math.max(Math.min(0, view.current - content.current), Math.min(0, x))
  const glide = (to: number) => {
    at.current = to
    Animated.timing(off, {
      toValue: to,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start()
  }
  useEffect(() => glide(0), [reset]) // only a new `reset` value scrolls back

  const gesture = Gesture.Pan()
    .minDistance(8)
    .runOnJS(true)
    .onStart(() => {
      start.current = at.current
      off.stopAnimation((v) => {
        start.current = v // grab it where it is mid-glide
      })
    })
    .onUpdate((e) => {
      const x = start.current + (horizontal ? e.translationX : e.translationY)
      const min = Math.min(0, view.current - content.current)
      at.current = x > 0 ? x * RUBBER : x < min ? min + (x - min) * RUBBER : x
      off.setValue(at.current)
    })
    .onEnd((e) => glide(clamp(at.current + (horizontal ? e.velocityX : e.velocityY) * 0.2)))
    .onFinalize((_e, ok) => {
      if (!ok) glide(clamp(at.current))
    })
  return {
    gesture,
    transform: [horizontal ? { translateX: off } : { translateY: off }],
    onView: (w: number, h: number) => {
      view.current = horizontal ? w : h
    },
    onContent: (w: number, h: number) => {
      content.current = horizontal ? w : h
    },
  }
}

/**
 * Spotify "Queue": the song playing now — first, on the primary container with a moving equalizer — then what
 * plays next, each with its cover, title and artist. Standing (and up to nearly square, 4×3) it's a list; lying
 * down (4×2, 8×4) a strip of covers with the name under each. Either scrolls under a finger. Read-only (the Web
 * API can't jump to a queued song). Smaller than 2×2 it's just the next song's name.
 */
export function QueueWidget({ t, box, items, now, playing, loading }: QueueProps) {
  const cw = Math.round((box.width + 16) / 90)
  const ch = Math.round((box.height + 16) / 90)
  const strip = cw >= 2 * ch
  const scroll = useDragScroll(strip, now?.title)
  const all = now ? [now, ...items] : items

  if (!all.length || cw < 2 || ch < 2) {
    const next = items[0] ?? now
    return (
      <Tile t={t} style={box}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10 }}>
          <Icon name="queue_music" size={cw < 2 || ch < 2 ? 22 : 28} color={t.onVar} />
          <Text numberOfLines={2} style={{ fontSize: 12.5, fontWeight: '600', color: t.onVar, textAlign: 'center' }}>
            {next ? next.title : loading ? 'Loading…' : 'Queue is empty'}
          </Text>
        </View>
      </Tile>
    )
  }

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: HEAD - 8 }}>
      <Icon name="queue_music" size={16} color={t.onVar} />
      <Text style={{ fontSize: 12, fontWeight: '600', color: t.onVar }}>Queue</Text>
    </View>
  )
  const isNow = (i: number) => !!now && i === 0
  const body = (children: ReactNode) => (
    <Tile t={t} style={box}>
      <View style={{ flex: 1, padding: PAD, paddingHorizontal: strip ? PAD : PAD - 6, gap: 8 }}>
        <View style={{ paddingHorizontal: strip ? 0 : 6 }}>{header}</View>
        <GestureDetector gesture={scroll.gesture}>
          <View
            style={{ flex: 1, overflow: 'hidden' }}
            onLayout={(e) => scroll.onView(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}
          >
            <Animated.View
              onLayout={(e) => scroll.onContent(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                ...(strip ? { bottom: 0 } : { right: 0 }),
                flexDirection: strip ? 'row' : 'column',
                gap: GAP,
                transform: scroll.transform,
              }}
            >
              {children}
            </Animated.View>
          </View>
        </GestureDetector>
      </View>
    </Tile>
  )

  // ── Lying down: a strip of covers, sized so a whole number of them fills the width ──
  if (strip) {
    const tall = box.height - 2 * PAD - HEAD - TEXT
    const avail = box.width - 2 * PAD
    const fit = Math.max(1, Math.round((avail + GAP) / (tall + GAP)))
    const size = Math.floor(Math.min(tall, (avail - (fit - 1) * GAP) / fit))
    return body(
      all.map((it, i) => (
        <View key={`${i}:${it.title}`} style={{ width: size }}>
          <View>
            <Cover t={t} uri={it.cover} size={size} radius={12} />
            {isNow(i) ? (
              // The playing song: a primary ring round its cover and its equalizer on it.
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: size,
                  height: size,
                  borderRadius: 12,
                  borderWidth: 3,
                  borderColor: t.primary,
                  alignItems: 'flex-start',
                  justifyContent: 'flex-end',
                  padding: 6,
                }}
              >
                {playing ? <Equalizer color={t.primary} /> : null}
              </View>
            ) : null}
          </View>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FONT.uiBold,
              fontSize: 13,
              fontWeight: '700',
              color: isNow(i) ? t.primary : t.on,
              marginTop: 5,
            }}
          >
            {it.title}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 11.5, color: t.onVar }}>
            {it.artist ?? ''}
          </Text>
        </View>
      )),
    )
  }

  // ── Standing: a list ──
  return body(
    all.map((it, i) => (
      <View
        key={`${i}:${it.title}`}
        style={[
          { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 },
          // The playing song sits on the primary container, the list's other rows on the tile.
          isNow(i) && { backgroundColor: t.pc, borderRadius: 12, paddingVertical: 6 },
        ]}
      >
        <Cover t={t} uri={it.cover} size={ROW} radius={8} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={{ fontFamily: FONT.uiBold, fontSize: 14, fontWeight: '700', color: isNow(i) ? t.onPc : t.on }}
          >
            {it.title}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: isNow(i) ? t.onPc : t.onVar }}>
            {it.artist ?? ''}
          </Text>
        </View>
        {isNow(i) && playing ? <Equalizer color={t.onPc} /> : null}
      </View>
    )),
  )
}
