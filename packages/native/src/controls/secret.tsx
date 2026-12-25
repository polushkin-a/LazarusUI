// RN twin of web/components/secret — SecretField.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { maskSecret } from '@vessel-ui/core/internal'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, ui, useT, rad, px, sized } from './base'
import { BARE_INPUT, Caption, FieldNote, type InputAccess, inputWith, ring } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

function InlineText({
  t,
  crit,
  label,
  disabled,
  onPress,
}: {
  t: Theme
  crit?: boolean
  label: string
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      {...a11yProps({}, disabled)}
      disabled={disabled}
      onPress={onPress}
      style={(s) =>
        sized(t, {
          minHeight: 32,
          paddingHorizontal: 6,
          borderRadius: rad(t, 10),
          justifyContent: 'center',
          backgroundColor: pstate(s).hovered ? (crit ? t.critC : t.s3) : 'transparent',
        })
      }
    >
      <Text style={sized(t, { ...ui(700), fontSize: 13, color: crit ? t.crit : t.primary })}>{label}</Text>
    </Pressable>
  )
}

/** Secret field: when set shows the first 4 chars (of a long one) + dots with inline Edit / Remove; editing is a
 * masked input with a reveal toggle. */
export function SecretField({
  label,
  value: valueProp,
  defaultValue = '',
  onChange: onChangeProp,
  placeholder,
  helper,
  error,
  required,
  disabled,
  defaultEditing,
  labels: own,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: {
  label?: string
  /** The secret (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled field. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  placeholder?: string
  /** A quiet note below. */
  helper?: string
  /** A red message below, in place of `helper`. */
  error?: string
  /** Adds a red `*` after the label. */
  required?: boolean
  disabled?: boolean
  /** Start in edit mode (default: only when empty). */
  defaultEditing?: boolean
  /** Button labels, as on the DOM field. */
  labels?: LabelsOf<'secretField'>
  t?: Theme
} & InputAccess &
  StyleProps) {
  const t = useT(tp)
  const labels = useLabels('secretField', own)
  const [value, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  const [editingOwn, setEditing] = useState(defaultEditing ?? value === '')
  // Nothing to mask once the secret is cleared — by Remove or by the app: an empty value opens the input, and it
  // stays open while the new secret is typed (until the field loses focus), not only while it is empty.
  if (value === '' && !editingOwn) setEditing(true)
  const editing = editingOwn || value === ''
  const [reveal, setReveal] = useState(false)
  const [focus, setFocus] = useState(false)
  const masked = maskSecret(value)
  const pill = {
    minHeight: 44,
    borderRadius: rad(t, 14),
    opacity: disabled ? 0.45 : 1,
    backgroundColor: t.s2,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingLeft: 12,
    paddingRight: 6,
  }
  return (
    <View {...handleProps(box)} style={[sized(t, { gap: 7, alignSelf: 'stretch' }), boxStyle(box)]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      {editing ? (
        <View style={sized(t, { ...pill, ...ring(error ? t.crit : focus && t.primary) })}>
          <TextInput
            ref={inputRef}
            {...inputWith(
              {
                value,
                accessibilityLabel: label ?? placeholder,
                accessibilityHint: error ?? helper,
                ...ariaState({ disabled: !!disabled }),
                editable: !disabled,
                secureTextEntry: !reveal,
                // A key or a token: nothing to capitalise, correct, suggest or fill in.
                autoCapitalize: 'none',
                autoCorrect: false,
                spellCheck: false,
                autoComplete: 'off',
                placeholder,
                placeholderTextColor: t.onVar,
                onChangeText: onChange,
                onFocus: () => setFocus(true),
                onBlur: () => {
                  setFocus(false)
                  if (value) setEditing(false)
                },
                // the placeholder reads in the UI face, a typed secret in mono (as the DOM's ::placeholder)
                style: sized(t, {
                  flex: 1,
                  minWidth: 0,
                  ...(value ? mono(400) : ui(400)),
                  fontSize: 14,
                  letterSpacing: value ? 0.5 : 0,
                  color: t.on,
                  ...BARE_INPUT,
                }),
              },
              inputProps,
            )}
          />
          {value ? (
            <Pressable
              {...a11yProps({ label: reveal ? labels.hide : labels.show })}
              onPress={() => setReveal((r) => !r)}
              style={(s) =>
                sized(t, {
                  width: 36,
                  height: 36,
                  borderRadius: rad(t, 18),
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: pstate(s).hovered ? t.s3 : 'transparent',
                })
              }
            >
              <Icon name={reveal ? 'visibility_off' : 'visibility'} size={px(t, 19)} color={t.onVar} />
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={sized(t, { ...pill, ...ring(error && t.crit) })}>
          <Text
            numberOfLines={1}
            accessibilityLabel={label}
            accessibilityHint={error ?? helper}
            style={sized(t, { flex: 1, minWidth: 0, ...mono(400), fontSize: 14, letterSpacing: 0.56, color: t.on })}
          >
            {masked}
          </Text>
          <InlineText t={t} disabled={disabled} label={labels.edit} onPress={() => setEditing(true)} />
          <InlineText
            t={t}
            crit
            disabled={disabled}
            label={labels.remove}
            onPress={() => {
              setEditing(true) // the new secret is typed here: its first key must not mask it again
              onChange('')
            }}
          />
        </View>
      )}
      <FieldNote t={t} error={error} helper={helper} />
    </View>
  )
}
