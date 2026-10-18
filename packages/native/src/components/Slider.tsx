import { useState } from 'react'
import { View, Platform, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native'
import type { Theme } from '../theme'

export interface SliderProps {
  t: Theme
  value: number
  onValueChange: (val: number) => void
  min?: number
  max?: number
  step?: number
  style?: StyleProp<ViewStyle>
}

export function Slider({ t, value, onValueChange, min = 0, max = 100, step = 1, style }: SliderProps) {
  const [trackWidth, setTrackWidth] = useState(0)

  if (Platform.OS === 'web') {
    // A plain DOM range input — full-width, themed via accentColor. styled-components/native does
    // not emit real CSS for a DOM tag on web, so its `width:100%` never applied and the input
    // collapsed to the thumb's 18px. This matches the PC prototype's slider exactly.
    return (
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e: { target: { value: string } }) => onValueChange(Number(e.target.value))}
        style={{ width: '100%', height: 6, accentColor: t.primary, cursor: 'pointer', ...(style as object) }}
      />
    )
  }

  // Pure React Native fall-back with touch handlers
  const handleTouch = (evt: GestureResponderEvent) => {
    if (trackWidth <= 0) return
    const touchX = evt.nativeEvent.locationX
    const pct = Math.max(0, Math.min(1, touchX / trackWidth))
    const rawVal = min + pct * (max - min)
    const steppedVal = Math.round(rawVal / step) * step
    onValueChange(Math.max(min, Math.min(max, steppedVal)))
  }

  const activePct = (value - min) / (max - min)

  return (
    <View
      style={[{ width: '100%', paddingVertical: 10 }, style]}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      onTouchStart={handleTouch}
      onTouchMove={handleTouch}
    >
      <View style={{ height: 6, borderRadius: 3, backgroundColor: t.track, justifyContent: 'center' }}>
        {/* Active filled track segment */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            width: `${activePct * 100}%`,
            height: 6,
            borderRadius: 3,
            backgroundColor: t.primary,
          }}
        />
        {/* Thumb */}
        <View
          style={{
            position: 'absolute',
            left: `${activePct * 100}%`,
            marginLeft: -9,
            width: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: t.primary,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 3,
            elevation: 3,
          }}
        />
      </View>
    </View>
  )
}
