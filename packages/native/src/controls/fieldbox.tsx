// The frame the text-like fields share: a label, a 44px pill, and an error or helper line. Not part of the public API.
import type { ReactNode, Ref } from 'react'
import {
  Pressable,
  Text,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { pstate, ui, rad } from './base'
import type { HandleProps } from '../system'

/** react-native-web draws a focus outline on inputs; the ring is ours. */
export const NO_OUTLINE = { outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle

export function Caption({ t, label, required }: { t: Theme; label: string; required?: boolean }) {
  return (
    <Text style={{ ...ui(600), fontSize: 13.5, color: t.on }}>
      {label}
      {required ? <Text style={{ color: t.crit }}> *</Text> : null}
    </Text>
  )
}

export function Helper({ t, err, children }: { t: Theme; err?: boolean; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {err ? <Icon name="error" filled size={15} color={t.crit} /> : null}
      <Text style={{ ...ui(400), fontSize: 12, color: err ? t.crit : t.onVar }}>{children}</Text>
    </View>
  )
}

export const ring = (c: string | false | undefined) => ({ borderWidth: 2, borderColor: c || 'transparent' })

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

/** What the fields built on FieldBox take besides their own props. */
export interface FieldProps extends InputAccess {
  /** Text above the field, and its accessible name. */
  label?: string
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
  onPress,
  end,
  endPad = 12,
  below,
  box,
  handle,
  children,
}: Omit<FieldProps, 't' | 'placeholder' | keyof InputAccess> & {
  t: Theme
  focus?: boolean
  onPress: () => void
  end?: ReactNode
  /** Room after `end`: less when it is a button. */
  endPad?: number
  below?: ReactNode
  box: ViewStyle
  handle: HandleProps
  children: ReactNode
}) {
  return (
    <View {...handle} style={[{ gap: 7, alignSelf: 'stretch' }, box]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      <Pressable
        accessible={false}
        tabIndex={-1}
        disabled={disabled}
        onPress={onPress}
        style={(s) => ({
          height: 44,
          borderRadius: rad(t, 14),
          backgroundColor: !disabled && pstate(s).hovered ? t.s3 : t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingLeft: icon ? 10 : 12,
          paddingRight: endPad,
          opacity: disabled ? 0.45 : 1,
          ...ring(error ? t.crit : focus && t.primary),
        })}
      >
        {icon ? <Icon name={icon} size={19} color={t.onVar} /> : null}
        {children}
        {end}
      </Pressable>
      {below}
      {error ? (
        <Helper t={t} err>
          {error}
        </Helper>
      ) : helper ? (
        <Helper t={t}>{helper}</Helper>
      ) : null}
    </View>
  )
}
