// Shared bits of the media tiles (the playlist wall's playing badge, the transport row): the equalizer and the
// canon transport button. (Now Playing itself draws on the sizing engine: NowPlayingTile.)
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Platform, Pressable, View } from 'react-native'
import { Icon } from '@lazarus-ui/native'

const WEB = Platform.OS === 'web'

/** A 0→1 value looping every `ms` while `run` — native's stand-in for a web CSS keyframe (the web keeps its CSS
 * animation, so nothing ticks in JS there). Native driver: it runs off the JS thread. */
function useLoop(ms: number, run: boolean): Animated.Value {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (WEB || !run || ms <= 0) return
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }),
    )
    loop.start()
    return () => {
      loop.stop()
      v.setValue(0)
    }
  }, [v, ms, run])
  return v
}

// lzEq's curve sampled over one cycle — .35 → 1 → .35, eased — so a linear loop can start at any phase.
const EQ_STEPS = Array.from({ length: 13 }, (_, i) => i / 12)
const eqAt = (x: number) => 0.35 + 0.65 * (0.5 - 0.5 * Math.cos(2 * Math.PI * x))

/** One equalizer bar: scaleY .35 → 1 → .35 from the bottom (canon lzEq); `delay` offsets its cycle. */
function EqBar({ color, ms, delay }: { color: string; ms: number; delay: number }) {
  const v = useLoop(ms, true)
  const base = { width: 3, height: 11, borderRadius: 2, backgroundColor: color, transformOrigin: 'bottom' } as const
  if (WEB) return <View style={{ ...base, animation: `lzEq ${ms}ms ease-in-out ${-delay}ms infinite` } as object} />
  const p = delay / ms // start part-way through, like the web's negative animation-delay
  const scaleY = v.interpolate({ inputRange: EQ_STEPS, outputRange: EQ_STEPS.map((x) => eqAt((x + p) % 1)) })
  return <Animated.View style={[base, { transform: [{ scaleY }] }]} />
}

/** The three animated "playing" equalizer bars. */
export function Equalizer({ color }: { color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 11 }}>
      <EqBar color={color} ms={800} delay={0} />
      <EqBar color={color} ms={600} delay={200} />
      <EqBar color={color} ms={1000} delay={500} />
    </View>
  )
}

/** What a screen reader (and a test) calls a transport button, by its glyph. */
const LABELS: Record<string, string> = {
  skip_previous: 'Previous',
  skip_next: 'Next',
  play_arrow: 'Play',
  pause: 'Pause',
  shuffle: 'Shuffle',
  repeat: 'Repeat',
  repeat_one: 'Repeat one',
  favorite: 'Like',
  replay_10: 'Back 10 seconds',
  forward_10: 'Forward 10 seconds',
}

/** A round/squircle transport button. Pressed it reacts like the canon buttons: it springs down (.9) and its
 * corners square off; a bare (transparent) one also dims. The press lives here — the Now Playing tile itself
 * isn't a button (`pluginTileTappable`). */
export function CtrlBtn({
  icon,
  size,
  diameter,
  radius,
  bg,
  color,
  onPress,
}: {
  icon: string
  size: number
  diameter: number
  radius: number
  bg: string
  color: string
  onPress?: () => void
}) {
  const scale = useRef(new Animated.Value(1)).current
  const [down, setDown] = useState(false)
  const press = (on: boolean) => {
    setDown(on)
    Animated.spring(scale, { toValue: on ? 0.9 : 1, useNativeDriver: !WEB, speed: 30, bounciness: 8 }).start()
  }
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={LABELS[icon] ?? icon}
      style={WEB ? ({ cursor: 'pointer' } as object) : undefined}
    >
      <Animated.View
        style={{
          width: diameter,
          height: diameter,
          borderRadius: down ? radius * 0.6 : radius,
          backgroundColor: bg,
          opacity: down && bg === 'transparent' ? 0.55 : 1,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale }],
        }}
      >
        <Icon name={icon} size={size} color={color} />
      </Animated.View>
    </Pressable>
  )
}
