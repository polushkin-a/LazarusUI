// A straight gradient that fills its parent, drawn with react-native-svg: React Native's own is experimental. Not part
// of the public API.
import { useId } from 'react'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { StyleSheet } from 'react-native'

const LINE = {
  right: { x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
  left: { x1: '100%', y1: '0%', x2: '0%', y2: '0%' },
  down: { x1: '0%', y1: '0%', x2: '0%', y2: '100%' },
  up: { x1: '0%', y1: '100%', x2: '0%', y2: '0%' },
}

export function Gradient({
  to,
  colors,
  fade,
}: {
  to: keyof typeof LINE
  /** Opaque colours, evenly apart: on a phone a stop takes its opacity from `fade` alone. */
  colors: string[]
  /** The opacity of the first and of the last colour. Default: opaque. */
  fade?: [number, number]
}) {
  // On the web an id counts for the whole page, and React's own has characters that `url(#…)` can't hold.
  const id = `vsl-gradient-${useId().replace(/\W/g, '')}`
  const last = colors.length - 1
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} {...LINE[to]}>
          {colors.map((c, i) => (
            <Stop
              // Position keys: the hue circle ends in the colour it starts with.
              key={i}
              offset={`${(i / last) * 100}%`}
              stopColor={c}
              stopOpacity={fade ? fade[0] + ((fade[1] - fade[0]) * i) / last : 1}
            />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  )
}
