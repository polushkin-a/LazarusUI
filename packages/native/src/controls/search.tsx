// RN twin of web/components/search — SearchBar.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { useRef, useState } from 'react'
import { Platform, Pressable, Text, TextInput, type TextInputInstance } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, ui, useMergedRef, useT, rad, px, sized } from './base'
import { BARE_INPUT, type FieldSize, type InputAccess, inputWith, ring } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

const HEIGHT: Record<FieldSize, number> = { default: 42, medium: 40, small: 36 }

/** Search bar: an h42 pill; a live match count + clear while typing. */
export function SearchBar({
  value: valueProp,
  defaultValue = '',
  placeholder: placeholderProp,
  matches,
  onChange: onChangeProp,
  onSubmit,
  icon = 'search',
  disabled,
  size = 'default',
  labels: own,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: {
  /** The query (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled bar. */
  value?: string
  defaultValue?: string
  placeholder?: string
  /** Live match count shown while typing. */
  matches?: number
  onChange?: (v: string) => void
  /** Fires on the keyboard's search key. */
  onSubmit?: (v: string) => void
  /** Leading icon (default `search`); `null` hides it. */
  icon?: IconSource | null
  disabled?: boolean
  /** Its height: 42, 40 or 36. */
  size?: FieldSize
  /** `clear` names the ✕ button; `placeholder` stands in for the prop. */
  labels?: LabelsOf<'searchBar'>
  t?: Theme
} & InputAccess &
  StyleProps) {
  const labels = useLabels('searchBar', own)
  const placeholder = placeholderProp ?? labels.placeholder
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  const [focus, setFocus] = useState(false)
  const ref = useRef<TextInputInstance>(null)
  return (
    <Pressable
      accessibilityRole={Platform.OS === 'web' ? 'search' : undefined}
      accessible={false}
      tabIndex={-1}
      disabled={disabled}
      onPress={() => ref.current?.focus()}
      {...handleProps(box)}
      style={(s) => [
        sized(t, {
          minHeight: HEIGHT[size],
          opacity: disabled ? 0.45 : 1,
          borderRadius: rad(t, 21),
          backgroundColor: !disabled && pstate(s).hovered ? t.s3 : t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          alignSelf: 'stretch',
          ...ring(t, focus && t.primary, 12),
        }),
        boxStyle(box),
      ]}
    >
      {icon ? <Icon name={icon} size={px(t, 20)} color={t.onVar} /> : null}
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
            editable: !disabled,
            ...ariaState({ disabled: !!disabled }),
            returnKeyType: 'search',
            onSubmitEditing: () => onSubmit?.(value),
            onFocus: () => setFocus(true),
            onBlur: () => setFocus(false),
            style: sized(t, { flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...BARE_INPUT }),
          },
          inputProps,
        )}
      />
      {value && matches != null ? (
        <Text style={sized(t, { ...mono(400), fontSize: 12, color: t.onVar })}>{matches}</Text>
      ) : null}
      {value ? (
        <Pressable
          {...a11yProps({ label: labels.clear }, disabled)}
          disabled={disabled}
          onPress={() => {
            onChange('')
            // the button goes away with the query; keep the focus in the field
            ref.current?.focus()
          }}
          hitSlop={12}
        >
          {(s) => <Icon name="cancel" filled size={px(t, 19)} color={pstate(s).hovered ? t.on : t.onVar} />}
        </Pressable>
      ) : null}
    </Pressable>
  )
}
