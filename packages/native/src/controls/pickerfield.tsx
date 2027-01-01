// A text field with a button at its end that opens what to pick the value from, shared by DatePicker and TimePicker, and
// the parts of it DateRangePicker is made of. Not part of the public API.
import { useOpen } from '@unspoken/vessel-ui-core/react'
import { type ReactNode, type Ref, useRef, useState } from 'react'
import { Keyboard, Platform, TextInput, type TextInputInstance } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import type { IconSource } from '../icons/Icon'
import { ariaState, ui, useMergedRef, useT, sized } from './base'
import { IconButton } from './buttons'
import { FieldBox, type FieldProps, type FieldSize, type InputProps, inputWith, BARE_INPUT } from './fieldbox'
import { Popover } from './popover'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface PickerOpen {
  /** Whether the popup is open (controlled); leave out and the field keeps it itself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

/** The button at the end of a field and the popup it opens. */
export function PickerPopup({
  t,
  icon,
  title,
  size,
  padding = 12,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  children,
}: PickerOpen & {
  t: Theme
  icon: IconSource
  title: string
  size?: FieldSize
  padding?: number
  disabled?: boolean
  children: (close: () => void) => ReactNode
}) {
  const [isOpen, setOpen] = useOpen(open, defaultOpen, onOpenChange, disabled)
  return (
    <Popover
      align="end"
      offset={12}
      aria-label={title}
      t={t}
      style={sized(t, { padding })}
      open={isOpen}
      onOpenChange={(on) => {
        if (on) Keyboard.dismiss()
        setOpen(on)
      }}
      trigger={<IconButton icon={icon} size={size === 'small' ? 30 : 34} title={title} disabled={disabled} t={t} />}
    >
      {children}
    </Popover>
  )
}

/** The text input of such a field. */
export function PickerInput({
  t,
  text,
  named,
  placeholder,
  label,
  hint,
  disabled,
  readOnly,
  setFocus,
  type,
  read,
  given,
  inputRef,
}: {
  t: Theme
  text: string
  /** There are words to type, not only digits. */
  named: boolean
  placeholder: string
  label: string
  hint?: string
  disabled?: boolean
  readOnly?: boolean
  setFocus: (on: boolean) => void
  type: (text: string) => void
  read: () => void
  given?: InputProps
  inputRef?: Ref<TextInputInstance>
}) {
  return (
    <TextInput
      ref={inputRef}
      {...inputWith(
        {
          value: text,
          placeholder,
          placeholderTextColor: t.onVar,
          keyboardType: named ? 'default' : Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric',
          accessibilityLabel: label,
          accessibilityHint: hint,
          ...ariaState({ disabled: !!disabled }),
          editable: !disabled && !readOnly,
          onFocus: () => setFocus(true),
          onBlur: () => {
            setFocus(false)
            read()
          },
          onSubmitEditing: read,
          onChangeText: type,
          style: sized(t, {
            flex: 1,
            minWidth: 0,
            ...ui(400),
            fontSize: 14,
            fontVariant: ['tabular-nums'],
            color: t.on,
            ...BARE_INPUT,
          }),
        },
        given,
      )}
    />
  )
}

export function PickerField({
  state,
  button,
  title,
  named,
  popup,
  popupPadding,
  open,
  defaultOpen,
  onOpenChange,
  label,
  'aria-label': ariaLabel,
  placeholder = '',
  disabled,
  readOnly,
  required,
  helper,
  error,
  icon,
  size,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: FieldProps &
  PickerOpen & {
    state: { text: string; type: (text: string) => void; read: () => void }
    /** The icon of the button and its name. */
    button: IconSource
    title: string
    named: boolean
    popup: (close: () => void) => ReactNode
    popupPadding?: number
  } & StyleProps) {
  const t = useT(tp)
  const [focus, setFocus] = useState(false)
  const input = useRef<TextInputInstance>(null)
  return (
    <FieldBox
      {...{ t, label, required, helper, error, icon, disabled, focus, size }}
      onPress={() => input.current?.focus()}
      endPad={4}
      box={boxStyle(box)}
      handle={handleProps(box)}
      end={
        <PickerPopup
          {...{ t, icon: button, title, size, padding: popupPadding, open, defaultOpen, onOpenChange }}
          disabled={disabled || readOnly}
        >
          {popup}
        </PickerPopup>
      }
    >
      <PickerInput
        {...{ t, text: state.text, type: state.type, read: state.read }}
        {...{ named, placeholder, disabled, readOnly, setFocus, given: inputProps }}
        label={ariaLabel ?? label ?? title}
        hint={error ?? helper}
        inputRef={useMergedRef(input, inputRef)}
      />
    </FieldBox>
  )
}
