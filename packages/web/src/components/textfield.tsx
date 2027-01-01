'use client'
// text entry. h44·r14·--vsl-s2 base; hover lifts to --vsl-s3;
// focus/error draw a 2px inner ring. Tokens: see ./field + --vsl-text-area-min-height 104.
// Parts: .vsl-field.vsl-text-field · __pill[data-icon][data-invalid][data-disabled] · __icon · __input[data-mono] ·
// __adornment; .vsl-field.vsl-text-area · __input[data-resize].
import { useControlled } from '@unspoken/vessel-ui-core/react'
import {
  type InputHTMLAttributes,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
  useId,
  useRef,
  useState,
} from 'react'
import { useDisabled, useFormReset } from '../form'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, cx, type NativeProps, type Size, toCss, useMergedRef } from '../system'
import { FieldFrame, type FieldFrameProps, type FieldSize, fieldSizeVars } from './field'
import './textfield.css'

type FrameProps = Omit<
  FieldFrameProps,
  'children' | 'meta' | 'as' | 'onChange' | 'defaultValue' | 'ref' | 'htmlFor' | 'descriptionId'
>

/** A press on the pill's padding (or its icon) focuses the input, as a click on the old wrapping label did. */
export const focusInside = (e: PointerEvent<HTMLElement>) => {
  const t = e.target as Element
  if (t.closest('input, textarea, button, a, select, [tabindex]')) return
  const field = e.currentTarget.querySelector<HTMLElement>('input, textarea')
  if (!field || field.matches(':disabled')) return
  e.preventDefault()
  field.focus()
}

/** The ids and ARIA a built-in field puts on its `<input>` / `<textarea>`, and the ids its FieldFrame uses: `hint` is
 * whatever the frame shows under the control (error, meta or helper), so `aria-describedby` points at it, after what
 * the caller's own (`given`) names. */
export function useFieldIds(
  given: { id?: string; 'aria-describedby'?: string } | undefined,
  required: boolean | undefined,
  error: ReactNode,
  hint: ReactNode,
) {
  const auto = useId()
  const control = given?.id ?? `${auto}-control`
  const desc = `${auto}-desc`
  return {
    frame: { htmlFor: control, descriptionId: desc },
    control: {
      id: control,
      required: required || undefined,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': [given?.['aria-describedby'], (error || hint) && desc].filter(Boolean).join(' ') || undefined,
    },
  }
}

export interface TextFieldProps extends FrameProps {
  /** Controlled value. Leave out (optionally with `defaultValue`) for an uncontrolled field. */
  value?: string
  defaultValue?: string
  /** Fires with the new text. */
  onChange?: (v: string) => void
  placeholder?: string
  /** Leading icon: a name, a path or an element. */
  icon?: IconSource
  /** Trailing unit (`ms`, `°C`) — also switches the input to the mono face. */
  suffix?: string
  /** Any leading / trailing node (wins over `icon` / `suffix`). */
  startAdornment?: ReactNode
  endAdornment?: ReactNode
  /** Shows a `n / max` counter and caps the length. */
  maxLength?: number
  disabled?: boolean
  /** Shows the text, and takes the focus, but can't be typed into. */
  readOnly?: boolean
  type?: InputHTMLAttributes<HTMLInputElement>['type']
  name?: string
  autoFocus?: boolean
  /** Size preset. Fine-tune with `--vsl-field-height` etc. */
  size?: FieldSize
  /** Height of the pill (px or CSS) — overrides `size`. */
  fieldHeight?: Size
  /** Everything else for the `<input>` itself (`inputMode`, `autoComplete`, `onKeyDown`, `aria-*`, …). */
  inputProps?: NativeProps<InputHTMLAttributes<HTMLInputElement>>
  inputRef?: Ref<HTMLInputElement>
}

export function TextField({
  value: valueProp,
  defaultValue = '',
  onChange,
  placeholder,
  icon,
  suffix,
  startAdornment,
  endAdornment,
  maxLength,
  disabled: off,
  readOnly,
  type,
  name,
  autoFocus,
  size,
  fieldHeight,
  inputProps,
  inputRef,
  error,
  helper,
  required,
  style,
  className,
  'aria-label': ariaLabel,
  ...frame
}: TextFieldProps) {
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const [disabled, probe] = useDisabled(off)
  const own = useRef<HTMLInputElement>(null)
  useFormReset(own, reset)
  const meta = maxLength ? `${value.length} / ${maxLength}` : undefined
  const ids = useFieldIds(inputProps, required, error, helper || meta)
  const h = toCss(fieldHeight)
  const vars: CSSVars = { ...fieldSizeVars(size), ...(h ? { '--vsl-field-height': h } : null), ...style }
  return (
    <FieldFrame
      {...frame}
      {...ids.frame}
      className={cx('vsl-text-field', className)}
      error={error}
      helper={helper}
      required={required}
      meta={meta}
      style={vars}
    >
      <div
        onPointerDown={focusInside}
        className="vsl-text-field__pill"
        data-invalid={error ? '' : undefined}
        data-disabled={disabled || undefined}
        data-icon={icon || startAdornment ? '' : undefined}
      >
        {startAdornment ?? (icon && <Icon className="vsl-text-field__icon" name={icon} />)}
        <input
          className="vsl-text-field__input"
          data-mono={suffix ? '' : undefined}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          readOnly={readOnly}
          type={type}
          name={name}
          // biome-ignore lint/a11y/noAutofocus: only when the caller asks for it
          autoFocus={autoFocus}
          aria-label={ariaLabel}
          {...ids.control}
          {...inputProps}
          id={ids.control.id}
          aria-describedby={ids.control['aria-describedby']}
          ref={useMergedRef(own, inputRef, probe)}
          onChange={(e) => {
            inputProps?.onChange?.(e)
            setValue(e.target.value)
          }}
        />
        {endAdornment ?? (suffix && <span className="vsl-text-field__adornment">{suffix}</span>)}
      </div>
    </FieldFrame>
  )
}

// ── Textarea: multi-line, a char counter fades in on focus. ──
export interface TextAreaProps extends FrameProps {
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  placeholder?: string
  /** Shows a `n / max` counter while focused and caps the length. */
  maxLength?: number
  /** Visible rows. */
  rows?: number
  disabled?: boolean
  /** Shows the text, and takes the focus, but can't be typed into. */
  readOnly?: boolean
  name?: string
  /** `vertical` (default), `none`, `both`, `horizontal`. */
  resize?: 'vertical' | 'none' | 'both' | 'horizontal'
  /** Minimum height of the box (px or CSS). Default 104 (`--vsl-text-area-min-height`). */
  areaHeight?: Size
  textareaProps?: NativeProps<TextareaHTMLAttributes<HTMLTextAreaElement>>
  textareaRef?: Ref<HTMLTextAreaElement>
}

export function TextArea({
  value: valueProp,
  defaultValue = '',
  onChange,
  placeholder,
  maxLength,
  rows,
  disabled: off,
  readOnly,
  name,
  resize,
  areaHeight,
  textareaProps,
  textareaRef,
  error,
  helper,
  required,
  className,
  style,
  'aria-label': ariaLabel,
  ...frame
}: TextAreaProps) {
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const [focus, setFocus] = useState(false)
  const [disabled, probe] = useDisabled(off)
  const own = useRef<HTMLTextAreaElement>(null)
  useFormReset(own, reset)
  const meta = focus ? `${value.length}${maxLength ? ` / ${maxLength}` : ''}` : undefined
  const ids = useFieldIds(textareaProps, required, error, helper || meta)
  return (
    <FieldFrame
      {...frame}
      className={cx('vsl-text-area', className)}
      style={{ '--vsl-text-area-min-height': toCss(areaHeight), ...style } as CSSVars}
      {...ids.frame}
      error={error}
      helper={helper}
      required={required}
      meta={meta}
    >
      <textarea
        className="vsl-text-area__input"
        data-resize={resize}
        value={value}
        placeholder={placeholder}
        rows={rows}
        maxLength={maxLength}
        disabled={disabled}
        readOnly={readOnly}
        name={name}
        aria-label={ariaLabel}
        {...ids.control}
        {...textareaProps}
        id={ids.control.id}
        aria-describedby={ids.control['aria-describedby']}
        ref={useMergedRef(own, textareaRef, probe)}
        onFocus={(e) => {
          textareaProps?.onFocus?.(e)
          setFocus(true)
        }}
        onBlur={(e) => {
          textareaProps?.onBlur?.(e)
          setFocus(false)
        }}
        onChange={(e) => {
          textareaProps?.onChange?.(e)
          setValue(e.target.value)
        }}
      />
    </FieldFrame>
  )
}
