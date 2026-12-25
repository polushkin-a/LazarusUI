// RN twins of web/components/fieldlabel and note — FieldLabel, FieldText, Note.
import { useControlled } from '@vessel-ui/core/react'
import { useState } from 'react'
import { Text, TextInput, type TextInputInstance, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { ariaState, mono, ui, useT, rad, px, sized } from './base'
import { type InputProps, inputWith, BARE_INPUT } from './fieldbox'
import { boxStyle, type HandleProps, handleProps, type StyleProps } from '../system'

/** Section label (12.5/700 on-var) + an optional right-aligned kind tag. */
export function FieldLabel({ label, kind, t: tp, ...box }: { label: string; kind?: string; t?: Theme } & StyleProps) {
  const t = useT(tp)
  return (
    <View
      {...handleProps(box)}
      style={[sized(t, { flexDirection: 'row', alignItems: 'center', gap: 6 }), boxStyle(box)]}
    >
      <Text style={sized(t, { ...ui(700), fontSize: 12.5, color: t.onVar })}>{label}</Text>
      {kind ? (
        <Text style={sized(t, { marginStart: 'auto', ...mono(400), fontSize: 11, color: t.onVar })}>{kind}</Text>
      ) : null}
    </View>
  )
}

/** A 44px --vsl-s2 text pill (the DOM's styled <input>). RN takes `onChangeText` instead of an input event. */
export function FieldText({
  value: valueProp,
  defaultValue = '',
  placeholder,
  'aria-label': ariaLabel = placeholder,
  onChangeText,
  disabled,
  readOnly,
  inputProps,
  t: tp,
  ...box
}: {
  /** The text (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled field. */
  value?: string
  defaultValue?: string
  placeholder?: string
  /** Its name. Default: the placeholder. */
  'aria-label'?: string
  onChangeText?: (v: string) => void
  disabled?: boolean
  /** Shows the text, but can't be typed into. */
  readOnly?: boolean
  /** Everything else for the text input (`keyboardType`, `autoComplete`, `onSubmitEditing`, …). */
  inputProps?: InputProps
  t?: Theme
} & Omit<StyleProps, 'ref'> &
  HandleProps<TextInputInstance>) {
  const t = useT(tp)
  const [value, setValue] = useControlled(valueProp, defaultValue, onChangeText)
  const [focus, setFocus] = useState(false)
  return (
    <TextInput
      {...handleProps(box)}
      {...inputWith(
        {
          value,
          placeholder,
          accessibilityLabel: ariaLabel,
          placeholderTextColor: t.onVar,
          ...ariaState({ disabled: !!disabled }),
          editable: !disabled && !readOnly,
          onChangeText: setValue,
          onFocus: () => setFocus(true),
          onBlur: () => setFocus(false),
        },
        inputProps,
      )}
      style={[
        sized(t, {
          minHeight: 44,
          borderRadius: rad(t, 14),
          opacity: disabled ? 0.45 : 1,
          backgroundColor: t.s2,
          paddingHorizontal: 12,
          borderWidth: 2,
          borderColor: focus ? t.primary : 'transparent',
          ...ui(500),
          fontSize: 14,
          color: t.on,
          alignSelf: 'stretch',
          ...BARE_INPUT,
        }),
        boxStyle(box),
        inputProps?.style,
      ]}
    />
  )
}

export type NoteTone = 'info' | 'warn' | 'ok' | 'crit'

/** Note: a tinted info / warn / ok row with a leading icon. */
export function Note({
  tone = 'info',
  icon,
  children,
  t: tp,
  ...box
}: {
  tone?: NoteTone
  icon?: IconSource
  children: React.ReactNode
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const c = {
    info: { bg: t.s2, fg: t.onVar, icon: 'info' },
    warn: { bg: t.warnC, fg: t.warn, icon: 'warning' },
    ok: { bg: t.okC, fg: t.ok, icon: 'check_circle' },
    crit: { bg: t.critC, fg: t.crit, icon: 'error' },
  }[tone]
  return (
    <View
      {...handleProps(box)}
      style={[
        sized(t, {
          flexDirection: 'row',
          gap: 8,
          alignItems: 'flex-start',
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: rad(t, 14),
          backgroundColor: c.bg,
          alignSelf: 'stretch',
        }),
        boxStyle(box),
      ]}
    >
      <Icon name={icon ?? c.icon} filled size={px(t, 17)} color={c.fg} />
      <Text style={sized(t, { flex: 1, ...ui(400), fontSize: 12.5, lineHeight: 18, color: c.fg })}>{children}</Text>
    </View>
  )
}
