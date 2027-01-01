// RN twin of web/components/textfield — TextField, TextArea.
// h44·r14·--vsl-s2 base; hover lifts to --vsl-s3; focus/error draw a 2px inner ring.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { type ReactNode, type Ref, useRef, useState } from 'react'
import { Text, TextInput, type TextInputInstance, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import type { IconSource } from '../icons/Icon'
import { ariaState, mono, ui, useMergedRef, useT, rad, sized } from './base'
import {
  BARE_INPUT,
  Caption,
  FieldBox,
  FieldNote,
  type FieldSize,
  Helper,
  type InputAccess,
  type InputProps,
  inputWith,
  ring,
} from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

export function TextField({
  label,
  'aria-label': ariaLabel,
  required,
  helper,
  error,
  value: valueProp,
  defaultValue = '',
  placeholder,
  icon,
  suffix,
  startAdornment,
  endAdornment,
  size,
  maxLength,
  disabled,
  readOnly,
  onChange: onChangeProp,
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
  /** The text (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled field. */
  value?: string
  defaultValue?: string
  placeholder?: string
  icon?: IconSource
  /** A unit after the text, which then reads in the mono face. */
  suffix?: string
  /** Anything before the text, in place of `icon`, and after it, in place of `suffix`. */
  startAdornment?: ReactNode
  endAdornment?: ReactNode
  size?: FieldSize
  /** Shows a `n / max` counter and caps the length. */
  maxLength?: number
  disabled?: boolean
  /** Shows the text, but can't be typed into. */
  readOnly?: boolean
  onChange?: (v: string) => void
  t?: Theme
} & InputAccess &
  StyleProps) {
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  const ref = useRef<TextInputInstance>(null)
  const [focus, setFocus] = useState(false)
  return (
    <FieldBox
      {...{ t, label, required, error, icon, disabled, focus, size }}
      start={startAdornment}
      helper={maxLength ? `${value.length} / ${maxLength}` : helper}
      onPress={() => ref.current?.focus()}
      end={
        endAdornment ??
        (suffix ? <Text style={sized(t, { ...ui(400), fontSize: 14, color: t.onVar })}>{suffix}</Text> : null)
      }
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
            editable: !disabled && !readOnly,
            onFocus: () => setFocus(true),
            onBlur: () => setFocus(false),
            onChangeText: onChange,
            // a value with a unit reads in mono
            style: sized(t, {
              flex: 1,
              minWidth: 0,
              ...(suffix ? mono(400) : ui(400)),
              fontSize: 14,
              color: t.on,
              ...BARE_INPUT,
            }),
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
  value: valueProp,
  defaultValue = '',
  placeholder,
  rows,
  maxLength,
  required,
  helper,
  error,
  disabled,
  readOnly,
  onChange: onChangeProp,
  textareaProps,
  textareaRef,
  t: tp,
  ...box
}: {
  label?: string
  /** Names the field without a visible label. */
  'aria-label'?: string
  /** The text (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled field. */
  value?: string
  defaultValue?: string
  placeholder?: string
  /** Lines in sight; more of them make it grow. Default: about four. */
  rows?: number
  /** Shows a `n / max` counter while focused and caps the length. */
  maxLength?: number
  /** Adds a red `*` after the label. */
  required?: boolean
  /** A quiet note below. */
  helper?: string
  /** A red message below, in place of `helper`. */
  error?: string
  disabled?: boolean
  /** Shows the text, but can't be typed into. */
  readOnly?: boolean
  onChange?: (v: string) => void
  /** Everything else for the text input itself. Handlers run besides the field's own. */
  textareaProps?: InputProps
  /** The text input: to focus it, to clear it. */
  textareaRef?: Ref<TextInputInstance>
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  const [focus, setFocus] = useState(false)
  return (
    <View {...handleProps(box)} style={[sized(t, { gap: 7, alignSelf: 'stretch' }), boxStyle(box)]}>
      {label ? <Caption t={t} label={label} required={required} /> : null}
      <TextInput
        ref={textareaRef}
        {...inputWith(
          {
            multiline: true,
            value,
            maxLength,
            accessibilityLabel: ariaLabel ?? label ?? placeholder,
            accessibilityHint: error ?? helper,
            ...ariaState({ disabled: !!disabled }),
            editable: !disabled && !readOnly,
            placeholder,
            placeholderTextColor: t.onVar,
            onFocus: () => setFocus(true),
            onBlur: () => setFocus(false),
            onChangeText: onChange,
            textAlignVertical: 'top',
            style: sized(t, {
              minHeight: rows ? rows * 21 + 28 : 104,
              borderRadius: rad(t, 14),
              backgroundColor: t.s2,
              opacity: disabled ? 0.45 : 1,
              ...ui(400),
              fontSize: 14,
              lineHeight: 21,
              color: t.on,
              ...ring(t, error ? t.crit : focus && t.primary, 12),
              ...BARE_INPUT,
              paddingVertical: error || focus ? 12 : 13,
            }),
          },
          textareaProps,
        )}
      />
      {focus && !error ? (
        <Helper t={t}>{`${value.length}${maxLength ? ` / ${maxLength}` : ''}`}</Helper>
      ) : (
        <FieldNote t={t} error={error} helper={helper} />
      )}
    </View>
  )
}
