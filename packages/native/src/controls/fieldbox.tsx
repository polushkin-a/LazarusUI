// The frame the text-like fields share: a label, a 44px pill, and an error or helper line. Not part of the public API.
import type { ReactNode } from 'react'
import { Pressable, Text, type TextStyle, View, type ViewStyle } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { pstate, ui } from './base'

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

/** What the fields built on FieldBox take besides their own props. */
export interface FieldProps {
  /** Text above the field, and its accessible name. */
  label?: string
  /** Adds a red `*` after the label. */
  required?: boolean
  /** A quiet note below. */
  helper?: string
  /** A red message below, in place of `helper`. */
  error?: string
  /** Leading icon name. */
  icon?: string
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
  children,
}: Omit<FieldProps, 't' | 'placeholder'> & {
  t: Theme
  focus?: boolean
  onPress: () => void
  end?: ReactNode
  /** Room after `end`: less when it is a button. */
  endPad?: number
  below?: ReactNode
  box: ViewStyle
  children: ReactNode
}) {
  return (
    <View style={[{ gap: 7, alignSelf: 'stretch' }, box]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      <Pressable
        accessible={false}
        tabIndex={-1}
        disabled={disabled}
        onPress={onPress}
        style={(s) => ({
          height: 44,
          borderRadius: 14,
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
