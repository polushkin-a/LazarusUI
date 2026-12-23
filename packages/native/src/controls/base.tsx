// Shared plumbing for the React Native controls — the RN twins of @vessel-ui/web's controls. Same names, same
// props, same canon geometry; colours come from the Theme (explicit `t` → nearest ThemeProvider → palenight dark)
// instead of CSS vars, and hover/press come from Pressable's state instead of :hover/:active.
import { Children, createContext, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  type AccessibilityRole,
  type AccessibilityState,
  Animated,
  Easing,
  type GestureResponderEvent,
  I18nManager,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  type PressableStateCallbackType,
  type StyleProp,
  StyleSheet,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { clamp, FONT, getTheme, snapToStep, type Theme } from '@vessel-ui/core'
import { boxStyle, type StyleProps } from '../system'
import { useOptionalTheme } from '../theme/ThemeProvider'

/** The theme a control paints with: an explicit `t`, else the nearest ThemeProvider, else palenight dark. */
export function useT(t?: Theme): Theme {
  const ctx = useOptionalTheme()
  return t ?? ctx ?? getTheme('palenight', 'dark')
}

/** Pressable state incl. the web-only `hovered` flag react-native-web adds (always false on a phone). */
export type PState = { pressed: boolean; hovered: boolean }
export const pstate = (s: PressableStateCallbackType): PState => ({
  pressed: s.pressed,
  hovered: !!(s as { hovered?: boolean }).hovered,
})

/** Onest / Geist Mono by weight (the family name carries the weight on native). */
const UI = { 400: FONT.ui, 500: FONT.uiMedium, 600: FONT.uiSemi, 700: FONT.uiBold, 800: FONT.uiExtra }
const MONO = { 400: FONT.monoReg, 500: FONT.monoMedium, 600: FONT.monoSemi, 700: FONT.monoBold }
export const ui = (w: keyof typeof UI = 500): TextStyle => ({
  fontFamily: UI[w],
  fontWeight: String(w) as TextStyle['fontWeight'],
})
export const mono = (w: keyof typeof MONO = 700): TextStyle => ({
  fontFamily: MONO[w],
  fontWeight: String(w) as TextStyle['fontWeight'],
})

/** What a screen reader hears for a pressable: its role (default `button`), name and state. */
export interface A11y {
  role?: AccessibilityRole
  label?: string
  state?: AccessibilityState
  /** The button of the page one is on. */
  current?: boolean
  /** `false` leaves the pressable out of the accessibility tree so the controls inside it are reached one by one. */
  accessible?: boolean
}
/**
 * A state as `aria-*` props: what React Native (≥ 0.71) and react-native-web both read — the web no longer maps
 * `accessibilityState`. Unset fields stay out.
 */
export function ariaState(s: AccessibilityState) {
  const out: Record<string, boolean | 'mixed'> = {}
  if (s.disabled !== undefined) out['aria-disabled'] = s.disabled
  if (s.selected !== undefined) out['aria-selected'] = s.selected
  if (s.checked !== undefined) out['aria-checked'] = s.checked
  if (s.busy !== undefined) out['aria-busy'] = s.busy
  if (s.expanded !== undefined) out['aria-expanded'] = s.expanded
  return out
}
/** `aria-value*` props (React Native and the web read them; the web ignores `accessibilityValue`). */
export function ariaValue(v: { min?: number; max?: number; now?: number; text?: string } | undefined) {
  return v ? { 'aria-valuemin': v.min, 'aria-valuemax': v.max, 'aria-valuenow': v.now, 'aria-valuetext': v.text } : {}
}

/** Spread on a Pressable: the role, name and state (with `disabled`) as React Native's accessibility props. */
export function a11yProps({ role = 'button', label, state = {}, current, accessible }: A11y = {}, disabled?: boolean) {
  const base = { accessible, accessibilityRole: role, accessibilityLabel: label }
  if (Platform.OS !== 'web' || (role !== 'button' && role !== 'togglebutton'))
    return { ...base, ...ariaState({ disabled: !!disabled, selected: current, ...state }) }
  // ARIA knows no selected button and no "togglebutton": in the browser a button that is on is a pressed one.
  const { selected, checked = selected, ...rest } = state
  return {
    ...base,
    accessibilityRole: 'button' as const,
    ...ariaState({ disabled: !!disabled, ...rest }),
    ...(checked === undefined ? {} : { 'aria-pressed': checked }),
    ...(current ? { 'aria-current': 'page' } : {}),
  }
}

/** A `transform` as the list Animated extends: React Native also takes it as a CSS-like string. */
function transformList(t: ViewStyle['transform']): unknown[] {
  if (typeof t !== 'string') return [...(t ?? [])]
  return [...t.matchAll(/(\w+)\(([^)]*)\)/g)].flatMap(([, name = '', args = '']): object[] => {
    const v = args.split(',').map((a) => (/^-?[\d.]+(px)?$/.test(a.trim()) ? Number.parseFloat(a) : a.trim()))
    if (name === 'translate') return [{ translateX: v[0] }, { translateY: v[1] ?? 0 }]
    return [{ [name]: name === 'matrix' ? v : v[0] }]
  })
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/** For what is dragged: with a mouse (react-native-web) the drag would select text, and the next one drag that text. */
export const NO_SELECT = (Platform.OS === 'web' ? { userSelect: 'none' } : {}) as ViewStyle

/** Set by ToastRegion, which announces its toasts itself: a live region inside another would be read twice. */
export const InToastRegion = createContext(false)

/** Whether the app runs right to left (react-native-web keeps no `isRTL` of its own). */
export const isRtl = () => !!I18nManager.isRTL

/** Whether a node is nothing but text (`a string`, `{n} visits`): on a phone it must stand in a `<Text>`. */
export const isText = (node: ReactNode) => {
  const all = Children.toArray(node)
  return all.length > 0 && all.every((c) => typeof c === 'string' || typeof c === 'number')
}

/** The press spring of a control: its live state, the handlers that keep it (spread them on the Pressable) and the
 * `transform` that adds the scale to the caller's own. */
export function usePressScale(scale: number, disabled?: boolean) {
  const v = useRef(new Animated.Value(1)).current
  // An animated Pressable takes no style function, so the state it would pass is kept here.
  const [held, setHeld] = useState(false)
  const [hovered, setHovered] = useState(false)
  const press = (on: boolean) => () => {
    setHeld(on)
    Animated.spring(v, { toValue: on ? scale : 1, useNativeDriver: false, speed: 40, bounciness: 8 }).start()
  }
  return {
    state: { pressed: held && !disabled, hovered: hovered && !disabled } as PState,
    handlers: {
      onPressIn: press(true),
      onPressOut: press(false),
      onHoverIn: () => setHovered(true),
      onHoverOut: () => setHovered(false),
    },
    transform: (own?: ViewStyle['transform']) => [...transformList(own), { scale: v }] as never,
  }
}

/**
 * A Pressable that squishes on a spring while held (scale .94, corners square off) — the RN twin of the
 * DOM's `:active { transform: scale(); border-radius }`. `style` gets the live press/hover state. One view carries the
 * scale, the control's style and the caller's (`box`), so a caller's size, margin and paint land on the same box.
 */
export function Squish({
  scale = 0.94,
  disabled,
  onPress,
  style,
  children,
  hitSlop,
  box = {},
  a11y,
}: {
  scale?: number
  disabled?: boolean
  onPress?: (e: GestureResponderEvent) => void
  style: (s: PState) => StyleProp<ViewStyle>
  children: ReactNode | ((s: PState) => ReactNode)
  hitSlop?: number
  /** The caller's style and layout props, over `style`. */
  box?: StyleProps
  /** Role (default `button`), name and state for screen readers. */
  a11y?: A11y
}) {
  const { state: s, handlers, transform: scaled } = usePressScale(scale, disabled)
  const all: StyleProp<ViewStyle> = [style(s), boxStyle(box)]
  const { transform, ...look } = StyleSheet.flatten(all) ?? {}
  return (
    <AnimatedPressable
      {...a11yProps(a11y, disabled)}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      {...handlers}
      style={{ ...look, transform: scaled(transform) }}
    >
      {typeof children === 'function' ? children(s) : children}
    </AnimatedPressable>
  )
}

/** The system's "reduce motion" setting, live (iOS / Android settings; `prefers-reduced-motion` on the web). */
export function useReducedMotion(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled?.().then(
      (v) => live && setOn(v),
      () => {},
    )
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setOn)
    return () => {
      live = false
      sub?.remove()
    }
  }, [])
  return on
}

/**
 * A looping 0→1 Animated value (keyframe stand-in for the DOM's vslPulse / vslIndet / vslWave). With "reduce motion"
 * on it doesn't loop: it holds `rest`, the frame that reads best standing still.
 */
export function useLoop(ms: number, run = true, yoyo = false, rest = 0): Animated.Value {
  const v = useRef(new Animated.Value(0)).current
  const still = useReducedMotion()
  useEffect(() => {
    if (!run) return
    if (still) {
      v.setValue(rest)
      return () => v.setValue(0)
    }
    const a = Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false })
    const loop = yoyo
      ? Animated.loop(
          Animated.sequence([
            a,
            Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.linear, useNativeDriver: false }),
          ]),
        )
      : Animated.loop(a)
    loop.start()
    return () => {
      loop.stop()
      v.setValue(0)
    }
  }, [ms, run, yoyo, rest, still, v])
  return v
}

/** State that the parent owns when it passes `value`, and the component keeps itself (from `initial`) when it
 * doesn't. */
export function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [own, setOwn] = useState(initial)
  const set = (v: T) => {
    if (value === undefined) setOwn(v)
    onChange?.(v)
  }
  return [value === undefined ? own : value, set]
}

/**
 * Horizontal drag along a track (Slider / VolumeFader): tap or drag sets the value; the responder keeps the drag
 * when the finger drifts off (the DOM's pointer capture). Children must be `pointerEvents="none"`.
 */
export function useTrack(
  min: number,
  max: number,
  step: number,
  onChange: ((v: number) => void) | undefined,
  setDrag: (d: boolean) => void,
) {
  const w = useRef(1)
  const origin = useRef(0)
  const at = (pageX: number) => {
    const f = clamp((pageX - origin.current) / w.current, 0, 1)
    onChange?.(snapToStep(min + f * (max - min), min, max, step))
  }
  return {
    onLayout: (e: LayoutChangeEvent) => {
      w.current = Math.max(1, e.nativeEvent.layout.width)
    },
    onStartShouldSetResponder: () => !!onChange,
    onMoveShouldSetResponder: () => !!onChange,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      origin.current = e.nativeEvent.pageX - e.nativeEvent.locationX
      setDrag(true)
      at(e.nativeEvent.pageX)
    },
    onResponderMove: (e: GestureResponderEvent) => at(e.nativeEvent.pageX),
    onResponderRelease: () => setDrag(false),
    onResponderTerminate: () => setDrag(false),
  }
}
