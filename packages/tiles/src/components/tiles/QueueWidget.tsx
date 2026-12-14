import { gapFor } from '@lazarus-ui/core'
import { LinearGradient } from 'expo-linear-gradient'
import { type ReactNode, useEffect, useState } from 'react'
import { Animated, Pressable, Text, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { Tile, useTileSurface } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { Art, Msg, NowState, Skel } from './spotifyParts'
import { Spinner, useDragScroll, useWheel } from './wallParts'

export interface QueueItem {
  title: string
  artist?: string
  /** Cover image uri; a gradient from the name without one. */
  cover?: string
}

export interface QueueProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the footprint (next song / list / strip) is read back from the box at it. */
  cell?: number
  /** What plays next, in order (up to 20 are drawn). */
  items: QueueItem[]
  /** The song playing now — first, on its own card. None → "Nothing playing". */
  now?: QueueItem
  /** `now` is playing (equaliser) or paused (pause glyph, cover at 50%). */
  playing?: boolean
  /** Still fetching — skeletons. */
  loading?: boolean
  /** A queued song was tapped (its index in `items`) — jump to it. The song spins until `now` changes. */
  onPick?: (index: number) => void
  /** How many queued songs to show (1–20, default 20). */
  max?: number
  /** The standing list without the small covers (the strip lying down is covers by nature). */
  noCovers?: boolean
}

const ROW = 48
const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const
const seed = (s: QueueItem) => s.artist + s.title

/**
 * Spotify "Queue" (canon "Block - Spotify Playlists - Queue"): the song playing now on a tonal --s2 card, then
 * "Up next" with its count and the next songs. Standing it's a list (numbered from 3 cells wide); lying down
 * (w ≥ 2h) a strip of covers; below 2×2 just the next song. The list scrolls under a finger (or the PC wheel); the
 * edge it can still scroll towards fades, so a cut row peeks. Tapping a queued song jumps to it (`onPick`) — the
 * one departure from canon, which drew the queue read-only.
 */
export function QueueWidget({
  t,
  box,
  cell = 74,
  items,
  now,
  playing,
  loading,
  onPick,
  max: howMany = 20,
  noCovers,
}: QueueProps) {
  const g = gapFor(cell)
  const cells = (px: number) => Math.max(1, Math.round((px + g) / (cell + g)))
  const cw = cells(box.width)
  const ch = cells(box.height)
  const H = box.height
  const roomy = box.width >= 250 // numbered rows and the bigger now card (canon queueB)
  const compact = cw < 2 || ch < 2
  const strip = !compact && cw >= 2 * ch
  const next = items.slice(0, Math.max(1, Math.min(20, howMany)))
  const ready = !loading
  const empty = ready && !next.length
  // Geometry (canon): the list's rows, the strip's covers.
  const p = 12
  const sc = Math.max(24, H - 2 * p - 22 - (H >= 300 ? 44 : 34))
  const sg = H >= 300 ? 16 : 12
  const [vp, setVp] = useState(0)
  const max = Math.max(0, strip ? next.length * (sc + sg) - sg + p - vp : next.length * ROW + 10 - vp)
  const scroll = useDragScroll(strip, ready ? max : 0, now?.title)
  const wheelRef = useWheel(scroll.wheel, 0)
  const surface = useTileSurface(t)
  // The tapped song spins until the song playing changes (or 8 s pass).
  const [pending, setPending] = useState<number | null>(null)
  useEffect(() => setPending(null), [now?.title]) // a new song is the signal
  useEffect(() => {
    if (pending == null) return
    const tm = setTimeout(() => setPending(null), 8000)
    return () => clearTimeout(tm)
  }, [pending])
  const pick = (i: number) =>
    onPick && ready
      ? () => {
          setPending(i)
          onPick(i)
        }
      : undefined
  const spin = (i: number, size: number) => (pending === i ? <Spinner color={t.primary} size={size} /> : null)

  if (!now && ready)
    return (
      <Tile t={t} style={box}>
        <Msg t={t} cw={cw} ch={ch} icon="music_off" title="Nothing playing" sub="Start Spotify on your PC" />
      </Tile>
    )

  // ── Below 2×2: the next song only ──
  if (compact) {
    const n0 = next[0]
    const wide = cw >= 2
    return (
      <Tile t={t} style={box}>
        <Pressable
          onPress={n0 ? pick(0) : undefined}
          accessibilityRole="button"
          style={({ pressed }) => [
            FILL,
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: wide ? 'flex-start' : 'center',
              gap: 10,
              ...(wide ? { paddingLeft: 10, paddingRight: 12 } : { paddingHorizontal: 11, paddingVertical: 10 }),
            },
            pressed && n0 ? { backgroundColor: t.s2 } : null,
          ]}
        >
          {n0 && wide ? <Art uri={n0.cover} seed={seed(n0)} size={48} radius={10} /> : null}
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text
              style={{ fontFamily: FONT.uiBold, fontSize: 11, fontWeight: '700', letterSpacing: 0.77, color: t.onVar }}
            >
              {cw === 1 ? 'NEXT' : 'UP NEXT'}
            </Text>
            {loading ? (
              <Skel t={t} style={{ width: '80%', height: 12, borderRadius: 6, marginTop: 3 }} />
            ) : (
              <Text
                numberOfLines={wide ? 1 : ch > 1 ? 4 : 2}
                style={{
                  fontFamily: FONT.uiBold,
                  fontSize: wide ? 15 : 13,
                  fontWeight: '700',
                  lineHeight: wide ? 18 : 16,
                  color: t.on,
                }}
              >
                {n0 ? n0.title : 'Nothing queued'}
              </Text>
            )}
            {n0 && ready && (wide || ch > 1) ? (
              <Text numberOfLines={1} style={{ fontSize: 12, color: t.onVar }}>
                {n0.artist ?? ''}
              </Text>
            ) : null}
          </View>
          {wide ? spin(0, 16) : null}
        </Pressable>
      </Tile>
    )
  }

  const count = ready ? (
    <Text style={{ fontFamily: FONT.monoBold, fontSize: 12, fontWeight: '700', color: t.onVar }}>{next.length}</Text>
  ) : null
  const upNext = (
    <Text style={{ fontFamily: FONT.uiBold, fontSize: 12.5, fontWeight: '700', color: t.onVar }}>Up next</Text>
  )
  const emptyNote = (
    <>
      <Icon name="queue_music" size={26} color={t.onVar} />
      <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.on }}>Queue is empty</Text>
      <Text style={{ fontSize: 12, color: t.onVar, textAlign: 'center', maxWidth: 200 }}>
        Add songs in Spotify on your PC
      </Text>
    </>
  )
  // The scroll viewport: drag / wheel, and a fade on each edge it can still scroll towards.
  const viewport = (children: ReactNode, style: object) => (
    <GestureDetector gesture={scroll.gesture}>
      <View
        ref={wheelRef}
        onLayout={(e) => setVp(strip ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}
        style={[{ flex: 1, minHeight: 0, overflow: 'hidden' }, style]}
      >
        <Animated.View
          style={{
            flexDirection: strip ? 'row' : 'column',
            gap: strip ? sg : 0,
            transform: [strip ? { translateX: scroll.off } : { translateY: scroll.off }],
          }}
        >
          {children}
        </Animated.View>
        {scroll.fade.start ? <Fade surface={surface} edge="start" strip={strip} size={22} /> : null}
        {scroll.fade.end ? <Fade surface={surface} edge="end" strip={strip} size={30} /> : null}
      </View>
    </GestureDetector>
  )
  const nowOp = playing ? 1 : 0.5

  // ── Standing: a list ──
  if (!strip) {
    const nc = roomy ? 56 : 44
    return (
      <Tile t={t} style={box}>
        <View style={[FILL, { paddingTop: p, paddingHorizontal: p }]}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              padding: 8,
              borderRadius: 16,
              backgroundColor: t.s2,
            }}
          >
            {ready && now ? (
              <>
                <Art uri={now.cover} seed={seed(now)} size={nc} radius={10} opacity={nowOp} />
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <NowState t={t} playing={!!playing} />
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: FONT.uiBold,
                      fontSize: roomy ? 16 : 14,
                      fontWeight: '700',
                      letterSpacing: -0.3,
                      marginTop: 2,
                      color: t.on,
                    }}
                  >
                    {now.title}
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 12.5, color: t.onVar }}>
                    {now.artist ?? ''}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <Skel t={t} style={{ width: nc, height: nc, borderRadius: 10 }} />
                <View style={{ flex: 1, gap: 7 }}>
                  <Skel t={t} delay={100} style={{ width: '40%', height: 10, borderRadius: 5 }} />
                  <Skel t={t} delay={200} style={{ width: '78%', height: 12, borderRadius: 6 }} />
                </View>
              </>
            )}
          </View>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 12,
              height: 18,
              paddingHorizontal: 4,
            }}
          >
            {upNext}
            {count}
          </View>
          {empty ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: 12 }}>
              {emptyNote}
            </View>
          ) : (
            viewport(
              loading
                ? [0, 1, 2, 3, 4].map((i) => (
                    <View
                      key={i}
                      style={{ height: ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}
                    >
                      <Skel t={t} delay={i * 120} style={{ width: 36, height: 36, borderRadius: 8 }} />
                      <View style={{ flex: 1, gap: 6 }}>
                        <Skel t={t} delay={i * 120} style={{ width: '70%', height: 11, borderRadius: 6 }} />
                        <Skel t={t} delay={i * 120} style={{ width: '42%', height: 9, borderRadius: 5 }} />
                      </View>
                    </View>
                  ))
                : next.map((s, i) => (
                    <Pressable
                      key={`${i}:${s.title}`}
                      onPress={pick(i)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
                        pressed || pending === i ? { backgroundColor: t.s2, borderRadius: 12 } : null,
                      ]}
                    >
                      {roomy ? (
                        <Text
                          style={{
                            width: 18,
                            textAlign: 'right',
                            fontFamily: FONT.monoBold,
                            fontSize: 11.5,
                            fontWeight: '600',
                            color: t.onVar,
                          }}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </Text>
                      ) : null}
                      {noCovers ? null : <Art uri={s.cover} seed={seed(s)} size={36} radius={8} />}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          numberOfLines={1}
                          style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '600', color: t.on }}
                        >
                          {s.title}
                        </Text>
                        <Text numberOfLines={1} style={{ fontSize: 12, color: t.onVar }}>
                          {s.artist ?? ''}
                        </Text>
                      </View>
                      {spin(i, 16)}
                    </Pressable>
                  )),
              { marginTop: 6 },
            )
          )}
        </View>
      </Tile>
    )
  }

  // ── Lying down: a strip ──
  const stfs = H >= 300 ? 16 : 13
  const safs = H >= 300 ? 13.5 : 11.5
  const scr = sc >= 150 ? 18 : 12
  const card = (s: QueueItem, op = 1) => (
    <>
      <Art uri={s.cover} seed={seed(s)} size={sc} radius={scr} opacity={op} />
      <Text
        numberOfLines={1}
        style={{ fontFamily: FONT.uiBold, fontSize: stfs, fontWeight: '600', marginTop: 7, color: t.on }}
      >
        {s.title}
      </Text>
      <Text numberOfLines={1} style={{ fontSize: safs, color: t.onVar }}>
        {s.artist ?? ''}
      </Text>
    </>
  )
  return (
    <Tile t={t} style={box}>
      <View
        style={{
          position: 'absolute',
          left: 6,
          top: 6,
          bottom: 6,
          width: sc + 14,
          borderRadius: 18,
          backgroundColor: t.s2,
        }}
      />
      <View style={{ position: 'absolute', left: p, top: p, width: sc }}>
        <View style={{ height: 22 }}>{ready ? <NowState t={t} playing={!!playing} /> : null}</View>
        {ready && now ? card(now, nowOp) : <Skel t={t} style={{ width: sc, height: sc, borderRadius: scr }} />}
      </View>
      <View style={{ position: 'absolute', left: p + sc + 26, right: 0, top: p, bottom: 0 }}>
        <View style={{ height: 22, flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          {upNext}
          {count}
        </View>
        {empty ? (
          <View
            style={{
              flex: 1,
              marginRight: 12,
              marginBottom: 12,
              borderRadius: 16,
              borderWidth: 1.5,
              borderColor: t.outline,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            {emptyNote}
          </View>
        ) : (
          viewport(
            loading
              ? [0, 1, 2, 3, 4].map((i) => (
                  <Skel key={i} t={t} delay={i * 120} style={{ width: sc, height: sc, borderRadius: scr }} />
                ))
              : next.map((s, i) => (
                  <Pressable
                    key={`${i}:${s.title}`}
                    onPress={pick(i)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({ width: sc, opacity: pressed ? 0.7 : 1 })}
                  >
                    {card(s)}
                    {pending === i ? (
                      <View
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: sc,
                          height: sc,
                          borderRadius: scr,
                          backgroundColor: t.scrim,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {spin(i, Math.round(sc * 0.2))}
                      </View>
                    ) : null}
                  </Pressable>
                )),
            {},
          )
        )}
      </View>
    </Tile>
  )
}

/** The fade on a scroll edge: the tile's surface melting into the rows. */
function Fade({
  surface,
  edge,
  strip,
  size,
}: {
  surface: string
  edge: 'start' | 'end'
  strip: boolean
  size: number
}) {
  const clear = `${surface}00`
  const colors: [string, string] = edge === 'start' ? [surface, clear] : [clear, surface]
  return (
    <LinearGradient
      pointerEvents="none"
      colors={colors}
      start={strip ? { x: 0, y: 0 } : { x: 0, y: 0 }}
      end={strip ? { x: 1, y: 0 } : { x: 0, y: 1 }}
      style={{
        position: 'absolute',
        ...(strip
          ? { top: 0, bottom: 0, width: size, ...(edge === 'start' ? { left: 0 } : { right: 0 }) }
          : { left: 0, right: 0, height: size, ...(edge === 'start' ? { top: 0 } : { bottom: 0 }) }),
      }}
    />
  )
}
