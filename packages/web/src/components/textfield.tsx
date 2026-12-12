// v2 text entry (canon: Ref - Components §04 Text input, §06 Textarea). h44·r14·--s2 base; hover lifts to --s3;
// focus/error draw a 2px inner ring. Tokens: see ./field.
import { type InputHTMLAttributes, type ReactNode, type Ref, type TextareaHTMLAttributes, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { type NativeProps, sc, type Size, toCss, useControlled } from '../system'
import {
  FieldFrame,
  type FieldFrameProps,
  type FieldSize,
  fieldBg,
  fieldBgHover,
  fieldFs,
  fieldH,
  fieldPx,
  fieldR,
  fieldRing,
  fieldSizeVars,
} from './field'

type FrameProps = Omit<FieldFrameProps, 'children' | 'meta' | 'as' | 'onChange' | 'defaultValue' | 'ref'>

// A pill wrapper so a text field can carry a leading icon and a trailing suffix unit around the input.
const Pill = styled.div<{ $err?: boolean; $disabled?: boolean; $icon?: boolean }>`
  height: ${fieldH};
  box-sizing: border-box;
  border-radius: ${fieldR};
  background: ${fieldBg};
  display: flex;
  align-items: center;
  gap: ${sc(10)};
  padding: 0 ${fieldPx} 0 ${(p) => (p.$icon ? sc(12) : fieldPx)};
  box-shadow: ${(p) => (p.$err ? 'inset 0 0 0 2px var(--crit)' : 'none')};
  opacity: ${(p) => (p.$disabled ? 0.45 : 1)};
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$disabled ? fieldBg : fieldBgHover)};
  }
  &:focus-within {
    box-shadow: inset 0 0 0 2px ${(p) => (p.$err ? 'var(--crit)' : fieldRing)};
  }
`
const BareInput = styled.input<{ $mono?: boolean }>`
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  outline: none;
  background: transparent;
  padding: 0;
  color: var(--on);
  font-family: ${(p) => (p.$mono ? 'var(--font-mono)' : 'var(--font-ui)')};
  font-size: ${fieldFs};
  font-weight: 400;
  &::placeholder {
    color: var(--on-var);
  }
`
const Adorn = styled.span`
  flex: none;
  display: flex;
  align-items: center;
  color: var(--on-var);
  font-size: ${fieldFs};
`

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
  ...frame
}: TextFieldProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const h = toCss(fieldHeight)
  return (
    <FieldFrame
      {...frame}
      error={error}
      meta={maxLength ? `${value.length} / ${maxLength}` : undefined}
      style={{ ...fieldSizeVars(size), ...(h ? { '--lz-field-height': h } : null), ...style }}
    >
      <Pill className="lz-TextField-pill" $err={!!error} $disabled={disabled} $icon={!!(icon || startAdornment)}>
        {startAdornment ?? (icon && <Icon name={icon} size={sc(19)} color="var(--on-var)" />)}
        <BareInput
          className="lz-TextField-input"
          $mono={!!suffix}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          type={type}
          name={name}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          {...inputProps}
          ref={inputRef}
          onChange={(e) => setValue(e.target.value)}
        />
        {endAdornment ?? (suffix && <Adorn>{suffix}</Adorn>)}
      </Pill>
    </FieldFrame>
  )
}

// ── Textarea: multi-line, a char counter fades in on focus. ──
const Area = styled.textarea<{ $err?: boolean }>`
  box-sizing: border-box;
  width: 100%;
  min-height: ${sc(104)};
  padding: ${fieldPx};
  border: none;
  outline: none;
  border-radius: ${fieldR};
  background: ${fieldBg};
  color: var(--on);
  font-family: var(--font-ui);
  font-size: ${fieldFs};
  line-height: 1.5;
  resize: vertical;
  box-shadow: ${(p) => (p.$err ? 'inset 0 0 0 2px var(--crit)' : 'none')};
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: ${fieldBgHover};
  }
  &:focus {
    box-shadow: inset 0 0 0 2px ${(p) => (p.$err ? 'var(--crit)' : fieldRing)};
  }
  &::placeholder {
    color: var(--on-var);
  }
`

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
  /** Minimum height of the box (px or CSS). Default 104. */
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
  ...frame
}: TextAreaProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [focus, setFocus] = useState(false)
  return (
    <FieldFrame {...frame} error={error} meta={focus ? `${value.length}${max ? ` / ${max}` : ''}` : undefined}>
      <Area
        className="lz-TextArea-input"
        $err={!!error}
        value={value}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        name={name}
        aria-invalid={error ? true : undefined}
        style={{ resize, minHeight: toCss(areaHeight) }}
        {...textareaProps}
        ref={textareaRef}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChange={(e) => setValue(e.target.value)}
      />
    </FieldFrame>
  )
}
