import { Icon } from '@lazarus-ui/native'
import { LinearGradient } from 'expo-linear-gradient'
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import {
  Animated,
  Image,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native'
import { SvgXml } from 'react-native-svg'
import type { FlowNode, FlowPart, GroupNode } from '../engine'
import { type Theme, TileStateContext } from '@lazarus-ui/native'
import { WaveFader } from './tiles/WaveFader'
import { DragScroll } from './DragScroll'
import { Follow } from './Follow'
import { Animate, css, Drawing, PressedContext, pressDelay, Spring } from './flowParts'
import { inkStyle } from './flowParts'
export { inkStyle } from './flowParts'
import { Pager } from './Pager'
import { Equalizer, Spinner } from './motion'
import { FaderZone, SeekZone, WEB } from './sizedZones'

/** The theme of the tile being drawn (the few parts that are components of their own need it). */
export const FlowThemeContext = createContext<Theme | null>(null)

/** Where a flow zone reports to. */
export interface FlowHandlers {
  /** A Wave Link fader part moved: its id and the new stepped value. */
  onSet?: (id: string, v: number) => void
  /** A fader part crossed a step (1) or an end (2): a felt click. */
  onStep?: (strength: 1 | 2) => void
  /** The tile's height (a following column anchors to it). */
  height?: number
  onTap?: (id: string) => void
  onHold?: (id: string) => void
  onFader?: (id: string, v: number) => void
  onSeek?: (id: string, v: number) => void
}
interface Props extends FlowHandlers {
  n: FlowNode
  paint: (p: string) => string
  /** Top level: placed at the node's x / y / w / h. */
  top?: boolean
}

export function FlowView({ n, paint: base, top, ...h }: Props): ReactNode {
  // `var(--raise)`: a row on the tile, --s2 (--s3 while the PC hovers the tile, which lifts it to --s2).
  const hover = useContext(TileStateContext).hover
  // `var(--surface)`: the tile's own surface (--s2 while hovered).
  const paint = top
    ? (p: string) =>
        base(
          p
            .replaceAll('var(--raise)', hover ? 'var(--s3)' : 'var(--s2)')
            .replaceAll('var(--surface)', hover ? 'var(--s2)' : 'var(--s1)'),
        )
    : base
  const box: ViewStyle =
    top && n.k === 'g' ? { position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h, opacity: n.op } : {}
  const style: ViewStyle = { ...box, ...css(n.css, paint) }
  if (n.k === 'g') return <Group n={n} style={style} paint={paint} {...h} />
  let el: ReactNode
  if (n.k === 'x')
    el = (
      <Text numberOfLines={n.lc} ellipsizeMode="tail" style={[inkStyle(n.ink, paint), style as TextStyle]}>
        {n.txt}
        {n.sp?.map((s, i) => (
          <Text key={i} style={inkStyle(s.ink, paint)}>
            {s.txt}
          </Text>
        ))}
      </Text>
    )
  else if (n.k === 'ic')
    el = n.src ? (
      <Image source={{ uri: n.src }} style={[{ width: n.z, height: n.z, borderRadius: n.z / 4 }, style as object]} />
    ) : (
      <View style={style}>
        <Icon name={n.g} size={n.z} color={paint(n.c)} />
      </View>
    )
  else if (n.k === 'pt')
    el = (
      <View style={style}>
        {n.part === 'eq' ? (
          <Equalizer color={paint(n.c)} />
        ) : n.part === 'wfader' && n.fd ? (
          <WaveFaderPart n={n} {...h} />
        ) : (
          <Spinner color={paint(n.c)} size={n.z ?? 16} />
        )}
      </View>
    )
  else el = <Drawing n={n} style={style} paint={paint} />
  return n.anim ? (
    <Animate anim={n.anim} delay={n.delay} dur={n.dur}>
      {el}
    </Animate>
  ) : (
    el
  )
}

function WaveFaderPart({ n, onSet, onStep }: { n: FlowPart } & FlowHandlers) {
  const t = useContext(FlowThemeContext)
  if (!t || !n.fd) return null
  const id = n.id ?? ''
  return (
    <WaveFader
      t={t}
      fd={n.fd}
      locked={n.locked}
      label={n.lbl}
      onChange={onSet ? (v) => onSet(id, v) : undefined}
      onStep={onStep}
      style={{ flex: 1 }}
    />
  )
}

// A washed-out cover, the same everywhere: σ ≈ 12 % of it. The web blurs the image as drawn (~344 px wide → 40); native
// blurs the source bitmap (a 64-px art) in device pixels, where ~9 px matches (40 dp would pass Android's 25-px cap).
const WASH = Platform.OS !== 'web' ? 9 / PixelRatio.get() : 40

const FILL: ViewStyle = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }

/** A group's picture; its `imgAlt` in its place once it fails to load. */
function Picture({ n, paint }: { n: GroupNode; paint: (p: string) => string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [n.img])
  if (failed)
    return (
      <>
        {n.imgAlt?.map((k, i) => (
          <FlowView key={i} n={k} paint={paint} />
        ))}
      </>
    )
  return (
    <Image
      source={{ uri: n.img }}
      blurRadius={n.wash ? WASH : undefined}
      resizeMode={n.fit ?? 'cover'}
      onError={n.imgAlt ? () => setFailed(true) : undefined}
      {...(n.imgAt && Platform.OS === 'web' ? { objectPosition: n.imgAt } : null)}
      style={[FILL as object, { width: '100%', height: '100%' }]}
    />
  )
}

/** A group that reacts to the tap zone around it being pressed: it springs down (`sink`), restyles (`prIn`) and
 * shows its veil (`pv`). */
function Sink({
  n,
  style,
  paint,
  children,
}: {
  n: GroupNode
  style: ViewStyle
  paint: (p: string) => string
  children: ReactNode
}) {
  const pressed = useContext(PressedContext)
  const scale = useRef(new Animated.Value(1)).current
  useEffect(() => {
    if (!n.sink) return
    Animated.spring(scale, { toValue: pressed ? n.sink : 1, useNativeDriver: !WEB, speed: 28, bounciness: 6 }).start()
  }, [pressed, n.sink, scale])
  return (
    <Animated.View
      style={[style, pressed && n.prIn ? css(n.prIn, paint) : null, n.sink ? { transform: [{ scale }] } : null]}
    >
      {children}
      {pressed && n.pv ? <FlowView n={n.pv} paint={paint} /> : null}
    </Animated.View>
  )
}

/** A group: a View (a Pressable when it is a tap zone, a ScrollView when it scrolls) with its fill and children. */
function Group({
  n,
  style,
  paint,
  ...h
}: { n: GroupNode; style: ViewStyle; paint: (p: string) => string } & FlowHandlers) {
  const fill = (
    <>
      {n.grad ? (
        <LinearGradient
          pointerEvents="none"
          colors={n.grad.c.map(paint) as [string, string, ...string[]]}
          start={n.grad.s ? { x: n.grad.s[0], y: n.grad.s[1] } : undefined}
          end={n.grad.e ? { x: n.grad.e[0], y: n.grad.e[1] } : undefined}
          locations={n.grad.at as [number, number, ...number[]] | undefined}
          style={FILL}
        />
      ) : null}
      {n.xml ? (
        <SvgXml xml={n.xml} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={FILL} />
      ) : null}
      {n.img ? <Picture n={n} paint={paint} /> : null}
    </>
  )
  const kids = n.kids.map((k, i) => <FlowView key={i} n={k} paint={paint} {...h} />)
  if (n.sink || n.prIn || n.pv)
    return (
      <Sink n={n} style={style} paint={paint}>
        {fill}
        {kids}
      </Sink>
    )
  if (n.pager)
    return (
      <Pager
        page={n.pager.page}
        count={n.pager.count}
        wait={n.pager.wait}
        style={style}
        // A host given taps gets the turns as `page:<n>` and must answer them (draw that page): see Pager.
        onTurn={h.onTap ? (p) => h.onTap?.(`page:${p}`) : undefined}
      >
        {kids}
      </Pager>
    )
  if (n.follow)
    return (
      <Follow follow={n.follow} height={h.height ?? 0} style={style}>
        {kids}
      </Follow>
    )
  const cut = n.hit ? n.hit.indexOf(':') : -1
  const zone = n.hit ? n.hit.slice(0, cut) : ''
  const id = n.hit ? n.hit.slice(cut + 1) : ''
  if (n.drag)
    return (
      <DragScroll
        drag={n.drag}
        style={style}
        contentStyle={n.scrollCss ? css(n.scrollCss, paint) : undefined}
        paint={paint}
      >
        {kids}
      </DragScroll>
    )
  if (n.anim)
    return (
      <Animate anim={n.anim} delay={n.delay} dur={n.dur} style={style}>
        {fill}
        {kids}
      </Animate>
    )
  if (zone === 'tap' && h.onTap && n.pr === 'spring')
    return (
      <Spring style={style} onPress={() => h.onTap?.(id)} label={n.lbl} delay={n.pd}>
        {fill}
        {kids}
      </Spring>
    )
  if (zone === 'tap' && h.onTap) {
    const onTap = h.onTap
    const onHold = h.onHold
    const pr = n.pr && n.pr !== 'spring' ? css(n.pr, paint) : null
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={n.lbl}
        onPress={() => onTap(id)}
        onLongPress={onHold ? () => onHold(id) : undefined}
        // `pd`: the press shows only after a moment, so a finger starting a swipe never lights it up.
        {...pressDelay(n.pd)}
        style={({ pressed }) => [style, WEB ? ({ cursor: 'pointer' } as object) : null, pressed ? pr : null]}
      >
        {({ pressed }) => (
          <PressedContext.Provider value={pressed}>
            {fill}
            {kids}
          </PressedContext.Provider>
        )}
      </Pressable>
    )
  }
  if (n.scroll)
    return (
      <View style={style}>
        {fill}
        <ScrollView
          horizontal={n.scroll === 'x'}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={n.scrollCss ? css(n.scrollCss, paint) : undefined}
        >
          {kids}
        </ScrollView>
      </View>
    )
  return (
    <View style={style}>
      {fill}
      {kids}
      {zone === 'fader' && h.onFader ? <FaderZone id={id} onFader={h.onFader} style={FILL} /> : null}
      {zone === 'seek' && h.onSeek ? <SeekZone id={id} label={n.lbl} onSeek={h.onSeek} style={FILL} /> : null}
    </View>
  )
}
