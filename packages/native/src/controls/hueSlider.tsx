// RN twin of web HueSlider: a 0–360° hue picker — Slider's labelled form on a rainbow track (the hue circle at one
// oklch lightness and chroma, in-gamut sRGB stops) under a 14×48 handle painted the picked hue and ringed in --vsl-on;
// the value text stays --vsl-on (the swatch is too faint for text on a light surface).
import { useLabels } from '@vessel-ui/core/react'
import { oklch, type Theme } from '@vessel-ui/core'
import { hueStops } from '@vessel-ui/core/internal'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Gradient } from '../components/Gradient'
import { isRtl, mono, ui, useT, useTrack, NO_SELECT, rad } from './base'
import { sliderA11y } from './sliderA11y'
import { Bubble } from './sliderBubble'
import { boxStyle, handleProps, type StyleProps } from '../system'

export function HueSlider({
  value,
  onChange,
  step = 1,
  display,
  label,
  chroma = 0.15,
  lightness = 0.7,
  'aria-label': ariaLabel,
  disabled,
  t: tp,
  ...box
}: {
  /** Hue in degrees, 0–360. */
  value: number
  onChange: (v: number) => void
  step?: number
  /** The value as text (header, bubble, screen readers). Default `${value}°`. */
  display?: string
  /** A title row above with the value on the right. Also the accessible name. */
  label?: string
  /** Chroma of the track and the swatch (oklch, 0–0.37). Default 0.15. */
  chroma?: number
  /** Lightness of the track and the swatch (oklch, 0–1). Default 0.7. */
  lightness?: number
  /** Names the slider without a visible title. Default: `label`. */
  'aria-label'?: string
  disabled?: boolean
  t?: Theme
} & StyleProps) {
  const labels = useLabels('slider')
  const t = useT(tp)
  const [drag, setDrag] = useState(false)
  const said = display ?? `${value}°`
  const pct = (value / 360) * 100
  const swatch = oklch(lightness, chroma, value)
  const stops = hueStops(chroma, lightness)
  const track = useTrack(0, 360, step, disabled ? undefined : onChange, setDrag)
  const a11y = sliderA11y(ariaLabel ?? label ?? labels.name, 0, 360, step, value, said, disabled ? undefined : onChange)
  return (
    <View {...handleProps(box)} style={[{ opacity: disabled ? 0.4 : 1, gap: 6, width: '100%' }, boxStyle(box)]}>
      {label ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ ...ui(600), fontSize: 13.5, color: t.on }}>{label}</Text>
          <Text style={{ ...mono(700), fontSize: 20, letterSpacing: -1, color: t.on }}>{said}</Text>
        </View>
      ) : null}
      <View {...track} {...a11y} style={{ ...NO_SELECT, height: 48, justifyContent: 'center' }}>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 8,
            height: 32,
            borderRadius: rad(t, 16),
            overflow: 'hidden',
          }}
        >
          <Gradient to="right" colors={isRtl() ? [...stops].reverse() : stops} />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: `${pct}%`,
            marginLeft: -7,
            width: 14,
            height: 48,
            borderRadius: rad(t, 7),
            borderWidth: 3,
            borderColor: t.on,
            backgroundColor: swatch,
          }}
        />
        {drag ? <Bubble t={t} pct={pct} bottom={44} h={30} fs={13} px={10} text={said} /> : null}
      </View>
    </View>
  )
}
