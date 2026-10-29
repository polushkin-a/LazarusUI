import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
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
 * The user's playlists as a tap-to-play wall of covers. 2×2 and up lays out one cover per grid cell (the first
 * cols×rows playlists); 1×1 shows a single cover you swipe sideways through, tap to play. Presses are the
 * tile's own (the grid must not treat the whole tile as one tap target).
 */
export function PlaylistGrid({ t, box, items, onPick }: PlaylistGridProps) {
  const cw = Math.max(1, Math.round((box.width + 16) / 90))
  const ch = Math.max(1, Math.round((box.height + 16) / 90))
  const [at, setAt] = useState(0)

  if (!items.length) {
    return (
      <Tile t={t} style={box}>
        <View style={[FILL, { alignItems: 'center', justifyContent: 'center', padding: 10 }]}>
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: t.onVar, textAlign: 'center' }}>No playlists</Text>
        </View>
      </Tile>
    )
  }

  // ── 1×1: a swipeable cover ──
  if (cw === 1 && ch === 1) {
    const i = Math.min(at, items.length - 1)
    const step = (d: number) => setAt((i + d + items.length) % items.length)
    // Claims a sideways swipe before the page swipe does (it activates at 12px), and leaves taps alone.
    const swipe = Gesture.Pan()
      .activeOffsetX([-8, 8])
      .failOffsetY([-10, 10])
      .runOnJS(true)
      .onEnd((e) => {
        if (Math.abs(e.translationX) > 20) step(e.translationX < 0 ? 1 : -1)
      })
    return (
      <GestureDetector gesture={swipe}>
        <View style={box}>
          <Pressable onPress={() => onPick?.(i)} style={FILL}>
            <View style={{ borderRadius: 24, overflow: 'hidden', flex: 1 }}>
              <Cover t={t} item={items[i]} size={Math.min(box.width, box.height)} label={10.5} />
            </View>
          </Pressable>
          <View pointerEvents="none" style={{ position: 'absolute', top: 6, right: 8, flexDirection: 'row', gap: 3 }}>
            {items.length > 1 ? (
              <Text style={{ fontFamily: FONT.monoBold, fontSize: 10, color: '#fff', opacity: 0.85 }}>
                {i + 1}/{items.length}
              </Text>
            ) : null}
          </View>
        </View>
      </GestureDetector>
    )
  }

  // ── Grid: one cover per cell ──
  const size = Math.floor(
    Math.min((box.width - 2 * PAD - (cw - 1) * GAP) / cw, (box.height - 2 * PAD - (ch - 1) * GAP) / ch),
  )
  const shown = items.slice(0, cw * ch)
  return (
    <Tile t={t} style={box}>
      <View
        style={[FILL, { padding: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: GAP, alignContent: 'flex-start' }]}
      >
        {shown.map((item, i) => (
          <Pressable key={`${i}:${item.title}`} onPress={() => onPick?.(i)}>
            <Cover t={t} item={item} size={size} label={size > 90 ? 12 : 10.5} />
          </Pressable>
        ))}
      </View>
    </Tile>
  )
}
