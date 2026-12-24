// The style and layout props every control takes on its root element — the React Native side of the web's `system.ts`.
import type { Ref } from 'react'
import { type DimensionValue, type StyleProp, StyleSheet, type ViewInstance, type ViewStyle } from 'react-native'

/** Layout props every control accepts — sizing, flex-item behaviour and outer spacing. */
export interface LayoutProps {
  /** Points, a percentage (`'100%'`) or `'auto'`. */
  width?: DimensionValue
  height?: DimensionValue
  minWidth?: DimensionValue
  maxWidth?: DimensionValue
  minHeight?: DimensionValue
  maxHeight?: DimensionValue
  flex?: number
  /** `flexGrow`; `true` = 1. */
  grow?: boolean | number
  /** `flexShrink`; `false` = 0. */
  shrink?: boolean | number
  /** `flexBasis`. */
  basis?: DimensionValue
  alignSelf?: ViewStyle['alignSelf']
  /** Outer spacing on every side; one side goes in `style` (`marginTop`, …). */
  margin?: DimensionValue
}

/** How an app or a test gets at the root element of a control. */
export interface HandleProps<Instance = ViewInstance> {
  /** The root element: to measure it, to scroll to it. The text input of a field has its own `inputRef`. */
  ref?: Ref<Instance>
  /** Finds the control in a test. */
  testID?: string
  /** The native id (`nativeID`). */
  id?: string
}

/** What every control accepts on its root element, on top of its own props. */
export interface StyleProps extends LayoutProps, HandleProps {
  /** Merged over the control's own style and the layout props. */
  style?: StyleProp<ViewStyle>
}

/** The `HandleProps` among the rest of a control's props, for its root element. Next to `boxStyle`, for its style. */
export const handleProps = <I>({ ref, testID, id }: HandleProps<I>): HandleProps<I> => ({ ref, testID, id })

const flexNum = (v: boolean | number | undefined) => (typeof v === 'boolean' ? Number(v) : v)

/** Layout props as a style. Unset ones stay out, so they never hide the control's own value. */
export function layoutStyle(p: LayoutProps): ViewStyle {
  const s: ViewStyle = {
    width: p.width,
    height: p.height,
    minWidth: p.minWidth,
    maxWidth: p.maxWidth,
    minHeight: p.minHeight,
    maxHeight: p.maxHeight,
    flex: p.flex,
    flexGrow: flexNum(p.grow),
    flexShrink: flexNum(p.shrink),
    flexBasis: p.basis ?? undefined,
    alignSelf: p.alignSelf,
    margin: p.margin,
  }
  for (const k of Object.keys(s) as (keyof ViewStyle)[]) if (s[k] == null) delete s[k]
  return s
}

const isSize = (v: DimensionValue | undefined) => v != null && v !== 'auto'

/** What the caller asked of a control's root: the layout props, then `style` over them. Goes last in its style list. */
export function boxStyle({ style, ...layout }: Omit<StyleProps, keyof HandleProps>): ViewStyle {
  const s: ViewStyle = { ...layoutStyle(layout), ...StyleSheet.flatten(style) }
  return {
    // An exact size wins over the control's own minimum.
    ...(isSize(s.width) ? { minWidth: 0 } : null),
    ...(isSize(s.height) ? { minHeight: 0 } : null),
    ...s,
  }
}

const PLACE =
  /^(m(in|ax)(Width|Height)|width|height|aspectRatio|flex(Grow|Shrink|Basis)?|alignSelf|margin.*|position|top|right|bottom|left|start|end|inset.*|zIndex|display)$/

/** `boxStyle` for a control drawn as a wrapper around its box: what places it in the parent, and what paints the box. */
export function splitBox(p: StyleProps): { place: ViewStyle; paint: ViewStyle } {
  const all = Object.entries(boxStyle(p))
  return {
    place: Object.fromEntries(all.filter(([k]) => PLACE.test(k))),
    paint: Object.fromEntries(all.filter(([k]) => !PLACE.test(k))),
  }
}
