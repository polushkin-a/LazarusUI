// RN twin of web/components/marks — the marks of a slider's track (Slider, RangeSlider, Fader): ticks on it, and labels
// under it, each at the place of its mark.
import type { Theme } from '@unspoken/vessel-ui-core'
import type { Ruler } from '@unspoken/vessel-ui-core/internal'
import { Platform, Text, View } from 'react-native'
import { mono, rad, sized } from './base'

type Marks = Ruler['marks']

/** A text centred on a point of the track needs a box to stand in: Yoga cuts one in a box of no width, a browser lets it
 * out of it (and would scroll to the end of a wide one). */
const SPAN = Platform.OS === 'web' ? 0 : 160
export const centred = (pct: number) => ({
  position: 'absolute' as const,
  left: `${pct}%` as const,
  width: SPAN,
  marginLeft: -SPAN / 2,
  alignItems: 'center' as const,
  overflow: 'visible' as const,
})

/** The ticks on the track; none at its very ends. `fill`: the filled part, 0–100. */
export function MarkTicks({
  t,
  marks,
  fill,
  middle,
  tall,
}: {
  t: Theme
  marks: Marks
  fill: { from: number; to: number }
  /** Half the height of the track. */
  middle: number
  /** The Fader's: lines, longer for a mark with a label. */
  tall?: boolean
}) {
  return (
    marks
      // None under a handle, or where the fill starts.
      .filter((m) => m.at > 0 && m.at < 100 && m.at !== fill.from && m.at !== fill.to)
      .map((m) => {
        const [w, h, opacity] = !tall ? [3, 3, 0.6] : m.label ? [3, 24, 0.9] : [2, 12, 0.5]
        return (
          <View
            key={m.value}
            pointerEvents="none"
            style={sized(t, {
              position: 'absolute',
              left: `${m.at}%`,
              top: middle - h / 2,
              marginLeft: -w / 2,
              width: w,
              height: h,
              // over the fill they take its ink
              borderRadius: tall ? rad(t, 2) : 1.5,
              backgroundColor: m.at > fill.from && m.at < fill.to ? t.onPrimary : t.onVar,
              opacity,
            })}
          />
        )
      })
  )
}

export function MarkLabels({ t, marks, tall }: { t: Theme; marks: Marks; tall?: boolean }) {
  if (!marks.some((m) => m.label)) return null
  const text = sized(t, { ...mono(tall ? 600 : 400), fontSize: tall ? 12 : 11, color: t.onVar })
  return (
    // The slider says its value itself.
    <View aria-hidden pointerEvents="none">
      {/* The labels stand out of the flow; this one keeps the room for them. */}
      <Text style={text}> </Text>
      {marks.map((m) => {
        if (!m.label) return null
        const [first, last] = [m.at <= 0, m.at >= 100]
        const at = first ? { position: 'absolute' as const, left: 0 } : { position: 'absolute' as const, right: 0 }
        return (
          <View key={m.value} style={first || last ? at : centred(m.at)}>
            {/* A box of its own: a browser holds a text of one line to the width of the box it is in, and that is 0. */}
            <View>
              <Text numberOfLines={1} style={[text, tall && !first && !last ? { color: t.on } : null]}>
                {m.label}
              </Text>
            </View>
          </View>
        )
      })}
    </View>
  )
}
