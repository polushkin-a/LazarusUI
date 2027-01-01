'use client'
// Combobox: a field that filters its options as you type, for a list too long to scroll (countries, people). Unlike
// Select, the text is typed into the field itself. The list floats under it (top layer), as wide as the field.
// APG combobox with a list popup: focus stays in the field, ↓ / ↑ open the list and move the active option
// (aria-activedescendant), Enter picks it, Esc closes the list, Tab goes on. Leaving the field without a pick puts the
// chosen label back, except for an unmatched required draft. Leaving it empty clears the value.
// Options can come from a server: turn the built-in filter off (`filter={false}`), load on `onQuery` and set `loading`.
// Parts: TextField's, under .vsl-field.vsl-combobox[data-open] · __button · __icon · __sheet[data-side] · __status, and
// Select's option parts. Tokens: see ./field and ./select.
import { useLabels, useCombobox } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { chord, composing, useFloating } from '../a11y'
import { FormValue, useDisabled, useProblem } from '../form'
import { Icon } from '../Icon'
import { type CSSVars, cx, useMergedRef } from '../system'
import { FieldFrame, fieldSizeVars } from './field'
import {
  arrange,
  firstEnabled,
  markAt,
  nextEnabled,
  placeOf,
  OptionGroups,
  OptionLead,
  OptionRow,
  type SelectOption,
} from './options'
import { focusInside, type TextFieldProps, useFieldIds } from './textfield'
import './field.css'
import './textfield.css'
import './select.css'
import './combobox.css'

export interface ComboboxProps
  extends Omit<
    TextFieldProps,
    | 'value'
    | 'defaultValue'
    | 'onChange'
    | 'maxLength'
    | 'type'
    | 'suffix'
    | 'startAdornment'
    | 'endAdornment'
    | 'fieldHeight'
  > {
  options: SelectOption[]
  /** Value of the chosen option, `''` for none (controlled). Leave out for an uncontrolled field. */
  value?: string
  defaultValue?: string
  /** Fires with the chosen option's value, `''` when it is cleared. */
  onChange?: (v: string) => void
  /** Which options a typed text finds. Default: those with every typed word in the label or `sub`, in any case, with or
   * without accents. `false`: all of them, for options that arrive already filtered. */
  filter?: ((option: SelectOption, query: string) => boolean) | false
  /** Fires with the text as it is typed, and with `''` when the list closes. */
  onQuery?: (query: string) => void
  /** Shows "Loading…" in place of an empty list. */
  loading?: boolean
  /** Let the text itself be the value when it matches no option (a new tag). It has to be among `options`, or known
   * otherwise, to be shown under another label. */
  allowCustom?: boolean
  /** Leave out ✕, which clears the value. */
  hideClear?: boolean
  /** Whether the list is open (controlled); leave out and the field keeps it itself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Its texts. */
  labels?: LabelsOf<'combobox'>
}

/** Marks the first match, whichever it is once the options are there. */
const BEST = markAt([], -2)
/** Marks none: an emptied field that Enter clears. */
const NONE = markAt([], -3)
const UNSET = markAt([], -1)

export function Combobox({
  options,
  value: valueProp,
  defaultValue = '',
  onChange,
  filter,
  onQuery,
  loading,
  allowCustom,
  hideClear,
  labels: own,
  open: openProp,
  defaultOpen,
  onOpenChange,
  placeholder,
  icon,
  disabled: off,
  readOnly,
  name,
  size,
  autoFocus,
  inputProps,
  inputRef,
  error: given,
  helper,
  required,
  className,
  style,
  'aria-label': ariaLabel,
  ...frame
}: ComboboxProps) {
  const labels = useLabels('combobox', own)
  const [disabled, probe] = useDisabled(off)
  const locked = disabled || readOnly || inputProps?.readOnly
  const {
    value,
    now,
    missing,
    current,
    query,
    text,
    found,
    search,
    choose,
    settle,
    setOpen,
    open: isOpen,
    reset,
  } = useCombobox({
    ...{ options, value: valueProp, defaultValue, onChange, filter, onQuery, allowCustom, loading },
    ...{ open: openProp, defaultOpen, onOpenChange, off: locked },
  })
  const [mark, setMark] = useState(UNSET)
  const pill = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  // Restoring the previous label on blur would let a submit button send the previous selection.
  const invalid = (inputProps?.required ?? required) && missing && !!query?.trim()
  // The browser is told while the text is typed, the user once the field was left.
  const [left, setLeft] = useState(false)
  const error = given ?? (invalid && left && !loading ? labels.empty : undefined)
  const ids = useFieldIds(inputProps, required, error, helper)
  useProblem(input, invalid ? labels.empty : undefined, missing)

  const shown = arrange(found)
  const active = mark === BEST ? firstEnabled(shown) : placeOf(shown, mark)
  // Opened by a press, a key or the app: on the chosen option.
  const [was, setWas] = useState(false)
  if (isOpen !== was) {
    setWas(isOpen)
    if (!isOpen) setMark(UNSET)
    else if (mark === UNSET)
      setMark(
        markAt(
          shown,
          shown.findIndex((o) => o.value === value && !o.disabled),
        ),
      )
  }
  const optId = (i: number) => `${id}-opt-${i}`
  useFloating(pill, sheet, isOpen, { matchWidth: true })
  // The keys work in the field, and leaving it closes the list: so it has the focus, whoever opened it.
  useEffect(() => {
    if (isOpen) input.current?.focus()
  }, [isOpen])
  // The active option stays in view.
  useEffect(() => {
    if (isOpen && active >= 0) document.getElementById(optId(active))?.scrollIntoView?.({ block: 'nearest' })
  })

  const show = () => {
    if (isOpen || locked) return
    setOpen(true)
  }
  const close = () => setOpen(false)
  const finish = () => {
    setLeft(true)
    if (invalid) close()
    else settle()
  }
  const pick = (o: SelectOption) => {
    if (!o.disabled) choose(o.value)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(e)
    // An input method mid-conversion owns its keys.
    if (e.defaultPrevented || composing(e) || locked) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (chord(e)) return
      e.preventDefault()
      const at = isOpen ? Math.max(active, -1) : -1
      if (!isOpen) show()
      // Opened on the chosen option: it is the first stop.
      if (!isOpen && current && query === null) return
      const next = nextEnabled(shown, at, e.key === 'ArrowDown' ? 1 : -1)
      if (next >= 0) setMark(markAt(shown, next))
    } else if (e.key === 'Enter' && (isOpen || query !== null)) {
      e.preventDefault()
      const o = isOpen ? shown[active] : undefined
      if (o) pick(o)
      else finish()
    } else if (e.key === 'Escape' && (isOpen || query !== null)) {
      e.preventDefault()
      close()
      search(null)
    }
  }
  const places = new Map(shown.map((o, i) => [o, i]))
  const row = (o: SelectOption) => {
    const i = places.get(o) ?? -1
    return (
      <OptionRow
        key={o.value}
        o={o}
        id={optId(i)}
        selected={o.value === value}
        active={i === active}
        onPick={pick}
        onActive={() => setMark(markAt(shown, i))}
      />
    )
  }
  const listed = isOpen && shown.length > 0
  const vars: CSSVars = { ...fieldSizeVars(size), ...style }
  return (
    <FieldFrame
      {...frame}
      {...ids.frame}
      data-open={isOpen || undefined}
      className={cx('vsl-text-field vsl-combobox', className)}
      error={error}
      helper={helper}
      required={required}
      style={vars}
    >
      <div
        ref={pill}
        className="vsl-text-field__pill"
        onPointerDown={focusInside}
        data-invalid={error ? '' : undefined}
        data-disabled={disabled || undefined}
        data-icon={icon || (query === null && (current?.icon || current?.image)) ? '' : undefined}
      >
        {icon ? <Icon className="vsl-text-field__icon" name={icon} /> : query === null && <OptionLead o={current} />}
        <input
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          // biome-ignore lint/a11y/noAutofocus: only when the caller asks for it
          autoFocus={autoFocus}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          aria-label={ariaLabel}
          {...ids.control}
          {...inputProps}
          id={ids.control.id}
          aria-describedby={ids.control['aria-describedby']}
          ref={useMergedRef(input, inputRef)}
          className="vsl-text-field__input"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listed ? `${id}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={listed && active >= 0 ? optId(active) : undefined}
          value={text}
          onKeyDown={onKey}
          onClick={(e) => {
            inputProps?.onClick?.(e)
            show()
          }}
          onChange={(e) => {
            inputProps?.onChange?.(e)
            const q = e.target.value
            search(q)
            setLeft(false)
            setOpen(true)
            // The best match is ready for Enter; not in an emptied field, which Enter clears, nor where the text itself
            // can be the value.
            setMark(q.trim() && !allowCustom ? BEST : NONE)
          }}
          onBlur={(e) => {
            inputProps?.onBlur?.(e)
            finish()
          }}
        />
        {!hideClear && !locked && text !== '' && (
          <button
            type="button"
            className="vsl-combobox__button"
            aria-label={labels.clear}
            title={labels.clear}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              choose('')
              input.current?.focus()
            }}
          >
            <Icon className="vsl-combobox__icon" name="close" />
          </button>
        )}
        <button
          type="button"
          className="vsl-combobox__button"
          data-chevron=""
          // ↓ in the field does the same, so Tab passes it by (APG).
          tabIndex={-1}
          disabled={locked}
          aria-label={labels.open}
          aria-expanded={isOpen}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            input.current?.focus()
            if (isOpen) close()
            else show()
          }}
        >
          <Icon className="vsl-combobox__icon" name="expand_more" />
        </button>
      </div>
      {isOpen && (
        // biome-ignore lint/a11y/noStaticElementInteractions: a press on the sheet's own padding or scrollbar mustn't blur the field
        <div
          ref={sheet}
          popover="manual"
          className="vsl-select__sheet vsl-combobox__sheet"
          data-floating=""
          onMouseDown={(e) => e.preventDefault()}
        >
          {listed ? (
            <div id={`${id}-list`} role="listbox" className="vsl-select__list" aria-labelledby={ids.control.id}>
              <OptionGroups options={shown} row={row} />
            </div>
          ) : (
            <div className="vsl-select__empty" role="status">
              {loading ? labels.loading : labels.empty}
            </div>
          )}
        </div>
      )}
      <FormValue
        name={name}
        value={invalid ? undefined : now || undefined}
        disabled={disabled}
        probe={probe}
        onReset={reset}
      />
    </FieldFrame>
  )
}
