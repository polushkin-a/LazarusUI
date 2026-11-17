import { coverWall, initials, wallDots, wallLayout, wallMosaic } from '@lazarus-ui/core'
import { LinearGradient } from 'expo-linear-gradient'
import { memo, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Image, Pressable, Text, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Equalizer } from './nowPlayingParts'
import { GenArt, Msg, NATIVE, Skel } from './spotifyParts'
import { LiveDot } from './steamParts'
import { Spinner, useWheel, useWallPager } from './wallParts'

export interface PlaylistItem {
  title: string
  /** Cover image uri; without one the cover is drawn (Liked Songs / DJ from tokens, the rest a gradient). */
  cover?: string
  /** Stable id — matched against `playingId` for the equaliser badge. */
  id?: string
  /** Liked Songs and DJ never have artwork: drawn from tokens. */
  special?: 'liked' | 'dj'
  /** A Steam game (the Library wall): its cover carries the Game markers — running, downloading, not installed. */
  game?: { running?: boolean; dl?: number; off?: boolean }
}

export interface PlaylistGridProps {
  t: Theme
  box: WidgetBox
  items: PlaylistItem[]
  /** 'auth' — the list needs the user's permission first: the whole tile is the "Show my playlists" button. */
  state?: 'ok' | 'auth' | 'loading' | 'empty'
  /** Mosaic view: covers of mixed size packed edge to edge (core `wallMosaic`) instead of the even grid. Tiles one
   * cell thick stay a grid. */
  mosaic?: boolean
  /** The playlist playing now (an item `id`) — it wears the equaliser badge. */
  playingId?: string
  /** A cover was pressed — start that playlist. */
  onPick?: (index: number) => void
  /** A cover was held (Steam Library: close the running game). Unset, a hold is just a press. */
  onHold?: (index: number) => void
  /** The "Show my playlists · Tap to allow" tile was pressed. */
  onAllow?: () => void
  /** What the wall shows, bottom-left on the dots' row (Steam Library: "Favorites"); the label from 4 cells wide. */
  source?: { icon: string; label: string }
  /** Cover height / width when covers aren't square (core `coverWall`): Steam capsules 1.5 (600×900), headers
   * 0.467 (460×215). */
  aspect?: number
  /** The empty state's message, when the wall isn't a Spotify one. */
  empty?: { icon: string; title: string; short: string; sub: string }
}

const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const
const cells = (px: number) => Math.max(1, Math.round((px + 16) / 90))
const clamp = (lo: number, hi: number, v: number) => Math.max(lo, Math.min(hi, v))
// A generated cover's glyph, by what the list is.
const glyphOf = (title: string) =>
  /Radio/.test(title)
    ? 'radio'
    : /^This Is/.test(title)
      ? 'person'
      : /Discover/.test(title)
        ? 'explore'
        : /Release Radar/.test(title)
          ? 'new_releases'
          : /Mix/.test(title)
            ? 'auto_awesome'
            : 'queue_music'

/** One cover's face: artwork, or Liked Songs / DJ from tokens, or a gradient with a glyph (and its name once the
 * cover is ≥ 90 px and has no label under it). */
function Face({ t, it, c, inside }: { t: Theme; it: PlaylistItem; c: number; inside: boolean }) {
  if (it.special === 'liked')
    return (
      <View style={[FILL, { backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' }]}>
        <Icon name="favorite" size={Math.round(c * 0.44)} color={t.onPrimary} />
      </View>
    )
  if (it.special === 'dj') {
    const fs = Math.round(c * 0.38)
    return (
      <View style={[FILL, { backgroundColor: t.tc, alignItems: 'center', justifyContent: 'center' }]}>
        <Text
          style={{
            fontFamily: FONT.monoBold,
            fontSize: fs,
            fontWeight: '800',
            letterSpacing: -0.08 * fs,
            color: t.tertiary,
          }}
        >
          DJ
        </Text>
      </View>
    )
  }
  if (it.game) return <GameFace t={t} it={it} c={c} inside={inside} />
  if (it.cover) return <Image source={{ uri: it.cover }} style={FILL} resizeMode="cover" />
  const cin = Math.max(7, Math.round(c * 0.08))
  const tfs = Math.max(11, Math.round(c * 0.12))
  const ink = '#fafaff'
  return (
    <View style={FILL}>
      <GenArt seed={it.title} corner="tr" />
      <View style={{ position: 'absolute', left: cin, top: cin }}>
        <Icon name={glyphOf(it.title)} size={Math.round(c * (inside ? 0.2 : 0.38))} color={ink} />
      </View>
      {inside ? (
        <Text
          numberOfLines={3}
          style={{
            position: 'absolute',
            left: cin,
            right: cin,
            bottom: cin,
            fontFamily: FONT.uiBold,
            fontSize: tfs,
            fontWeight: '800',
            lineHeight: Math.round(tfs * 1.05),
            letterSpacing: -0.035 * tfs,
            color: ink,
          }}
        >
          {it.title}
        </Text>
      ) : null}
    </View>
  )
}

/** A game cover (a square crop of its capsule, or its initials on the name gradient), the name over a scrim on
 * covers ≥ 90 px, and the Game markers: not installed (veiled, download corner), running (live pill), downloading
 * (bar). */
function GameFace({ t, it, c, inside }: { t: Theme; it: PlaylistItem; c: number; inside: boolean }) {
  const [failed, setFailed] = useState(false)
  const g = it.game ?? {}
  const cin = Math.max(7, Math.round(c * 0.08))
  const tfs = Math.max(11, Math.round(c * 0.12))
  const ink = '#f7f6fb'
  return (
    <View style={FILL}>
      {it.cover && !failed ? (
        <Image source={{ uri: it.cover }} style={FILL} resizeMode="cover" onError={() => setFailed(true)} />
      ) : (
        <View style={[FILL, { alignItems: 'center', justifyContent: 'center' }]}>
          <GenArt seed={it.title} corner="tr" />
          <Text style={{ fontFamily: FONT.uiBold, fontSize: Math.round(c * 0.38), fontWeight: '800', color: ink }}>
            {initials(it.title)}
          </Text>
        </View>
      )}
      {inside && (!it.cover || failed) ? (
        <>
          <LinearGradient
            colors={['rgba(14, 12, 22, 0)', 'rgba(14, 12, 22, 0.82)']}
            locations={[0.45, 1]}
            style={FILL}
          />
          <Text
            numberOfLines={2}
            style={{
              position: 'absolute',
              left: cin,
              right: cin,
              bottom: cin,
              fontFamily: FONT.uiBold,
              fontSize: tfs,
              fontWeight: '800',
              letterSpacing: -0.03 * tfs,
              lineHeight: Math.round(tfs * 1.05),
              color: ink,
            }}
          >
            {it.title}
          </Text>
        </>
      ) : null}
      {g.off ? (
        <>
          <View style={[FILL, { backgroundColor: t.s1, opacity: 0.55 }]} />
          <View
            style={{
              position: 'absolute',
              right: 6,
              top: 6,
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: t.s1,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="download" size={16} color={t.on} />
          </View>
        </>
      ) : null}
      {g.running ? (
        <View
          style={{
            position: 'absolute',
            left: 6,
            top: 6,
            height: 22,
            minWidth: 22,
            borderRadius: 11,
            backgroundColor: t.ok,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <LiveDot color={t.onStatus} size={7} />
        </View>
      ) : null}
      {g.dl !== undefined ? (
        <View
          style={{
            position: 'absolute',
            left: 6,
            right: 6,
            bottom: 6,
            height: 5,
            borderRadius: 3,
            backgroundColor: t.s1,
            overflow: 'hidden',
          }}
        >
          <View style={{ height: 5, width: `${g.dl}%`, borderRadius: 3, backgroundColor: t.primary }} />
        </View>
      ) : null}
    </View>
  )
}

/** A cover you can press: it sinks to .92 under a scrim with a play button; once released it spins until Spotify
 * says the list is playing. The playing list wears an equaliser badge. The press shows only after a beat
 * (`PRESS_DELAY`), so a finger that's starting a swipe never lights a cover up; memoised, so a press or a page
 * turn redraws one cover, not the wall. */
const PRESS_DELAY = 130
const CoverButton = memo(function CoverButton(p: {
  t: Theme
  it: PlaylistItem
  i: number
  c: number
  /** Cover height when it isn't square (Steam capsules / headers). */
  h?: number
  cr: number
  labH: number
  playing: boolean
  starting: boolean
  onPick: (i: number) => void
  onHold?: (i: number) => void
}) {
  const { t, it, cr, labH, playing, starting } = p
  const h = p.h ?? p.c
  // Sizes inside the cover (initials, play button) follow its short side.
  const c = Math.min(p.c, h)
  const [pressed, setPressed] = useState(false)
  const scale = useRef(new Animated.Value(1)).current
  const sink = (on: boolean) => {
    setPressed(on)
    Animated.spring(scale, { toValue: on ? 0.92 : 1, useNativeDriver: NATIVE, speed: 28, bounciness: 6 }).start()
  }
  const veil = pressed || starting
  const pbs = clamp(30, 52, Math.round(c * 0.36))
  return (
    <Pressable
      unstable_pressDelay={PRESS_DELAY}
      onPressIn={() => sink(true)}
      onPressOut={() => sink(false)}
      onPress={() => p.onPick(p.i)}
      // With a hold handler a long press is its own gesture — without one, Pressable fires onPress on release.
      onLongPress={p.onHold ? () => p.onHold?.(p.i) : undefined}
      accessibilityRole="button"
      accessibilityLabel={it.title}
      style={{ width: p.c, gap: 8 }}
    >
      <Animated.View
        style={{
          width: p.c,
          height: h,
          borderRadius: cr,
          overflow: 'hidden',
          backgroundColor: t.s2,
          transform: [{ scale }],
        }}
      >
        <Face t={t} it={it} c={c} inside={c >= 90 && labH === 0} />
        {playing && !starting ? (
          <View
            style={{
              position: 'absolute',
              right: 6,
              top: 6,
              height: 22,
              paddingHorizontal: 7,
              borderRadius: 11,
              backgroundColor: t.s1,
              justifyContent: 'center',
            }}
          >
            <Equalizer color={t.primary} />
          </View>
        ) : null}
        {veil ? (
          <View style={[FILL, { backgroundColor: t.scrim, alignItems: 'center', justifyContent: 'center' }]}>
            <View
              style={{
                width: pbs,
                height: pbs,
                borderRadius: pbs / 2,
                backgroundColor: t.s1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {starting ? (
                <Spinner color={t.primary} size={Math.round(pbs * 0.45)} />
              ) : (
                <Icon name="play_arrow" size={clamp(18, 30, Math.round(c * 0.22))} color={t.primary} />
              )}
            </View>
          </View>
        ) : null}
      </Animated.View>
      {labH > 0 ? (
        <Text numberOfLines={1} style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.on }}>
          {it.title}
        </Text>
      ) : null}
    </Pressable>
  )
})

/** "Show my playlists · Tap to allow": the whole tile on --pc is one button (it scales to .95 when pressed and
 * its icon squares off). */
function AllowTile({ t, box, onAllow }: { t: Theme; box: WidgetBox; onAllow?: () => void }) {
  const cw = cells(box.width)
  const ch = cells(box.height)
  const big = cw >= 4 && ch >= 4
  const tiny = cw < 2 || ch < 2
  const column = !tiny || cw === ch
  const aic = big ? 76 : tiny ? 34 : 52
  const scale = useRef(new Animated.Value(1)).current
  const [down, setDown] = useState(false)
  const press = (on: boolean) => {
    setDown(on)
    Animated.spring(scale, { toValue: on ? 0.95 : 1, useNativeDriver: NATIVE, speed: 28, bounciness: 6 }).start()
  }
  return (
    <Tile t={t} style={box} tint={t.pc} alert={false}>
      <Pressable
        onPressIn={() => press(true)}
        onPressOut={() => press(false)}
        onPress={onAllow}
        accessibilityRole="button"
        accessibilityLabel="Show my playlists"
        style={FILL}
      >
        <Animated.View
          style={[
            FILL,
            {
              padding: 12,
              flexDirection: column ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: big ? 14 : 8,
              transform: [{ scale }],
            },
          ]}
        >
          <View
            style={{
              width: aic,
              height: aic,
              borderRadius: down ? aic * 0.3 : aic / 2,
              backgroundColor: t.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="library_music" size={big ? 38 : tiny ? 19 : 27} color={t.onPrimary} />
          </View>
          <View style={{ gap: 2, alignItems: column ? 'center' : 'flex-start', minWidth: 0 }}>
            <Text
              style={{
                fontFamily: FONT.uiBold,
                fontSize: big ? 22 : tiny ? 12.5 : 15,
                fontWeight: '800',
                letterSpacing: -0.4,
                color: t.onPc,
                textAlign: column ? 'center' : 'left',
              }}
            >
              {tiny && cw === 1 ? 'Allow' : 'Show my playlists'}
            </Text>
            {tiny && cw === 1 ? null : (
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: t.onPc, opacity: 0.72 }}>Tap to allow</Text>
            )}
          </View>
        </Animated.View>
      </Pressable>
    </Tile>
  )
}

/**
 * The user's playlists as a tap-to-play wall of covers (canon "Block - Spotify Playlists - Queue"; geometry in
 * core `wallLayout`, or `wallMosaic` for the mosaic view). Pages slide under a finger (claimed from the dashboard pager) with dots under the grid — a
 * "3/38" counter on a 1-cell-thick tile — that are click targets on the PC, where the wheel also turns pages.
 */
export function PlaylistGrid(props: PlaylistGridProps) {
  const { t, box, items, state = 'ok', mosaic, playingId, onPick, onHold, onAllow, source, empty, aspect = 1 } = props
  const cw = cells(box.width)
  const ch = cells(box.height)
  // Geometry once per size + list (the mosaic tries ~80 unit grids and packs every cover) — never per frame /
  // press / page turn, which would steal the JS thread from the swipe.
  const n = state === 'loading' ? 0 : items.length
  const L = useMemo(
    () =>
      aspect === 1 ? wallLayout(cw, ch, box.width, box.height, n) : coverWall(cw, ch, box.width, box.height, n, aspect),
    [cw, ch, box.width, box.height, n, aspect],
  )
  const idsKey = items.map((it, i) => it.id ?? String(i)).join('\n')
  // Mosaic (the default view) needs ≥ 2 cells both ways; a thinner tile stays a grid.
  const useMosaic = !!mosaic && state === 'ok' && n > 0 && Math.min(cw, ch) > 1
  const M = useMemo(
    () => (useMosaic ? wallMosaic(box.width, box.height, idsKey.split('\n'), aspect) : null),
    [useMosaic, box.width, box.height, idsKey, aspect],
  )
  const pages = M ? M.pages.length : L.pages
  const { pg, go, offset, gesture } = useWallPager(pages, box.width)
  const wheelRef = useWheel((d) => go(pg + d))
  // Pressed and released: spin until Spotify reports the list playing (or give up after 6 s).
  const [starting, setStarting] = useState<string | null>(null)
  // One stable press handler for every cover (so the memoised covers don't redraw); it reads the latest props.
  const latest = useRef({ items, onPick, onHold })
  latest.current = { items, onPick, onHold }
  const holdCover = useCallback((i: number) => latest.current.onHold?.(i), [])
  const pickCover = useCallback((i: number) => {
    const { items: list, onPick: pick } = latest.current
    setStarting(list[i]?.id ?? String(i))
    pick?.(i)
  }, [])
  useEffect(() => {
    if (!starting) return
    if (starting === playingId) return setStarting(null)
    const tm = setTimeout(() => setStarting(null), 6000)
    return () => clearTimeout(tm)
  }, [starting, playingId])

  if (state === 'auth') return <AllowTile t={t} box={box} onAllow={onAllow} />
  if (state === 'empty' || (state === 'ok' && !items.length))
    return (
      <Tile t={t} style={box}>
        <Msg
          t={t}
          cw={cw}
          ch={ch}
          icon={empty?.icon ?? 'library_add'}
          title={cw < 2 || ch < 2 ? (empty?.short ?? 'No playlists') : (empty?.title ?? 'No playlists yet')}
          sub={empty?.sub ?? 'Make one in Spotify and it shows up here'}
        />
      </Tile>
    )

  const per = L.cols * L.rows
  const grid = (children: ReactNode) => (
    <View
      style={{
        position: 'absolute',
        left: L.gx,
        top: L.gy,
        width: L.cols * L.c + (L.cols - 1) * L.gap,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: L.gap,
      }}
    >
      {children}
    </View>
  )

  if (state === 'loading')
    return (
      <Tile t={t} style={box}>
        {grid(
          Array.from({ length: per }, (_, i) => (
            <View key={i} style={{ width: L.c, gap: 8 }}>
              <Skel t={t} delay={i * 100} style={{ width: L.c, height: L.h, borderRadius: L.cr }} />
              {L.labH > 0 ? <Skel t={t} delay={i * 100} style={{ width: '62%', height: 12, borderRadius: 6 }} /> : null}
            </View>
          )),
        )}
      </Tile>
    )

  const idOf = (i: number) => items[i].id ?? String(i)
  const cover = (i: number, c: number, h: number, cr: number, labH: number) => (
    <CoverButton
      t={t}
      it={items[i]}
      i={i}
      c={c}
      h={h}
      cr={cr}
      labH={labH}
      playing={!!playingId && idOf(i) === playingId}
      starting={starting === idOf(i)}
      onPick={pickCover}
      onHold={onHold ? holdCover : undefined}
    />
  )
  // One page: the mosaic's covers at their unit positions, or a row-wrapped grid.
  const page = (p: number) =>
    M
      ? M.pages[p].map((m) => (
          <View
            key={`${m.i}:${items[m.i].title}`}
            style={{ position: 'absolute', left: M.gx + m.c * (M.u + M.gap), top: M.gy + m.r * (M.uh + M.gap) }}
          >
            {cover(m.i, m.cc, m.ch, Math.min(m.cc, m.ch) >= 120 ? 16 : 12, 0)}
          </View>
        ))
      : grid(
          items
            .slice(p * per, (p + 1) * per)
            .map((it, k) => (
              <View key={`${p * per + k}:${it.title}`}>{cover(p * per + k, L.c, L.h, L.cr, L.labH)}</View>
            )),
        )
  const dots = M ? M.dots : L.dots
  const dotT = M ? M.dotT : L.dotT
  return (
    <Tile t={t} style={box}>
      <GestureDetector gesture={gesture}>
        <View ref={wheelRef} style={FILL}>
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
                {Math.abs(p - pg) <= 1 ? page(p) : null}
              </View>
            ))}
          </Animated.View>
          {dots ? (
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: dotT,
                height: 20,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {wallDots(pages, pg).map((d) => (
                <Pressable
                  key={d.i}
                  onPress={() => go(d.i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Page ${d.i + 1}`}
                  style={{ width: d.on ? 26 : 16, height: 20, alignItems: 'center', justifyContent: 'center' }}
                >
                  <View
                    style={{
                      width: d.on ? 16 : d.edge ? 4 : 6,
                      height: d.edge ? 4 : 6,
                      borderRadius: 3,
                      backgroundColor: d.on ? t.primary : t.onVar,
                      opacity: d.on ? 1 : 0.45,
                    }}
                  />
                </Pressable>
              ))}
            </View>
          ) : null}
          {/* The source shares the dots' row; a one-page wall has no row to put it on. */}
          {source && dots ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 12,
                top: dotT,
                height: 20,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Icon name={source.icon} size={15} color={t.onVar} />
              {cw >= 4 ? (
                <Text style={{ fontFamily: FONT.uiBold, fontSize: 11.5, fontWeight: '700', color: t.onVar }}>
                  {source.label}
                </Text>
              ) : null}
            </View>
          ) : null}
          {L.counter ? (
            <Pressable
              onPress={() => go((pg + 1) % L.pages)}
              style={{
                position: 'absolute',
                right: L.cntR,
                top: L.cntT,
                height: 22,
                paddingHorizontal: 8,
                borderRadius: 11,
                backgroundColor: t.s1,
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: FONT.monoBold, fontSize: 11, fontWeight: '700', color: t.on }}>
                {pg + 1}/{L.pages}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </GestureDetector>
    </Tile>
  )
}
