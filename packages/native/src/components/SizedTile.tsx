import { type Frame, faderAt, huePaint, type TileNode, themeCssVars } from '@lazarus-ui/core'
import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  Text,
  type TextStyle,
  View,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Svg, { Path } from 'react-native-svg'
import { Icon } from '../icons/Icon'
import { FONT, type Theme } from '../theme'
import { Tile, TileStateContext } from './Tile'
import type { WidgetBox } from './tiles/helpers'

// The tile-sizing renderer (Lazarus docs/design/TILE_SIZING.md §2 «Движок»): draws a core `frameTile` result — the
// nodes in their design box, scaled by `s` from the top-left corner — on the tile surface with the cell's radius.
// Nodes with a `hit` become touch zones: `tap:<id>` a press, `fader:<id>` a drag (0–1 along the fader), `seek:<id>`
// a tap at a point (0–1 along the zone: a track's position). A pressed button reacts as the canon's do (the old
// CtrlBtn): what it holds shrinks to .9 and its corners square off, a bare one dims; a big zone (a whole tile, a cover)
// and a hovered one (PC) get a state layer instead.

export interface SizedTileProps {
  t: Theme
  box: WidgetBox
  frame: Frame
  onTap?: (id: string) => void
  /** A long press on a tap zone (Wave Link: a channel's icon opens its sheet). */
  onHold?: (id: string) => void
  /** What a screen reader calls a tap zone (a member's name), by its id; default the id. */
  labels?: Record<string, string>
  /** A fader moved: its id and the value 0–1 under the finger. */
  onFader?: (id: string, v: number) => void
  /** A seek zone tapped: its id and the point 0–1 along it. */
  onSeek?: (id: string, v: number) => void
  tint?: string
}

const VAR = /var\(--([\w-]+)\)/g
/** A node colour: theme tokens resolved, gradients split into a fill + (native) background image. */
function usePaint(t: Theme) {
  const vars = useMemo(() => themeCssVars(t) as Record<string, string>, [t])
  return (p: string) =>
    p.replace(VAR, (_, n: string) => {
      // An item's own hue (`--hue-<h>-<part>`) resolves for this theme; the rest are theme tokens.
      const h = n.match(/^hue-(\d+)-(.+)$/)
      return h ? huePaint(t, Number(h[1]), h[2]) : (vars[`--${n}`] ?? 'transparent')
    })
}
function fillStyle(p: string): ViewStyle {
  if (!p.startsWith('linear-gradient')) return { backgroundColor: p }
  const first = p.match(/(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))/i)?.[0] ?? 'transparent'
  return {
    backgroundColor: first,
    ...(Platform.OS === 'web' ? { backgroundImage: p } : { experimental_backgroundImage: p }),
  } as ViewStyle
}

const font = (mono: boolean, fw: number) =>
  mono ? (fw >= 700 ? FONT.monoBold : FONT.monoReg) : fw >= 700 ? FONT.uiBold : fw >= 600 ? FONT.uiMed : FONT.ui

/** How a node looks under a pressed button: shrunk, dimmed (a bare button), its corners squarer (the button's plate). */
interface Press {
  dim: boolean
  plate: boolean
}
function Node({
  n,
  paint,
  marquee,
  press,
}: {
  n: TileNode
  paint: (p: string) => string
  marquee: boolean
  press?: Press
}) {
  const at: ViewStyle = {
    position: 'absolute',
    left: n.x,
    top: n.y,
    width: n.w,
    height: n.h,
    opacity: n.op * (press?.dim ? 0.55 : 1),
    ...(press ? { transform: [{ scale: 0.9 }] } : {}),
  }
  if (n.k === 'r') {
    const r = typeof n.rad === 'number' && press?.plate ? n.rad * 0.6 : n.rad
    const rad: ViewStyle =
      typeof r === 'number'
        ? { borderRadius: r }
        : {
            borderTopLeftRadius: r[0],
            borderTopRightRadius: r[1],
            borderBottomRightRadius: r[2],
            borderBottomLeftRadius: r[3],
          }
    return (
      <View
        pointerEvents="none"
        style={[
          at,
          rad,
          fillStyle(paint(n.bg)),
          n.sh ? ({ boxShadow: paint(n.sh) } as ViewStyle) : null,
          n.img ? { overflow: 'hidden' } : null,
        ]}
      >
        {n.img ? <Image source={{ uri: n.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
      </View>
    )
  }
  if (n.k === 'i')
    return (
      <View pointerEvents="none" style={[at, { alignItems: 'center', justifyContent: 'center' }]}>
        {n.src ? (
          <Image source={{ uri: n.src }} style={{ width: n.w, height: n.h, borderRadius: n.w / 4 }} />
        ) : (
          <Icon name={n.g} size={n.w} color={paint(n.c)} />
        )}
      </View>
    )
  if (n.k === 't') {
    const style: TextStyle = {
      fontFamily: font(n.mono, n.fw),
      fontWeight: String(n.fw) as '400',
      fontSize: n.fs,
      letterSpacing: n.ls * n.fs,
      // A negative spacing is taken after the LAST glyph too: the text box ends inside it and the clip shaves the
      // last digit's right edge ("6.9" → the 9 cut). Give that spacing back as padding, as ValueWidget's `num` does.
      paddingRight: Math.max(0, Math.ceil(-n.ls * n.fs)),
      lineHeight: n.lh * n.fs,
      color: paint(n.c),
      textAlign: n.ta,
    }
    if (n.mq && marquee) return <Marquee n={n} at={at} style={style} />
    return (
      <View
        pointerEvents="none"
        style={[
          at,
          {
            flexDirection: 'row',
            alignItems: n.ai,
            justifyContent: n.ta === 'right' ? 'flex-end' : n.ta === 'center' ? 'center' : 'flex-start',
          },
        ]}
      >
        <Text numberOfLines={n.lc} ellipsizeMode="tail" style={[{ maxWidth: '100%' }, style]}>
          {n.txt}
        </Text>
      </View>
    )
  }
  return null // paths are drawn together in one Svg
}

/** Scroll speed, px/s, and the rest at each end, ms. */
const MQ_SPEED = 30
const MQ_REST = 1500

/**
 * A text too long for its box (`mq`), whole on one line: it rests at the start, slides to its end, rests, jumps back.
 * Measured on the real font, so a text that does fit after all just sits in place (as `ta` puts it). Reduce Motion: it
 * ends in an ellipsis instead.
 */
function Marquee({ n, at, style }: { n: Extract<TileNode, { k: 't' }>; at: ViewStyle; style: TextStyle }) {
  const [tw, setTw] = useState(0)
  const [still, setStill] = useState(false)
  const x = useRef(new Animated.Value(0)).current
  const over = tw - n.w
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill, () => {})
  }, [])
  useEffect(() => {
    if (over <= 0 || still) return
    const native = Platform.OS !== 'web'
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(MQ_REST),
        Animated.timing(x, {
          toValue: -over,
          duration: (over / MQ_SPEED) * 1000,
          easing: Easing.linear,
          useNativeDriver: native,
        }),
        Animated.delay(MQ_REST),
        Animated.timing(x, { toValue: 0, duration: 0, useNativeDriver: native }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [over, still, x])
  if (still)
    return (
      <View pointerEvents="none" style={[at, { justifyContent: 'center' }]}>
        <Text numberOfLines={1} ellipsizeMode="tail" style={style}>
          {n.txt}
        </Text>
      </View>
    )
  // Fits after all: placed as `ta` says; else from the start, scrolling.
  const x0 = over >= 0 ? 0 : n.ta === 'right' ? -over : n.ta === 'center' ? -over / 2 : 0
  return (
    <View pointerEvents="none" style={[at, { overflow: 'hidden', flexDirection: 'row', alignItems: n.ai }]}>
      {/* A wide strip so the text lays out at its own width, measured once. */}
      <View style={{ width: 10000, flexDirection: 'row', alignItems: n.ai }}>
        <Animated.Text
          numberOfLines={1}
          onLayout={(e) => setTw(e.nativeEvent.layout.width)}
          style={[style, { textAlign: 'left', transform: [{ translateX: over > 0 ? x : x0 }] }]}
        >
          {n.txt}
        </Animated.Text>
      </View>
    </View>
  )
}

/** A seek zone: a tap reports the point along it, 0–1 (measured on screen, so every scale is in it). */
function SeekZone({
  n,
  id,
  label,
  onSeek,
}: {
  n: TileNode
  id: string
  label: string
  onSeek: (id: string, v: number) => void
}) {
  const ref = useRef<ViewInstance>(null)
  return (
    <Pressable
      ref={ref}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      onPress={(e) => {
        const x = e.nativeEvent.pageX
        ref.current?.measure((_x, _y, w, _h, left) => {
          if (w > 0) onSeek(id, Math.max(0, Math.min(1, (x - left) / w)))
        })
      }}
      style={[
        { position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h },
        WEB ? ({ cursor: 'pointer' } as object) : null,
      ]}
    />
  )
}
const WEB = Platform.OS === 'web'
/** `n` lies inside zone `z`. */
const within = (n: TileNode, z: TileNode) =>
  n.k !== 'p' && n.x >= z.x - 0.5 && n.y >= z.y - 0.5 && n.x + n.w <= z.x + z.w + 0.5 && n.y + n.h <= z.y + z.h + 0.5

/** A fader zone: press and drag anywhere on it; the value follows the finger (start = 0, end = 1). */
function FaderZone({ n, id, onFader }: { n: TileNode; id: string; onFader: (id: string, v: number) => void }) {
  const ref = useRef<ViewInstance>(null)
  const rect = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const send = (ax: number, ay: number) => {
    const v = rect.current && faderAt(rect.current, ax, ay)
    if (v !== null) onFader(id, v)
  }
  const pan = Gesture.Pan()
    .minDistance(0)
    .shouldCancelWhenOutside(false)
    .runOnJS(true)
    .onBegin((e) => {
      // Measured on screen, so the zone's scale and the canvas's own CSS scale are both in it.
      ref.current?.measureInWindow((x, y, w, h) => {
        rect.current = { x, y, w, h }
        send(e.absoluteX, e.absoluteY)
      })
    })
    .onUpdate((e) => send(e.absoluteX, e.absoluteY))
  return (
    <GestureDetector gesture={pan}>
      <View
        ref={ref}
        accessibilityRole="adjustable"
        style={{ position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h }}
      />
    </GestureDetector>
  )
}

export function SizedTile({ t, box, frame, onTap: tileTap, onHold, onFader, onSeek, tint, labels }: SizedTileProps) {
  const paint = usePaint(t)
  const [down, setDown] = useState<TileNode | null>(null)
  const { editing, onFix, onBlocked, marquee = true } = useContext(TileStateContext)
  const isBlocked = frame.id === 'blocked'
  useEffect(() => onBlocked?.(isBlocked), [isBlocked, onBlocked])
  // A blocked tile in Edit Mode shows its fixes (TILE_SIZING §4) and answers them itself.
  const fixing = frame.id === 'blocked' && editing && frame.editNodes
  const nodes = fixing ? (frame.editNodes as TileNode[]) : frame.nodes
  const onTap = fixing
    ? (id: string) =>
        id === 'bigger-tile'
          ? frame.need && onFix?.({ tile: frame.need })
          : id === 'bigger-cells' && frame.minCell && onFix?.({ cell: frame.minCell })
    : tileTap
  const paths = nodes.filter((n) => n.k === 'p')
  const zones = nodes.filter((n) => n.hit)
  // A button (a zone up to a quarter of the tile) shrinks what it holds; a bigger one gets the state layer.
  const small = (z: TileNode) => z.w * z.h <= frame.dw * frame.dh * 0.25
  const held = down && small(down) ? down : null
  const pressOf = (n: TileNode): Press | undefined =>
    held && within(n, held) ? { dim: held.k === 'r' && held.bg === 'transparent', plate: n === held } : undefined
  const layer = (z: TileNode, pressed: boolean, hovered: boolean): ViewStyle | null =>
    (pressed && !small(z)) || hovered
      ? {
          backgroundColor: paint('var(--on)'),
          opacity: pressed ? 0.1 : 0.06,
          borderRadius: z.k === 'r' && typeof z.rad === 'number' ? z.rad : 0,
        }
      : null
  return (
    <Tile t={t} tint={tint} style={[box, { borderRadius: frame.radius }]}>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: frame.dw,
          height: frame.dh,
          transformOrigin: 'top left',
          transform: [{ scale: frame.s }],
        }}
      >
        {nodes.map((n, i) => (
          <Node key={i} n={n} paint={paint} marquee={marquee} press={pressOf(n)} />
        ))}
        {paths.length ? (
          <Svg
            pointerEvents="none"
            width={frame.dw}
            height={frame.dh}
            viewBox={`0 0 ${frame.dw} ${frame.dh}`}
            style={{ position: 'absolute', left: 0, top: 0 }}
          >
            {paths.map((n, i) =>
              n.k === 'p' ? (
                <Path
                  key={i}
                  d={n.d}
                  stroke={paint(n.st)}
                  strokeWidth={n.sw}
                  strokeOpacity={n.op}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              ) : null,
            )}
          </Svg>
        ) : null}
        {zones.map((n, i) => {
          const [kind, id] = (n.hit as string).split(':')
          if (kind === 'fader' && onFader) return <FaderZone key={`z${i}`} n={n} id={id} onFader={onFader} />
          if (kind === 'seek' && onSeek)
            return <SeekZone key={`z${i}`} n={n} id={id} label={labels?.[id] ?? id} onSeek={onSeek} />
          if (kind === 'tap' && onTap)
            return (
              <Pressable
                key={`z${i}`}
                accessibilityRole="button"
                accessibilityLabel={labels?.[id] ?? id}
                onPress={() => onTap(id)}
                onPressIn={() => setDown(n)}
                onPressOut={() => setDown(null)}
                onLongPress={onHold ? () => onHold(id) : undefined}
                style={(st) => [
                  { position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h },
                  WEB ? ({ cursor: 'pointer' } as object) : null,
                  // RN Web reports `hovered` too.
                  layer(n, st.pressed, !!(st as { hovered?: boolean }).hovered),
                ]}
              />
            )
          return null
        })}
      </View>
    </Tile>
  )
}
