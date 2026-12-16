// The flow renderer's leaves and moving parts: text styles, a node's animation, a vector drawing, the springing
// transport button.
import { FONT } from '@lazarus-ui/native'
import { createContext, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Animated, Easing, Platform, Pressable, type TextStyle, type ViewStyle } from 'react-native'
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Polygon,
  Polyline,
  Rect,
  Stop,
} from 'react-native-svg'
import type { Anim, Css, FlowNode, Ink } from '../engine'
import { useStill } from './motion'
import { WEB } from './sizedZones'

const FAMILY: Record<string, string> = {
  ...FONT,
  // Spotify's lyrics face is its own; Figtree is the closest open grotesk (Onest covers its Cyrillic on the web).
  lyric: Platform.OS === 'web' ? 'Figtree_800ExtraBold, Onest_800ExtraBold' : 'Figtree_800ExtraBold',
}
const PAINTED = ['backgroundColor', 'borderColor', 'boxShadow'] as const

/** A node's flex style with its colours resolved. */
export function css(c: Css | undefined, paint: (p: string) => string): ViewStyle {
  if (!c) return {}
  const s = { ...c } as Record<string, unknown>
  if (s.filter && Platform.OS === 'ios') delete s.filter
  for (const k of PAINTED) if (typeof s[k] === 'string') s[k] = paint(s[k] as string)
  return s as ViewStyle
}
/** A text's style. */
export function inkStyle(k: Partial<Ink>, paint: (p: string) => string): TextStyle {
  return {
    ...(k.ff ? { fontFamily: FAMILY[k.ff] ?? k.ff } : null),
    ...(k.fs != null ? { fontSize: k.fs } : null),
    ...(k.fw != null ? { fontWeight: String(k.fw) as TextStyle['fontWeight'] } : null),
    ...(k.c ? { color: paint(k.c) } : null),
    ...(k.ls != null ? { letterSpacing: k.ls } : null),
    ...(k.lh != null ? { lineHeight: k.lh } : null),
    ...(k.ta ? { textAlign: k.ta } : null),
    ...(k.op != null ? { opacity: k.op } : null),
    ...(k.tab ? { fontVariant: ['tabular-nums'] } : null),
    ...(k.up ? { textTransform: 'uppercase' } : null),
    ...(k.tsh
      ? {
          textShadowColor: paint(k.tsh[0]),
          textShadowRadius: k.tsh[1],
          textShadowOffset: { width: 0, height: k.tsh[2] },
        }
      : null),
  }
}

/** A node's animation, looped while it is drawn (still under Reduce Motion). */
export function Animate({
  anim,
  delay = 0,
  dur,
  style,
  children,
}: {
  anim: Anim
  delay?: number
  dur?: number
  style?: ViewStyle
  children?: ReactNode
}) {
  const v = useRef(new Animated.Value(0)).current
  const reduce = useStill()
  // A placeholder breathes whatever the motion setting (it says "loading"), staggered by its delay; the rest stand
  // still under Reduce Motion (a status dot rests lit).
  const breathes = anim === 'skel' || anim === 'live'
  const still = reduce && anim !== 'skel'
  useEffect(() => {
    if (still) return
    const native = Platform.OS !== 'web'
    const half = (to: number) =>
      Animated.timing(v, { toValue: to, duration: (dur ?? 1400) / 2, useNativeDriver: native })
    const loop = Animated.loop(
      breathes
        ? Animated.sequence([half(1), half(0)])
        : anim === 'spin'
          ? Animated.timing(v, { toValue: 1, duration: dur ?? 900, easing: Easing.linear, useNativeDriver: native })
          : Animated.sequence([
              Animated.timing(v, { toValue: 1, duration: anim === 'eq' ? 420 : 700, useNativeDriver: native }),
              Animated.timing(v, { toValue: 0, duration: anim === 'eq' ? 420 : 700, useNativeDriver: native }),
            ]),
    )
    // A breathing dot's delay staggers it once (like CSS animation-delay), so a row of them keeps its wave.
    const run = breathes && delay > 0 ? Animated.sequence([Animated.delay(delay), loop]) : loop
    run.start()
    return () => {
      run.stop()
      v.setValue(0)
    }
  }, [anim, v, delay, dur, still])
  const a =
    // A status dot breathes down from lit: its rest pose (v = 0, Reduce Motion) is lit, and it starts from there.
    breathes
      ? { opacity: v.interpolate({ inputRange: [0, 1], outputRange: anim === 'live' ? [1, 0.45] : [0.45, 1] }) }
      : anim === 'spin'
        ? { transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }
        : anim === 'eq'
          ? { transform: [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }] }
          : { opacity: v.interpolate({ inputRange: [0, 1], outputRange: anim === 'blink' ? [1, 0.2] : [1, 0.55] }) }
  return <Animated.View style={[style, a as object]}>{children}</Animated.View>
}

const SVG = { path: Path, polyline: Polyline, polygon: Polygon, circle: Circle, line: Line, rect: Rect }
const SVG_PAINT = ['stroke', 'fill', 'stopColor']

/** A vector drawing; its gradients get ids of their own (one drawing can be on screen many times). */
export function Drawing({
  n,
  style,
  paint,
}: {
  n: Extract<FlowNode, { k: 'sv' }>
  style: ViewStyle
  paint: (p: string) => string
}) {
  const uid = `lz${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const ref = (v: unknown) => (typeof v === 'string' && v.startsWith('url(#') ? `url(#${uid}${v.slice(5)}` : v)
  return (
    <Svg viewBox={n.vb} preserveAspectRatio={n.par} width={n.css?.width} height={n.css?.height} style={style}>
      {n.items.map((it, i) => {
        if (it.el === 'grad')
          return (
            <Defs key={i}>
              <SvgGradient {...it.a} id={`${uid}${it.a.id}`}>
                {it.stops?.map((st, k) => (
                  <Stop key={k} offset={st.offset} stopColor={paint(st.color)} stopOpacity={st.op ?? 1} />
                ))}
              </SvgGradient>
            </Defs>
          )
        const El = SVG[it.el] as unknown as (p: object) => ReactNode
        const a: Record<string, unknown> = {}
        for (const [k, v] of Object.entries(it.a))
          a[k] = SVG_PAINT.includes(k) && typeof v === 'string' && !v.startsWith('url(') ? paint(v) : ref(v)
        return <El key={i} {...a} />
      })}
    </Svg>
  )
}

/** Whether the tap zone around a node is pressed (what `sink`, `prIn` and `pv` react to). */
export const PressedContext = createContext(false)

/** A tap zone's press delay (`pd`) as Pressable props: native reads the first, react-native-web the second. */
export const pressDelay = (ms?: number) => (ms ? ({ unstable_pressDelay: ms, delayPressIn: ms } as object) : null)

/** A canon transport button: pressed, it springs down to .9 and its corners square off; a bare one also dims. Its
 * nodes hear that it is pressed (`PressedContext`). */
export function Spring({
  style,
  onPress,
  label,
  delay,
  children,
}: {
  style: ViewStyle
  onPress: () => void
  /** Its name; without one, the words inside it. */
  label?: string
  /** The press shows only after this many ms (`pd`). */
  delay?: number
  children: ReactNode
}) {
  const scale = useRef(new Animated.Value(1)).current
  const [down, setDown] = useState(false)
  const press = (on: boolean) => {
    setDown(on)
    Animated.spring(scale, { toValue: on ? 0.9 : 1, useNativeDriver: !WEB, speed: 30, bounciness: 8 }).start()
  }
  const r = typeof style.borderRadius === 'number' ? style.borderRadius : 0
  const bare = !style.backgroundColor || style.backgroundColor === 'transparent'
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      {...pressDelay(delay)}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={WEB ? ({ cursor: 'pointer' } as object) : undefined}
    >
      <Animated.View
        style={[style, { borderRadius: down ? r * 0.6 : r, opacity: down && bare ? 0.55 : 1, transform: [{ scale }] }]}
      >
        <PressedContext.Provider value={down}>{children}</PressedContext.Provider>
      </Animated.View>
    </Pressable>
  )
}
