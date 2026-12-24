// RN twin of web/components/textfield, secret and search — TextField, TextArea, SecretField, SearchBar.
// h44·r14·--vsl-s2 base; hover lifts to --vsl-s3; focus/error draw a 2px inner ring.
import { useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import { type Ref, useRef, useState } from 'react'
import { Platform, Pressable, Text, TextInput, type TextInputInstance, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { maskSecret } from '@vessel-ui/core/internal'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, ui, useMergedRef, useT, rad } from './base'
import { Caption, FieldBox, Helper, type InputAccess, type InputProps, inputWith, NO_OUTLINE, ring } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

export function TextField({
  label,
  'aria-label': ariaLabel,
  required,
  helper,
  error,
  value,
  placeholder,
  icon,
  suffix,
  maxLength,
  disabled,
  onChange,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: {
  label?: string
  /** Names the field without a visible label. */
  'aria-label'?: string
  required?: boolean
  helper?: string
  error?: string
  value: string
  placeholder?: string
  icon?: IconSource
  suffix?: string
  maxLength?: number
  disabled?: boolean
  onChange: (v: string) => void
  t?: Theme
} & InputAccess &
  StyleProps) {
  const t = useT(tp)
  const ref = useRef<TextInputInstance>(null)
  const [focus, setFocus] = useState(false)
  return (
    <FieldBox
      {...{ t, label, required, error, icon, disabled, focus }}
      helper={maxLength ? `${value.length} / ${maxLength}` : helper}
      onPress={() => ref.current?.focus()}
      end={suffix ? <Text style={{ ...ui(400), fontSize: 14, color: t.onVar }}>{suffix}</Text> : null}
      box={boxStyle(box)}
      handle={handleProps(box)}
    >
      <TextInput
        ref={useMergedRef(ref, inputRef)}
        {...inputWith(
          {
            value,
            placeholder,
            placeholderTextColor: t.onVar,
            maxLength,
            accessibilityLabel: ariaLabel ?? label ?? placeholder,
            accessibilityHint: error ?? helper,
            ...ariaState({ disabled: !!disabled }),
            editable: !disabled,
            onFocus: () => setFocus(true),
            onBlur: () => setFocus(false),
            onChangeText: onChange,
            // a value with a unit reads in mono
            style: {
              flex: 1,
              minWidth: 0,
              ...(suffix ? mono(400) : ui(400)),
              fontSize: 14,
              color: t.on,
              ...NO_OUTLINE,
            },
          },
          inputProps,
        )}
      />
    </FieldBox>
  )
}

/** Textarea: multi-line; a character counter appears while focused. */
export function TextArea({
  label,
  'aria-label': ariaLabel,
  value,
  placeholder,
  maxLength,
  error,
  onChange,
  textareaProps,
  textareaRef,
  t: tp,
  ...box
}: {
  label?: string
  /** Names the field without a visible label. */
  'aria-label'?: string
  value: string
  placeholder?: string
  /** Shows a `n / max` counter while focused and caps the length. */
  maxLength?: number
  error?: string
  onChange: (v: string) => void
  /** Everything else for the text input itself. Handlers run besides the field's own. */
  textareaProps?: InputProps
  /** The text input: to focus it, to clear it. */
  textareaRef?: Ref<TextInputInstance>
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [focus, setFocus] = useState(false)
  return (
    <View {...handleProps(box)} style={[{ gap: 7, alignSelf: 'stretch' }, boxStyle(box)]}>
      {label ? <Caption t={t} label={label} /> : null}
      <TextInput
        ref={textareaRef}
        {...inputWith(
          {
            multiline: true,
            value,
            maxLength,
            accessibilityLabel: ariaLabel ?? label ?? placeholder,
            accessibilityHint: error,
            placeholder,
            placeholderTextColor: t.onVar,
            onFocus: () => setFocus(true),
            onBlur: () => setFocus(false),
            onChangeText: onChange,
            textAlignVertical: 'top',
            style: {
              minHeight: 104,
              borderRadius: rad(t, 14),
              backgroundColor: t.s2,
              padding: 12,
              ...ui(400),
              fontSize: 14,
              lineHeight: 21,
              color: t.on,
              ...ring(error ? t.crit : focus && t.primary),
              ...NO_OUTLINE,
            },
          },
          textareaProps,
        )}
      />
      {error ? (
        <Helper t={t} err>
          {error}
        </Helper>
      ) : focus ? (
        <Helper t={t}>{`${value.length}${maxLength ? ` / ${maxLength}` : ''}`}</Helper>
      ) : null}
    </View>
  )
}

function InlineText({ t, crit, label, onPress }: { t: Theme; crit?: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable
      {...a11yProps()}
      onPress={onPress}
      style={(s) => ({
        height: 32,
        paddingHorizontal: 6,
        borderRadius: rad(t, 10),
        justifyContent: 'center',
        backgroundColor: pstate(s).hovered ? (crit ? t.critC : t.s3) : 'transparent',
      })}
    >
      <Text style={{ ...ui(700), fontSize: 13, color: crit ? t.crit : t.primary }}>{label}</Text>
    </Pressable>
  )
}

/** Secret field: when set shows the first 4 chars (of a long one) + dots with inline Edit / Remove; editing is a
 * masked input with a reveal toggle. */
export function SecretField({
  label,
  value,
  onChange,
  placeholder,
  helper,
  defaultEditing,
  labels: own,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: {
  label?: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  helper?: string
  defaultEditing?: boolean
  /** Button labels, as on the DOM field. */
  labels?: LabelsOf<'secretField'>
  t?: Theme
} & InputAccess &
  StyleProps) {
  const t = useT(tp)
  const labels = useLabels('secretField', own)
  const [editingOwn, setEditing] = useState(defaultEditing ?? value === '')
  // Nothing to mask once the secret is cleared — by Remove or by the app: an empty value opens the input, and it
  // stays open while the new secret is typed (until the field loses focus), not only while it is empty.
  if (value === '' && !editingOwn) setEditing(true)
  const editing = editingOwn || value === ''
  const [reveal, setReveal] = useState(false)
  const [focus, setFocus] = useState(false)
  const masked = maskSecret(value)
  const pill = {
    height: 44,
    borderRadius: rad(t, 14),
    backgroundColor: t.s2,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingLeft: 12,
    paddingRight: 6,
  }
  return (
    <View {...handleProps(box)} style={[{ gap: 7, alignSelf: 'stretch' }, boxStyle(box)]}>
      {label ? <Caption t={t} label={label} /> : null}
      {editing ? (
        <View style={{ ...pill, ...ring(focus && t.primary) }}>
          <TextInput
            ref={inputRef}
            {...inputWith(
              {
                value,
                accessibilityLabel: label ?? placeholder,
                secureTextEntry: !reveal,
                placeholder,
                placeholderTextColor: t.onVar,
                onChangeText: onChange,
                onFocus: () => setFocus(true),
                onBlur: () => {
                  setFocus(false)
                  if (value) setEditing(false)
                },
                // the placeholder reads in the UI face, a typed secret in mono (as the DOM's ::placeholder)
                style: {
                  flex: 1,
                  minWidth: 0,
                  ...(value ? mono(400) : ui(400)),
                  fontSize: 14,
                  letterSpacing: value ? 0.5 : 0,
                  color: t.on,
                  ...NO_OUTLINE,
                },
              },
              inputProps,
            )}
          />
          {value ? (
            <Pressable
              {...a11yProps({ label: reveal ? labels.hide : labels.show })}
              onPress={() => setReveal((r) => !r)}
              style={(s) => ({
                width: 36,
                height: 36,
                borderRadius: rad(t, 18),
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pstate(s).hovered ? t.s3 : 'transparent',
              })}
            >
              <Icon name={reveal ? 'visibility_off' : 'visibility'} size={19} color={t.onVar} />
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={{ ...pill, ...ring(false) }}>
          <Text
            numberOfLines={1}
            accessibilityLabel={label}
            style={{ flex: 1, minWidth: 0, ...mono(400), fontSize: 14, letterSpacing: 0.56, color: t.on }}
          >
            {masked}
          </Text>
          <InlineText t={t} label={labels.edit} onPress={() => setEditing(true)} />
          <InlineText
            t={t}
            crit
            label={labels.remove}
            onPress={() => {
              setEditing(true) // the new secret is typed here: its first key must not mask it again
              onChange('')
            }}
          />
        </View>
      )}
      {helper ? <Helper t={t}>{helper}</Helper> : null}
    </View>
  )
}

/** Search bar: an h42 pill; a live match count + clear while typing. */
export function SearchBar({
  value,
  placeholder: placeholderProp,
  matches,
  onChange,
  labels: own,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: {
  value: string
  placeholder?: string
  matches?: number
  onChange: (v: string) => void
  /** `clear` names the ✕ button; `placeholder` stands in for the prop. */
  labels?: LabelsOf<'searchBar'>
  t?: Theme
} & InputAccess &
  StyleProps) {
  const labels = useLabels('searchBar', own)
  const placeholder = placeholderProp ?? labels.placeholder
  const t = useT(tp)
  const [focus, setFocus] = useState(false)
  const ref = useRef<TextInputInstance>(null)
  return (
    <Pressable
      accessibilityRole={Platform.OS === 'web' ? 'search' : undefined}
      accessible={false}
      tabIndex={-1}
      onPress={() => ref.current?.focus()}
      {...handleProps(box)}
      style={(s) => [
        {
          height: 42,
          borderRadius: rad(t, 21),
          backgroundColor: pstate(s).hovered ? t.s3 : t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          alignSelf: 'stretch',
          ...ring(focus && t.primary),
        },
        boxStyle(box),
      ]}
    >
      <Icon name="search" size={20} color={t.onVar} />
      <TextInput
        ref={useMergedRef(ref, inputRef)}
        {...inputWith(
          {
            value,
            // In a browser the role is that of the box around, as in the DOM component.
            accessibilityRole: Platform.OS === 'web' ? undefined : 'search',
            accessibilityLabel: placeholder,
            placeholder,
            placeholderTextColor: t.onVar,
            onChangeText: onChange,
            onFocus: () => setFocus(true),
            onBlur: () => setFocus(false),
            style: { flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...NO_OUTLINE },
          },
          inputProps,
        )}
      />
      {value && matches != null ? <Text style={{ ...mono(400), fontSize: 12, color: t.onVar }}>{matches}</Text> : null}
      {value ? (
        <Pressable
          {...a11yProps({ label: labels.clear })}
          onPress={() => {
            onChange('')
            // the button goes away with the query; keep the focus in the field
            ref.current?.focus()
          }}
          hitSlop={6}
        >
          {(s) => <Icon name="cancel" filled size={19} color={pstate(s).hovered ? t.on : t.onVar} />}
        </Pressable>
      ) : null}
    </Pressable>
  )
}
