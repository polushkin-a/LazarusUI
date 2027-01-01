// The frame the text-like fields share: a label, a 44px pill, and an error or helper line. Not part of the public API.
import type { ReactNode, Ref } from 'react'
import {
  type KeyboardTypeOptions,
  Platform,
  Pressable,
  Text,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { pstate, ui, rad, px, sized } from './base'
import { boxStyle, type HandleProps, handleProps, type StyleProps } from '../system'

/** The keyboard for a number that is at least `min`: the decimal pad of iOS has no minus. */
export const numberKeyboard = (min: number): KeyboardTypeOptions =>
  min >= 0 ? 'decimal-pad' : Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'

/** What every text input in a pill starts from: no room of its own above and below (Android adds some), so the pill
 * decides its height; and no focus outline of react-native-web: the ring is ours. */
export const BARE_INPUT = {
  paddingVertical: 0,
  outlineStyle: 'none',
  outlineWidth: 0,
} as unknown as TextStyle

/** A mouse press on a part of a field (react-native-web) leaves focus in its input. */
export const KEEP_FOCUS = {
  onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(),
} as ViewProps

export function Caption({ t, label, required }: { t: Theme; label: string; required?: boolean }) {
  return (
    <Text style={sized(t, { ...ui(600), fontSize: 13.5, color: t.on })}>
      {label}
      {required ? <Text style={{ color: t.crit }}> *</Text> : null}
    </Text>
  )
}

export function Helper({ t, err, children }: { t: Theme; err?: boolean; children: ReactNode }) {
  return (
    <View style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 5 })}>
      {err ? <Icon name="error" filled size={px(t, 15)} color={t.crit} /> : null}
      <Text
        accessibilityLiveRegion={err ? 'polite' : undefined}
        style={sized(t, { flexShrink: 1, ...ui(400), fontSize: 12, color: err ? t.crit : t.onVar })}
      >
        {children}
      </Text>
    </View>
  )
}

/** The line under a control: its error, else its hint. */
export function FieldNote({ t, error, helper }: { t: Theme; error?: string; helper?: string }) {
  if (error)
    return (
      <Helper t={t} err>
        {error}
      </Helper>
    )
  return helper ? <Helper t={t}>{helper}</Helper> : null
}

/** The frame of a field: 1px of the theme's `edge`, or 2px of `c` while there is something to say (focus, an error).
 * `left` and `right` are its paddings: they give way to the frame, so what is inside stays where it is. */
export function ring(t: Theme, c: string | false | undefined, left: number, right = left) {
  const w = c ? 2 : 1
  return { borderWidth: w, borderColor: c || t.edge, paddingLeft: left + 2 - w, paddingRight: right + 2 - w }
}

/** What a control that is no text field takes from the frame of one. */
export interface ControlFrameProps {
  /** Text above the control, and its accessible name. */
  label?: string
  /** Names the control without a visible label. */
  'aria-label'?: string
  /** A red message below, in place of `helper`. */
  error?: string
  /** A quiet note below. */
  helper?: string
  /** Adds a red `*` after the label. */
  required?: boolean
}

interface ControlRoot {
  handle: HandleProps
  style: ViewStyle
  /** Names and describes the control: for the element with its role. */
  a11y: { accessibilityLabel?: string; accessibilityHint?: string }
}

/**
 * Draws a control in the frame of a field when its `props` have a `label`, `error` or `helper`, given a value or not:
 * an error that comes and goes doesn't rebuild the control. The caller's style, layout props, `ref`, `testID` and `id`
 * belong to whatever is outermost.
 */
export function ControlFrame({
  t,
  props,
  inline,
  children,
}: {
  t: Theme
  props: ControlFrameProps & StyleProps
  /** The control is as wide as its content. */
  inline?: boolean
  children: (root: ControlRoot) => ReactNode
}) {
  const { label, 'aria-label': name, error, helper, required, ...box } = props
  const a11y = { accessibilityLabel: name ?? label, accessibilityHint: error ?? helper }
  const handle = handleProps(box)
  if (!('label' in props || 'error' in props || 'helper' in props))
    return children({ handle, style: boxStyle(box), a11y })
  return (
    <View {...handle} style={[sized(t, { gap: 7, alignSelf: inline ? 'flex-start' : 'stretch' }), boxStyle(box)]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      {children({ handle: {}, style: {}, a11y })}
      <FieldNote t={t} error={error} helper={helper} />
    </View>
  )
}

/** What a caller may set on the text input inside a field: all but its value, which the field keeps. */
export type InputProps = Omit<TextInputProps, 'value' | 'defaultValue' | 'ref'>

type Handler = (...args: unknown[]) => unknown

/** The props of a field's text input with the caller's over them: a handler of both runs the caller's, then ours; a
 * disabled field stays so. */
export function inputWith(own: TextInputProps, given: InputProps | undefined): TextInputProps {
  if (!given) return own
  const all: Record<string, unknown> = { ...own, ...given, style: [own.style, given.style] }
  for (const [k, theirs] of Object.entries(given)) {
    const ours = own[k as keyof InputProps]
    if (typeof ours !== 'function') continue
    all[k] = (...args: unknown[]) => {
      if (typeof theirs === 'function') (theirs as Handler)(...args)
      ;(ours as Handler)(...args)
    }
  }
  return { ...all, editable: own.editable !== false && given.editable }
}

/** The way to the text input inside a field. */
export interface InputAccess {
  /** Everything else for the text input itself (`keyboardType`, `autoComplete`, `returnKeyType`, `onSubmitEditing`,
   * …). Handlers run besides the field's own. */
  inputProps?: InputProps
  /** The text input: to focus it, to clear it. */
  inputRef?: Ref<TextInputInstance>
}

/** The heights of a field: 44, 40 and 36. */
export type FieldSize = 'default' | 'medium' | 'small'
const FIELD_H: Record<FieldSize, number> = { default: 44, medium: 40, small: 36 }

/** What the fields built on FieldBox take besides their own props. */
export interface FieldProps extends InputAccess {
  /** Text above the field, and its accessible name. */
  label?: string
  /** Names the field without a visible label; else its placeholder does. */
  'aria-label'?: string
  /** Adds a red `*` after the label. */
  required?: boolean
  /** A quiet note below. */
  helper?: string
  /** A red message below, in place of `helper`. */
  error?: string
  /** Leading icon name. */
  icon?: IconSource
  placeholder?: string
  disabled?: boolean
  /** Shows its value, but can't be changed. */
  readOnly?: boolean
  size?: FieldSize
  t?: Theme
}

/** `children` is the text input; `end` stands after it; `below` between the pill and the note (a list). */
export function FieldBox({
  t,
  label,
  required,
  helper,
  error,
  icon,
  disabled,
  focus,
  size = 'default',
  onPress,
  start,
  end,
  endPad = 12,
  below,
  box,
  handle,
  children,
}: Omit<FieldProps, 't' | 'aria-label' | 'placeholder' | 'readOnly' | keyof InputAccess> & {
  t: Theme
  focus?: boolean
  onPress: () => void
  /** In place of the `icon`. */
  start?: ReactNode
  end?: ReactNode
  /** Room after `end`: less when it is a button. */
  endPad?: number
  below?: ReactNode
  box: ViewStyle
  handle: HandleProps
  children: ReactNode
}) {
  return (
    <View {...handle} style={[sized(t, { gap: 7, alignSelf: 'stretch' }), box]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      <Pressable
        accessible={false}
        tabIndex={-1}
        disabled={disabled}
        onPress={onPress}
        style={(s) =>
          sized(t, {
            minHeight: FIELD_H[size],
            borderRadius: rad(t, 14),
            backgroundColor: !disabled && pstate(s).hovered ? t.s3 : t.s2,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: disabled ? 0.45 : 1,
            ...ring(t, error ? t.crit : focus && t.primary, icon || start ? 10 : 12, endPad),
          })
        }
      >
        {start ?? (icon ? <Icon name={icon} size={px(t, 19)} color={t.onVar} /> : null)}
        {children}
        {end}
      </Pressable>
      {below}
      <FieldNote t={t} error={error} helper={helper} />
    </View>
  )
}
