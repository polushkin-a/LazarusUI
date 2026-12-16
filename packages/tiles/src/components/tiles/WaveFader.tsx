import { type FaderIn, type FdTok, fader, faderStep, faderValueAt, withText } from '../../engine'
import { useEffect, useRef, useState } from 'react'
import { Text, View, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { Icon, sliderA11y } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { useTileText } from '../text'

const tok = (t: Theme, k: FdTok) => t[k]
/** How long the handle's halo (the felt step) shows. */
const CATCH_MS = 140
/** After release the dragged value stays until the plugin echoes it (or this long), so the thumb doesn't jump back. */
const HOLD_MS = 700

/**
 * The Wave Link fader (canon "Block - Wave Link Tiles" §00): core `fader()` drawn against the measured length. A
 * gesture-handler Pan that claims the finger at touch-down (before the page swipe or the tile's tap), follows it
 * with no easing and snaps to `step`; every step crossed calls `onStep(1)` (light haptic + click), 0 / 100 call
 * `onStep(2)` (strong), and the handle flashes its halo. `onChange` gets each new stepped value. A locked fader
 * (gain lock) ignores touches.
 */
export function WaveFader({
  t,
  fd,
  locked,
  onChange,
  onStep,
  style,
  label,
}: {
  t: Theme
  fd: FaderIn
  /** What a screen reader calls it (its channel). */
  label?: string
  locked?: boolean
  onChange?: (v: number) => void
  onStep?: (strength: 1 | 2) => void
  style?: ViewStyle
}) {
  const V = fd.dir === 'v'
  const bal = fd.bal !== undefined
  const prop = bal ? (fd.bal as number) : (fd.v ?? 0)
  const tx = useTileText()
  const [len, setLen] = useState(0)
  const [drag, setDrag] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [caught, setCaught] = useState(0)
  const last = useRef<number | null>(null)
  const timers = useRef<{ c?: ReturnType<typeof setTimeout>; h?: ReturnType<typeof setTimeout> }>({})
  useEffect(
    () => () => {
      clearTimeout(timers.current.c)
      clearTimeout(timers.current.h)
    },
    [],
  )
  // The echo arrived: the plugin's value is ours again.
  useEffect(() => {
    if (!dragging && drag !== null && prop === drag) setDrag(null)
  }, [prop, drag, dragging])

  const at = (e: { x: number; y: number }) => {
    if (len <= 0) return
    const v = faderValueAt(V ? 1 - e.y / len : e.x / len, { bal, step: fd.step })
    const prev = last.current ?? prop
    last.current = v
    const s = faderStep(prev, v, bal)
    if (!s) return
    setDrag(v)
    setCaught(s)
    clearTimeout(timers.current.c)
    timers.current.c = setTimeout(() => setCaught(0), CATCH_MS)
    onStep?.(s)
    onChange?.(v)
  }
  const pan = Gesture.Pan()
    .enabled(!locked && !!onChange)
    .minDistance(0)
    .shouldCancelWhenOutside(false)
    .runOnJS(true)
    .onBegin((e) => {
      clearTimeout(timers.current.h)
      last.current = null
      setDragging(true)
      at(e)
    })
    .onUpdate(at)
    .onFinalize(() => {
      setDragging(false)
      timers.current.h = setTimeout(() => setDrag(null), HOLD_MS)
    })

  const shown = drag ?? prop
  // A screen reader swipes it a step at a time; each step lands like a touch there (shown, felt, sent).
  const [lo, hi] = bal ? [-100, 100] : [0, 100]
  const said = bal ? (shown === 0 ? tx.balCentre : shown < 0 ? tx.balMic(-shown) : tx.balPc(shown)) : tx.pct(shown)
  const a11y = sliderA11y(
    label,
    lo,
    hi,
    fd.step || 5,
    shown,
    said,
    locked || !onChange
      ? undefined
      : (v) => {
          setDrag(v)
          clearTimeout(timers.current.h)
          timers.current.h = setTimeout(() => setDrag(null), HOLD_MS)
          onStep?.(v === lo || v === hi || (bal && v === 0) ? 2 : 1)
          onChange(v)
        },
  )
  // Its labels ("52 %", "Centre", "· muted") are words: built in the app's dictionary, not the default one.
  const m = withText(tx, () =>
    fader({ ...fd, ...(bal ? { bal: shown } : { v: shown }), chip: dragging, catch: dragging ? caught : 0 }),
  )
  const th = m.th
  const at100 = (q: number) => (q / 100) * len // % along → px
  // Along the axis from the start (left / bottom).
  const span = (a: number, aPx: number, b: number, bPx: number) => ({
    from: at100(a) + aPx,
    size: Math.max(0, at100(b) - at100(a) + bPx - aPx),
  })
  const box = (from: number, size: number, cross: number, crossSize: number): ViewStyle =>
    V
      ? { position: 'absolute', bottom: from, height: size, left: cross, width: crossSize }
      : { position: 'absolute', left: from, width: size, top: cross, height: crossSize }
  const pos = at100(m.p)

  return (
    <GestureDetector gesture={pan}>
      <View
        {...a11y}
        onLayout={(e) => setLen(V ? e.nativeEvent.layout.height : e.nativeEvent.layout.width)}
        style={[
          V ? { width: th, alignSelf: 'center', minHeight: 0 } : { height: th, alignSelf: 'stretch', minWidth: 0 },
          style,
        ]}
      >
        {len > 0 ? (
          <>
            <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: m.op }}>
              {m.segs.map((s, i) => {
                const { from, size } = span(s.a, s.aPx, s.b, s.bPx)
                const r = V
                  ? {
                      borderBottomLeftRadius: s.ra,
                      borderBottomRightRadius: s.ra,
                      borderTopLeftRadius: s.rb,
                      borderTopRightRadius: s.rb,
                    }
                  : {
                      borderTopLeftRadius: s.ra,
                      borderBottomLeftRadius: s.ra,
                      borderTopRightRadius: s.rb,
                      borderBottomRightRadius: s.rb,
                    }
                return <View key={i} style={[box(from, size, 0, th), r, { backgroundColor: tok(t, s.tone) }]} />
              })}
              {m.ticks.map((k) => {
                const c = at100(k.q) + k.off // centre along the axis
                return (
                  <View
                    key={k.q}
                    pointerEvents="none"
                    style={[
                      box(c - 1, 2, (th - k.len) / 2, k.len), // 2 px along, its length across
                      { borderRadius: 1, backgroundColor: tok(t, k.tone), opacity: k.op },
                    ]}
                  />
                )
              })}
              <View
                pointerEvents="none"
                style={[
                  box(pos - m.hw / 2, m.hw, -m.ov, th + m.ov * 2),
                  {
                    borderRadius: 3,
                    backgroundColor: tok(t, m.handle),
                    boxShadow: m.halo ? `0 0 0 ${m.halo}px ${t.pc}` : undefined,
                  } as ViewStyle,
                ]}
              />
            </View>
            {m.meters.map((mt, i) => (
              <View
                key={i}
                pointerEvents="none"
                style={[
                  box(0, len, th + 5 + i * 5, 3),
                  { borderRadius: 2, backgroundColor: t.track, overflow: 'hidden' },
                ]}
              >
                <View
                  style={[
                    V
                      ? { position: 'absolute', left: 0, right: 0, bottom: 0, height: `${mt.level}%` }
                      : { position: 'absolute', top: 0, bottom: 0, left: 0, width: `${mt.level}%` },
                    { borderRadius: 2, backgroundColor: tok(t, mt.tone), opacity: mt.op },
                  ]}
                />
              </View>
            ))}
            {m.badge ? (
              <View
                pointerEvents="none"
                style={[
                  box(pos - m.badge.size / 2, m.badge.size, (th - m.badge.size) / 2, m.badge.size),
                  {
                    borderRadius: m.badge.size / 2,
                    backgroundColor: t.crit,
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 0 0 3px ${t.s1}`,
                    zIndex: 2,
                  } as ViewStyle,
                ]}
              >
                <Icon name={m.badge.glyph} size={m.badge.fs} color={t.onStatus} />
              </View>
            ) : null}
            {m.chip ? <Chip t={t} text={m.chip.text} small={m.chip.small} V={V} th={th} pos={pos} len={len} /> : null}
          </>
        ) : null}
      </View>
    </GestureDetector>
  )
}

/** The value chip: big mono on --on, above the handle (below it near the top of a vertical fader), inside a thin
 * horizontal one; kept from running off the ends. Never under the finger. */
function Chip({
  t,
  text,
  small,
  V,
  th,
  pos,
  len,
}: {
  t: Theme
  text: string
  small: boolean
  V: boolean
  th: number
  pos: number
  len: number
}) {
  const [size, setSize] = useState<[number, number]>([0, 0])
  const [w, h] = size
  const p = len > 0 ? pos / len : 0
  const inside = !V && small
  const ch = small ? 24 : 30
  let left: number
  let top: number
  if (V) {
    left = th / 2 - w / 2
    top = len - pos + (p > 0.7 ? 16 : -h - 16)
  } else {
    const ax = p < 0.12 ? 0.12 : p > 0.88 ? 0.88 : 0.5
    left = pos - w * ax
    top = inside ? th / 2 - h / 2 : -h - 14
  }
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => setSize([e.nativeEvent.layout.width, e.nativeEvent.layout.height])}
      style={{
        position: 'absolute',
        left,
        top,
        height: ch,
        paddingHorizontal: small ? 7 : 10,
        borderRadius: 15,
        backgroundColor: t.on,
        justifyContent: 'center',
        zIndex: 4,
        opacity: w ? 1 : 0, // placed once measured
      }}
    >
      <Text
        numberOfLines={1}
        style={{
          fontFamily: FONT.monoBold,
          fontSize: small ? 12.5 : 15,
          fontWeight: '700',
          letterSpacing: -0.6,
          color: t.bg,
        }}
      >
        {text}
      </Text>
    </View>
  )
}
