'use client'
// v2 text entry (canon: Ref - Components §04 Text input, §06 Textarea). h44·r14·--s2 base; hover lifts to --s3;
// focus/error draw a 2px inner ring. Tokens: see ./field + --lz-text-area-min-height 104.
// Parts: .lz-field.lz-text-field · __pill[data-icon][data-invalid][data-disabled] · __icon · __input[data-mono] ·
// __adornment; .lz-field.lz-text-area · __input[data-resize].
import { type InputHTMLAttributes, type ReactNode, type Ref, type TextareaHTMLAttributes, useState } from 'react'
import { Icon } from '../Icon'
import { type CSSVars, cx, type NativeProps, type Size, toCss, useControlled } from '../system'
import { FieldFrame, type FieldFrameProps, type FieldSize, fieldSizeVars } from './field'
import './textfield.css'

type FrameProps = Omit<FieldFrameProps, 'children' | 'meta' | 'as' | 'onChange' | 'defaultValue' | 'ref'>

export interface TextFieldProps extends FrameProps {
  /** Controlled value. Leave out (optionally with `defaultValue`) for an uncontrolled field. */
  value?: string
  defaultValue?: string
  /** Fires with the new text. */
  onChange?: (v: string) => void
  placeholder?: string
  /** Leading icon name. */
  icon?: string
  /** Trailing unit (`ms`, `°C`) — also switches the input to the mono face. */
  suffix?: string
  /** Any leading / trailing node (wins over `icon` / `suffix`). */
  startAdornment?: ReactNode
  endAdornment?: ReactNode
  /** Shows a `n / max` counter and caps the length. */
  maxLength?: number
  disabled?: boolean
  type?: InputHTMLAttributes<HTMLInputElement>['type']
  name?: string
  autoFocus?: boolean
  /** Size preset. Fine-tune with `--lz-field-height` etc. */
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
  disabled,
  type,
  name,
  autoFocus,
  size,
  fieldHeight,
  inputProps,
  inputRef,
  error,
  style,
  className,
  ...frame
}: TextFieldProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const h = toCss(fieldHeight)
  const vars: CSSVars = { ...fieldSizeVars(size), ...(h ? { '--lz-field-height': h } : null), ...style }
  return (
    <FieldFrame
      {...frame}
      className={cx('lz-text-field', className)}
      error={error}
      meta={maxLength ? `${value.length} / ${maxLength}` : undefined}
      style={vars}
    >
      <div
        className="lz-text-field__pill"
        data-invalid={error ? '' : undefined}
        data-disabled={disabled || undefined}
        data-icon={icon || startAdornment ? '' : undefined}
      >
        {startAdornment ?? (icon && <Icon className="lz-text-field__icon" name={icon} />)}
        <input
          className="lz-text-field__input"
          data-mono={suffix ? '' : undefined}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          type={type}
          name={name}
          // biome-ignore lint/a11y/noAutofocus: only when the caller asks for it
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          {...inputProps}
          ref={inputRef}
          onChange={(e) => setValue(e.target.value)}
        />
        {endAdornment ?? (suffix && <span className="lz-text-field__adornment">{suffix}</span>)}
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
  /** Counter limit (shown while focused). Doesn't cap input — pair with `textareaProps.maxLength` for that. */
  max?: number
  /** Visible rows. */
  rows?: number
  disabled?: boolean
  name?: string
  /** `vertical` (default), `none`, `both`, `horizontal`. */
  resize?: 'vertical' | 'none' | 'both' | 'horizontal'
  /** Minimum height of the box (px or CSS). Default 104 (`--lz-text-area-min-height`). */
  areaHeight?: Size
  textareaProps?: NativeProps<TextareaHTMLAttributes<HTMLTextAreaElement>>
  textareaRef?: Ref<HTMLTextAreaElement>
}

export function TextArea({
  value: valueProp,
  defaultValue = '',
  onChange,
  placeholder,
  max,
  rows,
  disabled,
  name,
  resize,
  areaHeight,
  textareaProps,
  textareaRef,
  error,
  className,
  style,
  ...frame
}: TextAreaProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [focus, setFocus] = useState(false)
  return (
    <FieldFrame
      {...frame}
      className={cx('lz-text-area', className)}
      style={{ '--lz-text-area-min-height': toCss(areaHeight), ...style } as CSSVars}
      error={error}
      meta={focus ? `${value.length}${max ? ` / ${max}` : ''}` : undefined}
    >
      <textarea
        className="lz-text-area__input"
        data-resize={resize}
        value={value}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        name={name}
        aria-invalid={error ? true : undefined}
        {...textareaProps}
        ref={textareaRef}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChange={(e) => setValue(e.target.value)}
      />
    </FieldFrame>
  )
}
