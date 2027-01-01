'use client'
// A text field with a button at its end that opens what to pick the value from, shared by DatePicker and TimePicker. The
// typed text is read on Enter or when focus leaves the field; ↓ in it opens the popup. Styles: ./datepicker.css. Not
// part of the public API.
import { useOpen } from '@unspoken/vessel-ui-core/react'
import { type ReactNode, useRef } from 'react'
import { chord, composing } from '../a11y'
import { FormValue, useDisabled, useProblem } from '../form'
import type { IconSource } from '../Icon'
import { cx, useMergedRef } from '../system'
import { IconButton } from './buttons'
import { Popover } from './popover'
import { TextField, type TextFieldProps } from './textfield'
import './datepicker.css'

export interface PickerFieldProps
  extends Omit<TextFieldProps, 'onChange' | 'maxLength' | 'type' | 'suffix' | 'endAdornment'> {
  /** Whether the popup is open (controlled); leave out and the field keeps it itself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

/** The button at the end of a field and the popup it opens. */
export function PickerPopup({
  icon,
  title,
  open,
  setOpen,
  disabled,
  className,
  children,
}: {
  icon: IconSource
  title: string
  open: boolean
  setOpen: (open: boolean) => void
  disabled?: boolean
  className?: string
  children: (close: () => void) => ReactNode
}) {
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="end"
      offset={12}
      aria-label={title}
      className={className ?? 'vsl-date-picker__popover'}
      trigger={<IconButton icon={icon} size={34} title={title} disabled={disabled} />}
    >
      {children}
    </Popover>
  )
}

export function PickerField({
  state,
  button,
  title,
  named,
  popup,
  popupClass,
  open: openProp,
  defaultOpen,
  onOpenChange,
  disabled: off,
  readOnly = false,
  name,
  inputProps,
  inputRef,
  className,
  problems,
  error,
  ...field
}: PickerFieldProps & {
  state: {
    text: string
    now: { value: string; problem?: 'format' | 'range' }
    problem?: 'format' | 'range'
    type: (text: string) => void
    read: () => void
    reset: () => void
  }
  /** The icon of the button and its name. */
  button: IconSource
  title: string
  /** There are words to type, not only digits. */
  named: boolean
  popup: (close: () => void) => ReactNode
  popupClass?: string
  /** What is said of a text that is no value, and of a value that can't be picked. */
  problems: { format: string; range: string }
}) {
  const input = useRef<HTMLInputElement>(null)
  // The browser is told while the text is typed, the user once it was read.
  useProblem(input, state.now.problem && problems[state.now.problem], !state.now.value)
  const [disabled, probe] = useDisabled(off)
  const locked = disabled || readOnly || inputProps?.readOnly
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange, locked)
  return (
    <TextField
      {...field}
      className={cx('vsl-date-picker', className)}
      disabled={disabled}
      readOnly={readOnly || inputProps?.readOnly}
      error={error ?? (state.problem && problems[state.problem])}
      inputRef={useMergedRef(input, inputRef)}
      value={state.text}
      onChange={state.type}
      inputProps={{
        // The marks between the digits come by themselves.
        inputMode: named ? 'text' : 'numeric',
        autoComplete: 'off',
        ...inputProps,
        onKeyDown: (e) => {
          inputProps?.onKeyDown?.(e)
          if (e.defaultPrevented || composing(e) || locked) return
          if (e.key === 'Enter') state.read()
          else if (e.key === 'ArrowDown' && !chord(e)) {
            e.preventDefault()
            state.read()
            setOpen(true)
          }
        },
        onBlur: (e) => {
          inputProps?.onBlur?.(e)
          state.read()
        },
      }}
      endAdornment={
        <>
          <PickerPopup {...{ icon: button, title, open, setOpen, disabled: locked, className: popupClass }}>
            {popup}
          </PickerPopup>
          <FormValue
            name={name}
            value={state.now.value || undefined}
            disabled={disabled}
            probe={probe}
            onReset={state.reset}
          />
        </>
      }
    />
  )
}
