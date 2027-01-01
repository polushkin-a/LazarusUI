// The value bubble above a dragged slider handle (Slider, HueSlider): --vsl-on pill, --vsl-bg mono text.
import type { Theme } from '@unspoken/vessel-ui-core'
import { Text, View } from 'react-native'
import { mono, rad, sized } from './base'
import { centred } from './marks'

/** The value bubble above a dragged handle. */
export function Bubble({
  t,
  pct,
  bottom,
  h,
  fs,
  px,
  text,
}: {
  t: Theme
  pct: number
  bottom: number
  h: number
  fs: number
  px: number
  text: string
}) {
  return (
    <View
      pointerEvents="none"
      style={sized(t, {
        ...centred(pct),
        bottom,
      })}
    >
      <View
        style={sized(t, {
          minHeight: h,
          paddingHorizontal: px,
          borderRadius: rad(t, h / 2),
          backgroundColor: t.on,
          justifyContent: 'center',
        })}
      >
        <Text numberOfLines={1} style={sized(t, { ...mono(700), fontSize: fs, color: t.bg })}>
          {text}
        </Text>
      </View>
    </View>
  )
}
