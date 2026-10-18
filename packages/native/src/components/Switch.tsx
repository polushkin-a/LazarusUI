import { useRef, useEffect } from 'react'
import { Pressable, Animated } from 'react-native'
import type { Theme } from '../theme'
import styled from 'styled-components/native'

const StyledPressable = styled(Pressable)<{ $disabled: boolean }>`
  opacity: ${(props) => (props.$disabled ? 0.4 : 1)};
`

const SwitchTrack = styled(Animated.View)`
  width: 40px;
  height: 24px;
  border-radius: 12px;
  border-width: 1px;
  justify-content: center;
`

const SwitchThumb = styled(Animated.View)`
  width: 18px;
  height: 18px;
  border-radius: 9px;
  shadow-color: #000;
  shadow-offset: 0px 1px;
  shadow-opacity: 0.15;
  shadow-radius: 1.5px;
`

export interface SwitchProps {
  t: Theme
  active: boolean
  onValueChange: (val: boolean) => void
  disabled?: boolean
}

export function Switch({ t, active, onValueChange, disabled = false }: SwitchProps) {
  const anim = useRef(new Animated.Value(active ? 1 : 0)).current

  useEffect(() => {
    Animated.timing(anim, {
      toValue: active ? 1 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start()
  }, [active])

  const trackBg = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [t.track, t.primary],
  })

  const thumbTranslateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 18], // Track width 40, border 1, thumb 18, so range is 2 to 18
  })

  return (
    <StyledPressable onPress={() => !disabled && onValueChange(!active)} disabled={disabled} $disabled={disabled}>
      <SwitchTrack
        style={{
          backgroundColor: trackBg,
          borderColor: active ? 'transparent' : t.outline,
        }}
      >
        <SwitchThumb
          style={{
            backgroundColor: active ? t.onPrimary : t.onVar,
            transform: [{ translateX: thumbTranslateX }],
          }}
        />
      </SwitchTrack>
    </StyledPressable>
  )
}
