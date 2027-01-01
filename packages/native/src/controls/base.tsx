// Shared plumbing for the React Native controls — the RN twins of @unspoken/vessel-ui's controls. Same names, same
// props, same geometry; colours come from the Theme (explicit `t` → nearest VesselProvider → palenight dark)
// instead of CSS vars, and hover/press come from Pressable's state instead of :hover/:active.
import {
  Children,
  createContext,
  useContext,
  type ReactNode,
  type Ref,
  type RefCallback,
  type RefObject,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  type AccessibilityActionEvent,
  type AccessibilityRole,
  type AccessibilityState,
  Animated,
  type GestureResponderEvent,
  I18nManager,
  Platform,
  Pressable,
  type PressableStateCallbackType,
  type StyleProp,
  StyleSheet,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { FONT, getTheme, type Theme } from '@unspoken/vessel-ui-core'
import { boxStyle, handleProps, type StyleProps } from '../system'
import { springTo, useReducedMotion, useSprungShape } from './motion'
import { useOptionalTheme, withKnobs } from '../theme/VesselProvider'

/** The theme a control paints with: an explicit `t` (with the sizes of the nearest VesselProvider), else the nearest VesselProvider, else palenight dark. */
export function useT(t?: Theme): Theme {
  const ctx = useOptionalTheme()
  return useMemo(() => (t ? withKnobs(t, ctx) : (ctx ?? getTheme('palenight', 'dark'))), [t, ctx])
}

const knob = (t: Theme, font: boolean) => (t.scale ?? 1) * (font ? (t.fontScale ?? 1) : 1)

/** A size under the `scale` of the VesselProvider. */
export const px = (t: Theme, n: number) => n * (t.scale ?? 1)

const TEXT = /^(fontSize|lineHeight|letterSpacing)$/
const SIZE =
  /^((min|max)?(Width|Height)|width|height|padding.*|margin.*|gap|(row|column)Gap|top|left|right|bottom|start|end|border.*Radius)$/

/**
 * A control's own style under the `scale` and `fontScale` of the VesselProvider: every number that is a size grows, but
 * lines, shadows and animated values. Not for what the app gives (`boxStyle`) or what was measured on the screen.
 */
export function sized<const S extends object>(t: Theme, style: S): S {
  const [size, text] = [knob(t, false), knob(t, true)]
  if (size === 1 && text === 1) return style
  return Object.fromEntries(
    Object.entries(style).map(([k, v]) => [
      k,
      typeof v !== 'number' ? v : TEXT.test(k) ? v * text : SIZE.test(k) ? v * size : v,
    ]),
  ) as S
}

/** A corner radius under the `radiusScale` of the VesselProvider. Circles (a radio, a status dot) stay as they are. */
export const rad = (t: Theme, n: number) => n * (t.radiusScale ?? 1)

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
  /** What else it does, from the screen reader's menu; `onAction` gets the name. */
  actions?: { name: string; label: string }[]
  onAction?: (name: string) => void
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
export function a11yProps(
  { role = 'button', label, state = {}, current, accessible, actions, onAction }: A11y = {},
  disabled?: boolean,
) {
  const base = {
    accessible,
    accessibilityRole: role,
    accessibilityLabel: label,
    ...(actions?.length && {
      accessibilityActions: actions,
      onAccessibilityAction: (e: AccessibilityActionEvent) => onAction?.(e.nativeEvent.actionName),
    }),
  }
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

/**
 * For a control whose pressable lies under its content (`Card`, `ListRow`): presses on what only shows fall through to
 * it (`none`), and a row that also holds other controls leaves theirs to them (`boxNone`). From a style sheet:
 * react-native-web writes a plain style object inline, where `box-none` is no CSS value.
 */
export const TOUCH = StyleSheet.create({ none: { pointerEvents: 'none' }, boxNone: { pointerEvents: 'box-none' } })

/** Set by ToastRegion, which announces its toasts itself: a live region inside another would be read twice. */
export const InToastRegion = createContext(false)

/** Set by ContextMenu: a long press there opens its menu, and must not end as a press of the control it began on. */
export const InContextMenu = createContext(false)
const nothing = () => {}

/** Whether the app runs right to left (react-native-web keeps no `isRTL` of its own). */
export const isRtl = () => !!I18nManager.isRTL

/** Right to left, React Native takes a style's `left` for the right one, unless the app told it not to. */
export const swapsSides = () => isRtl() && I18nManager.doLeftAndRightSwapInRTL !== false

/** A place measured in the window, `x` from its left edge. */
export const fromLeft = (x: number) => (swapsSides() ? { right: x } : { left: x })

/** Whether a node is nothing but text (`a string`, `{n} visits`): on a phone it must stand in a `<Text>`. */
export const isText = (node: ReactNode) => {
  const all = Children.toArray(node)
  return all.length > 0 && all.every((c) => typeof c === 'string' || typeof c === 'number')
}

/** The press spring of a control: its live state, the handlers that keep it (spread them on the Pressable) and the
 * `transform` that adds the scale to the caller's own. `layout`: the same view changes its size on a spring. */
export function usePressScale(scale: number, disabled?: boolean, layout = false) {
  const still = useReducedMotion()
  const inMenu = useContext(InContextMenu)
  const v = useRef(new Animated.Value(1)).current
  // An animated Pressable takes no style function, so the state it would pass is kept here.
  const [held, setHeld] = useState(false)
  const [hovered, setHovered] = useState(false)
  const press = (on: boolean) => () => {
    setHeld(on)
    springTo(v, on ? scale : 1, 'fast', still, layout)
  }
  return {
    state: { pressed: held && !disabled, hovered: hovered && !disabled } as PState,
    handlers: {
      onPressIn: press(true),
      onPressOut: press(false),
      onHoverIn: () => setHovered(true),
      onHoverOut: () => setHovered(false),
      onLongPress: inMenu ? nothing : undefined,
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
  grows,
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
  /** Its `flex` springs, too. */
  grows?: boolean
}) {
  const { state: s, handlers, transform: scaled } = usePressScale(scale, disabled, grows)
  const all: StyleProp<ViewStyle> = [style(s), boxStyle(box)]
  const { transform, ...look } = StyleSheet.flatten(all) ?? {}
  const shape = useSprungShape(look, grows)
  return (
    <AnimatedPressable
      {...handleProps(box)}
      {...a11yProps(a11y, disabled)}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      {...handlers}
      style={{ ...shape, transform: scaled(transform) }}
    >
      {typeof children === 'function' ? children(s) : children}
    </AnimatedPressable>
  )
}

/** One ref callback that feeds a control's own ref and the caller's, so neither takes the other's place. A callback
 * ref that returns a cleanup gets that on detach, not a `null` call. */
export function useMergedRef<T>(own: RefObject<T | null>, given: Ref<T> | undefined): RefCallback<T> {
  const undo = useRef<() => void>(undefined)
  return useCallback(
    (el: T | null) => {
      undo.current?.()
      undo.current = undefined
      own.current = el
      if (!el || !given) return
      if (typeof given === 'function') {
        const cleanup = given(el)
        undo.current = typeof cleanup === 'function' ? cleanup : () => void given(null)
      } else {
        given.current = el
        undo.current = () => {
          given.current = null
        }
      }
    },
    [own, given],
  )
}
