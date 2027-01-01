// RN twin of web/components/secret — SecretField.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { useEffect, useRef, useState } from 'react'
import { Platform, Pressable, Text, TextInput, type TextInputInstance, View, type ViewInstance } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { maskSecret } from '@unspoken/vessel-ui-core/internal'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, ui, useMergedRef, useT, rad, px, sized } from './base'
import { BARE_INPUT, Caption, FieldNote, KEEP_FOCUS, type InputAccess, inputWith, ring } from './fieldbox'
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
  'aria-label': ariaLabel,
  value: valueProp,
  defaultValue = '',
  onChange: onChangeProp,
  placeholder,
  helper,
  error,
  required,
  disabled,
  defaultEditing,
  visibleChars = 4,
  labels: own,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: {
  label?: string
  /** Names the field without a visible label; else its placeholder does. */
  'aria-label'?: string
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
  /** How many leading characters stay visible when masked (only on a secret at least 3× as long). Default 4. */
  visibleChars?: number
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
  // Turned off while it shows the secret, it hides it.
  if (disabled && reveal) setReveal(false)
  // Edit and Remove open the input to type in at once.
  const input = useRef<TextInputInstance>(null)
  const inputRefs = useMergedRef(input, inputRef)
  const pillRef = useRef<ViewInstance>(null)
  const focusInput = useRef(false)
  useEffect(() => {
    if (editing && focusInput.current) input.current?.focus()
    focusInput.current = false
  }, [editing])
  const edit = () => {
    focusInput.current = true
    setEditing(true)
  }
  // Leaving the pill (not, in a browser, moving from the input to the eye) masks a set secret again.
  const leave = (e: { nativeEvent: unknown }) => {
    const to = (e.nativeEvent as { relatedTarget?: Node | null } | undefined)?.relatedTarget
    if (Platform.OS === 'web' && to && (pillRef.current as unknown as HTMLElement)?.contains(to)) return
    setFocus(false)
    setReveal(false)
    if (value) setEditing(false)
  }
  const masked = maskSecret(value, visibleChars)
  const pill = {
    minHeight: 44,
    borderRadius: rad(t, 14),
    opacity: disabled ? 0.45 : 1,
    backgroundColor: t.s2,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  }
  return (
    <View {...handleProps(box)} style={[sized(t, { gap: 7, alignSelf: 'stretch' }), boxStyle(box)]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      {editing ? (
        <View ref={pillRef} style={sized(t, { ...pill, ...ring(t, error ? t.crit : focus && t.primary, 12, 6) })}>
          <TextInput
            ref={inputRefs}
            {...inputWith(
              {
                value,
                accessibilityLabel: ariaLabel ?? label ?? placeholder,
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
                onBlur: leave,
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
              {...a11yProps({ label: reveal ? labels.hide : labels.show }, disabled)}
              disabled={disabled}
              onPress={() => setReveal((r) => !r)}
              onBlur={leave}
              {...KEEP_FOCUS}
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
        <View style={sized(t, { ...pill, ...ring(t, error && t.crit, 12, 6) })}>
          <Text
            numberOfLines={1}
            accessibilityLabel={ariaLabel ?? label}
            accessibilityHint={error ?? helper}
            style={sized(t, { flex: 1, minWidth: 0, ...mono(400), fontSize: 14, letterSpacing: 0.56, color: t.on })}
          >
            {masked}
          </Text>
          <InlineText t={t} disabled={disabled} label={labels.edit} onPress={edit} />
          <InlineText
            t={t}
            crit
            disabled={disabled}
            label={labels.remove}
            onPress={() => {
              edit() // the new secret is typed here: its first key must not mask it again
              onChange('')
            }}
          />
        </View>
      )}
      <FieldNote t={t} error={error} helper={helper} />
    </View>
  )
}
