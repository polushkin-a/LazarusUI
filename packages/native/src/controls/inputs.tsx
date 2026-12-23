// RN twin of web/components/inputs + stepper — TextField, TextArea, SecretField, SearchBar, Stepper
//. h44·r14·--vsl-s2 base; hover lifts to --vsl-s3; focus/error draw a 2px inner ring.
import { useRef, useState } from 'react'
import { Pressable, Text, TextInput, type TextInputInstance, type TextStyle, View } from 'react-native'
import { clamp, maskSecret, stepBy, type Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, ariaValue, mono, pstate, Squish, ui, useT } from './base'
import { boxStyle, type StyleProps } from '../system'

/** react-native-web draws a focus outline on inputs; the ring is ours. */
export const NO_OUTLINE = { outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle

function Caption({ t, label, required }: { t: Theme; label: string; required?: boolean }) {
  return (
    <Text style={{ ...ui(600), fontSize: 13.5, color: t.on }}>
      {label}
      {required ? <Text style={{ color: t.crit }}> *</Text> : null}
    </Text>
  )
}

function Helper({ t, err, children }: { t: Theme; err?: boolean; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {err ? <Icon name="error" size={15} color={t.crit} /> : null}
      <Text style={{ ...ui(400), fontSize: 12, color: err ? t.crit : t.onVar }}>{children}</Text>
    </View>
  )
}

const ring = (c: string | false) => ({ borderWidth: 2, borderColor: c || 'transparent' })

export function TextField({
  label,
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
  t: tp,
  ...box
}: {
  label?: string
  required?: boolean
  helper?: string
  error?: string
  value: string
  placeholder?: string
  icon?: string
  suffix?: string
  maxLength?: number
  disabled?: boolean
  onChange: (v: string) => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const ref = useRef<TextInputInstance>(null)
  const [focus, setFocus] = useState(false)
  return (
    <View style={[{ gap: 7, alignSelf: 'stretch' }, boxStyle(box)]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      <Pressable
        accessible={false}
        tabIndex={-1}
        disabled={disabled}
        onPress={() => ref.current?.focus()}
        style={(s) => ({
          height: 44,
          borderRadius: 14,
          backgroundColor: !disabled && pstate(s).hovered ? t.s3 : t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingLeft: icon ? 10 : 12,
          paddingRight: 12,
          opacity: disabled ? 0.45 : 1,
          ...ring(error ? t.crit : focus && t.primary),
        })}
      >
        {icon ? <Icon name={icon} size={19} color={t.onVar} /> : null}
        <TextInput
          ref={ref}
          value={value}
          placeholder={placeholder}
          placeholderTextColor={t.onVar}
          maxLength={maxLength}
          accessibilityLabel={label ?? placeholder}
          accessibilityHint={error ?? helper}
          {...ariaState({ disabled: !!disabled })}
          editable={!disabled}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChangeText={onChange}
          // a value with a unit reads in mono
          style={{ flex: 1, minWidth: 0, ...(suffix ? mono(400) : ui(400)), fontSize: 14, color: t.on, ...NO_OUTLINE }}
        />
        {suffix ? <Text style={{ ...ui(400), fontSize: 14, color: t.onVar }}>{suffix}</Text> : null}
      </Pressable>
      {error ? (
        <Helper t={t} err>
          {error}
        </Helper>
      ) : maxLength ? (
        <Helper t={t}>{`${value.length} / ${maxLength}`}</Helper>
      ) : helper ? (
        <Helper t={t}>{helper}</Helper>
      ) : null}
    </View>
  )
}

/** Textarea: multi-line; a character counter appears while focused. */
export function TextArea({
  label,
  value,
  placeholder,
  max,
  error,
  onChange,
  t: tp,
  ...box
}: {
  label?: string
  value: string
  placeholder?: string
  max?: number
  error?: string
  onChange: (v: string) => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [focus, setFocus] = useState(false)
  return (
    <View style={[{ gap: 7, alignSelf: 'stretch' }, boxStyle(box)]}>
      {label ? <Caption t={t} label={label} /> : null}
      <TextInput
        multiline
        value={value}
        accessibilityLabel={label ?? placeholder}
        accessibilityHint={error}
        placeholder={placeholder}
        placeholderTextColor={t.onVar}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChangeText={onChange}
        textAlignVertical="top"
        style={{
          minHeight: 104,
          borderRadius: 14,
          backgroundColor: t.s2,
          padding: 12,
          ...ui(400),
          fontSize: 14,
          lineHeight: 21,
          color: t.on,
          ...ring(error ? t.crit : focus && t.primary),
          ...NO_OUTLINE,
        }}
      />
      {error ? (
        <Helper t={t} err>
          {error}
        </Helper>
      ) : focus ? (
        <Helper t={t}>{`${value.length}${max ? ` / ${max}` : ''}`}</Helper>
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
        borderRadius: 10,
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
  labels,
  t: tp,
  ...box
}: {
  label?: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  helper?: string
  defaultEditing?: boolean
  /** Button labels (i18n), as on the DOM field. */
  labels?: { edit?: string; remove?: string; show?: string; hide?: string }
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const L = { edit: 'Edit', remove: 'Remove', show: 'Show', hide: 'Hide', ...labels }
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
    borderRadius: 14,
    backgroundColor: t.s2,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingLeft: 12,
    paddingRight: 6,
  }
  return (
    <View style={[{ gap: 7, alignSelf: 'stretch' }, boxStyle(box)]}>
      {label ? <Caption t={t} label={label} /> : null}
      {editing ? (
        <View style={{ ...pill, ...ring(focus && t.primary) }}>
          <TextInput
            value={value}
            accessibilityLabel={label ?? placeholder}
            secureTextEntry={!reveal}
            placeholder={placeholder}
            placeholderTextColor={t.onVar}
            onChangeText={onChange}
            onFocus={() => setFocus(true)}
            onBlur={() => {
              setFocus(false)
              if (value) setEditing(false)
            }}
            // the placeholder reads in the UI face, a typed secret in mono (as the DOM's ::placeholder)
            style={{
              flex: 1,
              minWidth: 0,
              ...(value ? mono(400) : ui(400)),
              fontSize: 14,
              letterSpacing: value ? 0.5 : 0,
              color: t.on,
              ...NO_OUTLINE,
            }}
          />
          {value ? (
            <Pressable
              {...a11yProps({ label: reveal ? L.hide : L.show })}
              onPress={() => setReveal((r) => !r)}
              style={(s) => ({
                width: 36,
                height: 36,
                borderRadius: 18,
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
          <InlineText t={t} label={L.edit} onPress={() => setEditing(true)} />
          <InlineText
            t={t}
            crit
            label={L.remove}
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
  placeholder = 'Search',
  matches,
  onChange,
  clearLabel = 'Clear',
  t: tp,
  ...box
}: {
  value: string
  placeholder?: string
  matches?: number
  onChange: (v: string) => void
  /** Accessible name for the clear button. */
  clearLabel?: string
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [focus, setFocus] = useState(false)
  const ref = useRef<TextInputInstance>(null)
  return (
    <Pressable
      accessible={false}
      tabIndex={-1}
      onPress={() => ref.current?.focus()}
      style={(s) => [
        {
          height: 42,
          borderRadius: 21,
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
        ref={ref}
        value={value}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={t.onVar}
        onChangeText={onChange}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{ flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...NO_OUTLINE }}
      />
      {value && matches != null ? <Text style={{ ...mono(400), fontSize: 12, color: t.onVar }}>{matches}</Text> : null}
      {value ? (
        <Pressable
          {...a11yProps({ label: clearLabel })}
          onPress={() => {
            onChange('')
            // the button goes away with the query; keep the focus in the field
            ref.current?.focus()
          }}
          hitSlop={6}
        >
          {(s) => <Icon name="cancel" size={19} color={pstate(s).hovered ? t.on : t.onVar} />}
        </Pressable>
      ) : null}
    </Pressable>
  )
}

/** Numeric stepper: − value + on a pill; buttons dim at the limits; tap the value to type a number. */
export function Stepper({
  value,
  min = 0,
  max = 100,
  step = 1,
  suffix = '',
  disabled,
  onChange,
  label = 'Value',
  labels = {},
  t: tp,
  ...box
}: {
  value: number
  min?: number
  max?: number
  step?: number
  suffix?: string
  disabled?: boolean
  onChange: (v: number) => void
  /** Accessible name of the value. */
  label?: string
  /** The buttons' accessible names (i18n), as on the DOM stepper. */
  labels?: { decrease?: string; increase?: string }
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const fit = (v: number) => clamp(v, min, max)
  // canon: 84 wide with a unit, 64 without
  const w = suffix ? 84 : 64
  const btn = (icon: string, off: boolean, d: number, name: string) => (
    <Squish
      scale={0.88}
      disabled={off || disabled}
      a11y={{ label: name }}
      onPress={() => onChange(stepBy(value, d, min, max))}
      style={() => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: t.s3,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: off ? 0.35 : 1,
      })}
    >
      <Icon name={icon} size={20} color={t.on} />
    </Squish>
  )
  return (
    <View
      pointerEvents={disabled ? 'none' : 'auto'}
      style={[
        {
          height: 44,
          borderRadius: 22,
          backgroundColor: t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 2,
          alignSelf: 'flex-start',
          opacity: disabled ? 0.45 : 1,
          ...ring(editing && t.primary),
        },
        boxStyle(box),
      ]}
    >
      {btn('remove', value <= min, -step, labels.decrease ?? 'Decrease')}
      {editing ? (
        <TextInput
          autoFocus
          accessibilityLabel={label}
          keyboardType="numeric"
          value={draft}
          onChangeText={setDraft}
          onBlur={() => {
            const n = Number(draft)
            if (draft !== '' && !Number.isNaN(n)) onChange(fit(n))
            setEditing(false)
          }}
          style={{
            width: w,
            textAlign: 'center',
            ...mono(700),
            fontSize: 17,
            letterSpacing: -0.68,
            color: t.on,
            ...NO_OUTLINE,
          }}
        />
      ) : (
        <Pressable
          // The value reads as a slider-like control: swipe up / down steps it, a tap types a number.
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          disabled={disabled}
          aria-disabled={disabled || undefined}
          {...ariaValue({ min, max, now: value, text: `${value}${suffix}` })}
          // Disabled: no swipes either — `pointerEvents` stops fingers, not a screen reader's actions.
          accessibilityActions={disabled ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            if (!disabled) onChange(stepBy(value, e.nativeEvent.actionName === 'increment' ? step : -step, min, max))
          }}
          onPress={() => {
            setDraft(String(value))
            setEditing(true)
          }}
          style={{ minWidth: w, alignItems: 'center' }}
        >
          <Text style={{ ...mono(700), fontSize: 17, letterSpacing: -0.68, color: t.on }}>
            {value}
            {suffix ? <Text style={{ fontSize: 12, color: t.onVar }}> {suffix.trim()}</Text> : null}
          </Text>
        </Pressable>
      )}
      {btn('add', value >= max, step, labels.increase ?? 'Increase')}
    </View>
  )
}
