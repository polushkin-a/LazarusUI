// RN twin of web HueSlider: a 0–360° hue picker — Slider's labelled form on a rainbow track (the hue circle at one
// oklch lightness and chroma, in-gamut sRGB stops) under a 14×48 handle painted the picked hue and ringed in --vsl-on;
// the value text stays --vsl-on (the swatch is too faint for text on a light surface).
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import { oklch } from '@unspoken/vessel-ui-core'
import { hueStops, ruler } from '@unspoken/vessel-ui-core/internal'
import { View } from 'react-native'
import { Gradient } from '../components/Gradient'
import { isRtl, useT, rad, sized } from './base'
import { ControlFrame } from './fieldbox'
import { MarkLabels, MarkTicks } from './marks'
import { Readout, SliderHead, type SliderProps } from './slider'
import { sliderA11y } from './sliderA11y'
import { Bubble } from './sliderBubble'
import { Track, useSlide } from './track'

export function HueSlider({
  value: valueProp,
  defaultValue = 0,
  onChange: onChangeProp,
  onChangeEnd,
  step = 1,
  display,
  format = (v) => `${v}°`,
  label,
  readout = !label,
  marks,
  spacing,
  chroma = 0.15,
  lightness = 0.7,
  disabled,
  readOnly,
  t: tp,
  ...frame
}: Omit<SliderProps, 'min' | 'max' | 'compact' | 'inline' | 'icon' | 'origin' | 'color'> & {
  /** Hue in degrees, 0–360 (controlled); leave out (with `defaultValue`) for an uncontrolled slider. */
  value?: number
  /** Turns the hue into text (header, bubble, screen readers). Default `120°`. */
  format?: (v: number) => string
  /** Chroma of the track and the swatch (oklch, 0–0.37). Default 0.15. */
  chroma?: number
  /** Lightness of the track and the swatch (oklch, 0–1). Default 0.7. */
  lightness?: number
}) {
  const labels = useLabels('slider')
  const t = useT(tp)
  const scale = ruler({ min: 0, max: 360, step, marks, spacing })
  const [raw, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  const value = scale.within(raw)
  const {
    dragging: drag,
    press,
    nudge,
  } = useSlide({ value, ruler: scale, onChange, onChangeEnd, inert: disabled || readOnly })
  const said = display ?? format(value)
  const pct = scale.pct(value)
  const stops = hueStops(chroma, lightness)
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style }) => (
        <View {...handle} style={[sized(t, { opacity: disabled ? 0.4 : 1, gap: 6, width: '100%' }), style]}>
          {label ? <SliderHead t={t} label={label} value={said} color={t.on} /> : null}
          <View style={sized(t, { flexDirection: 'row', alignItems: 'flex-start', gap: 12 })}>
            <View style={sized(t, { flex: 1, gap: 6 })}>
              <Track
                press={press}
                {...sliderA11y(frame['aria-label'] ?? label ?? labels.name, scale, value, said, nudge)}
                accessibilityHint={frame.error ?? frame.helper}
                style={sized(t, { height: 48, justifyContent: 'center' })}
              >
                <View
                  pointerEvents="none"
                  style={sized(t, {
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 8,
                    height: 32,
                    borderRadius: rad(t, 16),
                    overflow: 'hidden',
                  })}
                >
                  <Gradient to="right" colors={isRtl() ? [...stops].reverse() : stops} />
                </View>
                <MarkTicks t={t} marks={scale.marks} fill={{ from: 0, to: 0 }} middle={24} />
                <View
                  pointerEvents="none"
                  style={sized(t, {
                    position: 'absolute',
                    left: `${pct}%`,
                    marginLeft: -7,
                    width: 14,
                    height: 48,
                    borderRadius: rad(t, 7),
                    borderWidth: 3,
                    borderColor: t.on,
                    backgroundColor: oklch(lightness, chroma, value),
                  })}
                />
                {drag ? <Bubble t={t} pct={pct} bottom={44} h={30} fs={13} px={10} text={said} /> : null}
              </Track>
              <MarkLabels t={t} marks={scale.marks} />
            </View>
            {readout ? (
              <View style={sized(t, { height: 48, justifyContent: 'center' })}>
                <Readout t={t} text={said} />
              </View>
            ) : null}
          </View>
        </View>
      )}
    </ControlFrame>
  )
}
