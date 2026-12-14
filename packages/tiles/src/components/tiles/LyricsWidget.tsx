import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Image, PixelRatio, Platform, Text, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { Icon } from '@lazarus-ui/native'
import type { Theme } from '@lazarus-ui/native'
import { Tile } from '@lazarus-ui/native'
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
  /** Text size against the footprint's own: small / medium (default) / large. */
  size?: 's' | 'm' | 'l'
  /** Line alignment (default left, like Spotify). */
  align?: 'left' | 'center'
  /** Focus: only this many lines either side of the current one stay readable; the rest fade. Unset = all. */
  around?: number
}

const SIZE_SCALE = { s: 0.82, m: 1, l: 1.2 } as const

// Spotify's lyrics face is its own Spotify Mix; Figtree is the closest open grotesk. On the web, Onest covers what
// Figtree lacks (Cyrillic); Android falls back per glyph by itself.
export const LYRIC_FONT = Platform.OS === 'web' ? 'Figtree_800ExtraBold, Onest_800ExtraBold' : 'Figtree_800ExtraBold'
const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const
// Where the current line sits: a third of the way down, so most of what's visible is what comes next.
const ANCHOR = 0.3
const RUBBER = 0.3 // dragging past the first / last line moves the text this fraction of the finger
const NATIVE = Platform.OS !== 'web'
// The same wash everywhere: σ ≈ 12 % of the cover. The web blurs the image as DRAWN (CSS blur, ~344px wide → 40);
// native blurs the SOURCE bitmap (the plugin's 64px art) in device pixels — 40dp there is ~120px on a 64px image,
// past Android's 25px box-blur cap. ~9px on the 64px source matches.
const BLUR = NATIVE ? 9 / PixelRatio.get() : 40

/**
 * Spotify "Lyrics" tile (read-only, synced), drawn like Spotify's own: every line the same bold size, sung lines
 * dimmed, the current one bright, the rest still readable — and as many lines as fit, wrapping. When the line
 * changes the text scrolls up to it (an eased slide, not a jump). With `art` the card takes the song's colours.
 */
export function LyricsWidget({ t, box, track, artist, lines, idx, loading, art, size, align, around }: LyricsProps) {
  const cw = Math.round((box.width + 16) / 90)
  const ch = Math.round((box.height + 16) / 90)
  // Narrow columns (2×3, 2×4, 3×4) read best a size down: more words per line.
  const fs = Math.round((cw >= 4 && ch >= 3 ? 23 : cw >= 3 ? 20 : 17) * SIZE_SCALE[size ?? 'm'])
  const pad = cw >= 3 ? 18 : 14

  // Line tops in the column, kept across songs: onLayout only fires when a line actually moves, and on native it
  // can land before the effects run — wiping them would leave nothing to scroll to.
  const ys = useRef<number[]>([])
  const colH = useRef(0)
  const shift = useRef(new Animated.Value(0)).current
  const at = useRef(0) // where `shift` is headed (or sits)
  const [laidOut, setLaidOut] = useState(0)
  const first = useRef(true)
  const seenTrack = useRef(track)
  if (seenTrack.current !== track) {
    seenTrack.current = track
    first.current = true // a new song jumps to its line instead of gliding there
  }
  // A finger scrolled the text: hold it there, then drift back to the current line.
  const held = useRef(false)
  const resume = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(resume.current), [])

  const moveTo = (to: number, ms: number) => {
    at.current = to
    Animated.timing(shift, {
      toValue: to,
      duration: ms,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start()
  }
  // Scroll so the current line's top sits at ANCHOR of the tile — glide on a line change, jump on the first paint.
  const follow = () => {
    const y = ys.current[idx]
    if (y == null || held.current) return
    const to = Math.min(0, box.height * ANCHOR - y) // y is measured in the padded column
    if (first.current) {
      first.current = false
      at.current = to
      shift.setValue(to)
    } else moveTo(to, 480)
  }
  const latest = useRef(follow)
  latest.current = follow // the resume timer follows the line current THEN, not when it was set
  useEffect(follow, [idx, laidOut, box.height, track]) // follow reads the latest idx / layout itself

  // Drag the text up and down (claims the finger past 8px in any direction, before the dashboard pager's 12px,
  // so touching the lyrics never flips the page); a flick coasts; 3 s after letting go it follows the song again.
  const start = useRef(0)
  const lowest = () => Math.min(0, box.height - colH.current - pad)
  const release = (vy: number) => {
    moveTo(Math.max(lowest(), Math.min(0, at.current + vy * 0.2)), 420)
    clearTimeout(resume.current)
    resume.current = setTimeout(() => {
      held.current = false
      latest.current()
    }, 3000)
  }
  const drag = Gesture.Pan()
    .minDistance(8)
    .runOnJS(true)
    .onStart(() => {
      held.current = true
      clearTimeout(resume.current)
      start.current = at.current
      shift.stopAnimation((v) => {
        start.current = v // grab it where it is mid-glide
      })
    })
    .onUpdate((e) => {
      const y = start.current + e.translationY
      const min = lowest()
      at.current = y > 0 ? y * RUBBER : y < min ? min + (y - min) * RUBBER : y
      shift.setValue(at.current)
    })
    .onEnd((e) => release(e.velocityY))
    .onFinalize((_e, ok) => {
      if (!ok && held.current) release(0)
    })

  const onArt = !!art
  const now = onArt ? '#fff' : t.on
  const sung = onArt ? 'rgba(255,255,255,0.5)' : t.onVar
  const next = onArt ? 'rgba(255,255,255,0.78)' : t.onVar

  const background = onArt ? (
    <View style={FILL}>
      <Image source={{ uri: art }} blurRadius={BLUR} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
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
    <GestureDetector gesture={drag}>
      <Tile t={t} style={box}>
        {background}
        <Animated.View
          onLayout={(e) => {
            colH.current = e.nativeEvent.layout.height
          }}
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
                opacity: around !== undefined && Math.abs(i - idx) > around ? 0.22 : i < idx ? 0.85 : 1,
                textAlign: align === 'center' ? 'center' : 'left',
              }}
            >
              {line}
            </Text>
          ))}
        </Animated.View>
      </Tile>
    </GestureDetector>
  )
}
