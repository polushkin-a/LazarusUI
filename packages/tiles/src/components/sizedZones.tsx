// The touch zones of the sizing renderer (SizedTile): a seek zone (a tap at a point) and a fader zone (a drag).
import { faderAt, type TileNode } from '../engine'
import { useRef } from 'react'
import { Platform, Pressable, View, type ViewInstance, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { sliderA11y } from '@lazarus-ui/native'

/** What a screen reader hears of a fader or seek zone (`SizedTile`'s `values`, by the zone's id). */
export interface ZoneValue {
  /** Its level, 0–1 (a fader's own by default). */
  now?: number
  /** How far one swipe up / down moves it, 0–1 (default .05). */
  step?: number
  /** The value read out (default the level in %). */
  text?: string
  /** Read, not set (your own voice column). */
  fixed?: boolean
}

/** An adjustable zone for TalkBack / VoiceOver: named, read at its value, swiped a step at a time (each step reported
 * like a touch at that point). Without a known level it is only named. */
function zoneA11y(
  label: string | undefined,
  now: number | undefined,
  value: ZoneValue | undefined,
  to: (v: number) => void,
) {
  if (now === undefined)
    return { accessible: true, accessibilityRole: 'adjustable' as const, accessibilityLabel: label }
  const text = value?.text ?? `${Math.round(now * 100)} %`
  return sliderA11y(label, 0, 1, value?.step ?? 0.05, now, text, value?.fixed ? undefined : to)
}

/** A seek zone: a tap reports the point along it, 0–1 (measured on screen, so every scale is in it). */
export function SeekZone({
  n,
  id,
  label,
  onSeek,
  style,
  value,
}: {
  n?: TileNode
  id: string
  label?: string
  onSeek: (id: string, v: number) => void
  /** Its box, for a zone in a flow group (else the node's). */
  style?: ViewStyle
  /** Where it is now, for a screen reader (without it the zone is a plain button). */
  value?: ZoneValue
}) {
  const ref = useRef<ViewInstance>(null)
  const a11y =
    value?.now === undefined
      ? { accessibilityRole: 'button' as const, accessibilityLabel: label }
      : zoneA11y(label, value.now, value, (v) => onSeek(id, v))
  return (
    <Pressable
      ref={ref}
      {...a11y}
      onPress={(e) => {
        const x = e.nativeEvent.pageX
        ref.current?.measure((_x, _y, w, _h, left) => {
          if (w > 0) onSeek(id, Math.max(0, Math.min(1, (x - left) / w)))
        })
      }}
      style={[style ?? abs(n), WEB ? ({ cursor: 'pointer' } as object) : null]}
    />
  )
}
export const WEB = Platform.OS === 'web'
/** A node's own box, absolute in the tile. */
const abs = (n?: TileNode): ViewStyle =>
  n ? { position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h } : { position: 'absolute' }
/** `n` lies inside zone `z`. */
export const within = (n: TileNode, z: TileNode) =>
  n.k !== 'p' && n.x >= z.x - 0.5 && n.y >= z.y - 0.5 && n.x + n.w <= z.x + z.w + 0.5 && n.y + n.h <= z.y + z.h + 0.5

/** A fader zone: press and drag anywhere on it; the value follows the finger (start = 0, end = 1). */
export function FaderZone({
  n,
  id,
  label,
  onFader,
  style,
  value,
}: {
  n?: TileNode
  id: string
  label?: string
  onFader: (id: string, v: number) => void
  style?: ViewStyle
  /** What a screen reader hears (its level defaults to the node's own). */
  value?: ZoneValue
}) {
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
        {...zoneA11y(label, value?.now ?? (n && n.k !== 'g' ? n.av : undefined), value, (v) => onFader(id, v))}
        style={style ?? abs(n)}
      />
    </GestureDetector>
  )
}
