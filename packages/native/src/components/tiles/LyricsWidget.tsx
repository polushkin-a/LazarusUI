import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Image, Platform, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import type { Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'

export interface LyricsProps {
  t: Theme
  box: WidgetBox
  track: string
  artist: string
  /** All lyric lines; empty → the "no lyrics" state. */
  lines: string[]
  /** Index of the current line. */
  idx: number
  /** The text is still being fetched — reads "Loading lyrics…" instead of "No lyrics". */
  loading?: boolean
  /** Album art uri: drawn blurred behind the text as the song's colours (Spotify's lyrics card). */
  art?: string
}

// Spotify's lyrics face is its own Spotify Mix; Figtree is the closest open grotesk. On the web, Onest covers what
// Figtree lacks (Cyrillic); Android falls back per glyph by itself.
export const LYRIC_FONT = Platform.OS === 'web' ? 'Figtree_800ExtraBold, Onest_800ExtraBold' : 'Figtree_800ExtraBold'
const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const
// Where the current line sits: a third of the way down, so most of what's visible is what comes next.
const ANCHOR = 0.3

/**
 * Spotify "Lyrics" tile (read-only, synced), drawn like Spotify's own: every line the same bold size, sung lines
 * dimmed, the current one bright, the rest still readable — and as many lines as fit, wrapping. When the line
 * changes the text scrolls up to it (an eased slide, not a jump). With `art` the card takes the song's colours.
 */
export function LyricsWidget({ t, box, track, artist, lines, idx, loading, art }: LyricsProps) {
  const cw = Math.round((box.width + 16) / 90)
  const ch = Math.round((box.height + 16) / 90)
  const fs = cw >= 4 && ch >= 3 ? 23 : cw >= 4 ? 20 : 17
  const pad = cw >= 4 ? 18 : 14

  const ys = useRef<number[]>([])
  const shift = useRef(new Animated.Value(0)).current
  const [laidOut, setLaidOut] = useState(0)
  const first = useRef(true)

  // Scroll so the current line's top sits at ANCHOR of the tile — glide on a line change, jump on the first paint.
  useEffect(() => {
    const y = ys.current[idx]
    if (y == null) return
    const to = Math.min(0, box.height * ANCHOR - y) // y is measured in the padded column
    if (first.current) {
      shift.setValue(to)
      first.current = false
      return
    }
    Animated.timing(shift, {
      toValue: to,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [idx, laidOut, box.height, shift])
  // A new song starts at the top again.
  useEffect(() => {
    first.current = true
    ys.current = []
  }, [track])

  const onArt = !!art
  const now = onArt ? '#fff' : t.on
  const sung = onArt ? 'rgba(255,255,255,0.5)' : t.onVar
  const next = onArt ? 'rgba(255,255,255,0.78)' : t.onVar

  const background = onArt ? (
    <View style={FILL}>
      <Image source={{ uri: art }} blurRadius={40} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
      <View style={[FILL, { backgroundColor: 'rgba(0,0,0,0.38)' }]} />
    </View>
  ) : null

  if (!lines.length) {
    return (
      <Tile t={t} style={box}>
        {background}
        <View style={[FILL, { alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12 }]}>
          <Icon name="lyrics" size={28} color={onArt ? '#fff' : t.onVar} />
          <Text style={{ fontSize: 13, fontWeight: '600', color: onArt ? '#fff' : t.onVar, textAlign: 'center' }}>
            {loading ? 'Loading lyrics…' : 'No lyrics for this track'}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: onArt ? 'rgba(255,255,255,0.7)' : t.onVar }}>
            {track}
            {artist ? ` · ${artist}` : ''}
          </Text>
        </View>
      </Tile>
    )
  }

  return (
    <Tile t={t} style={box}>
      {background}
      <Animated.View
        style={{ paddingHorizontal: pad, paddingTop: pad, gap: fs * 0.45, transform: [{ translateY: shift }] }}
      >
        {lines.map((line, i) => (
          <Text
            key={i}
            onLayout={(e) => {
              ys.current[i] = e.nativeEvent.layout.y
              if (i === idx) setLaidOut((n) => n + 1)
            }}
            style={{
              fontFamily: LYRIC_FONT,
              fontSize: fs,
              fontWeight: '800',
              lineHeight: Math.round(fs * 1.18),
              letterSpacing: -0.02 * fs,
              color: i === idx ? now : i < idx ? sung : next,
              opacity: i < idx ? 0.85 : 1,
            }}
          >
            {line}
          </Text>
        ))}
      </Animated.View>
    </Tile>
  )
}
