'use client'
// Select. A 44px --vsl-s2 pill that opens a --vsl-s1 popover (1px outline + drop shadow) —
// in the flow by default, or `floating` over the content below. The selected row is primary text + a right-aligned
// check (no fill); only the hovered / focused row fills. Options carry optional icons, pictures, shortcut hints, group
// headers and a disabled flag. Error ring + message, a note, an in-sheet filter (`searchable`) and a Browse square
// (`onBrowse`). Keyboard (APG): Enter / Space / ↓ / ↑ open on the selected option; ↑/↓ / Home / End move, a letter
// jumps (typeahead), Enter / Space pick and Esc closes — both return focus to the pill; Tab closes and moves on. With
// `searchable` the filter box is a combobox: focus stays in it and ↑/↓ move the active option (aria-activedescendant).
// `floating` sheets go to the browser's top layer and flip above the pill when there's no room below. `name` submits
// the value with a form.
// Parts: .vsl-select[data-open][data-invalid][data-disabled] · __label · __row · __head · __value[data-set] ·
// __chevron · __browse · __sheet[data-floating][data-side] · __search · __search-input · __list · __group-head ·
// __option[data-selected][data-disabled][data-active]
// · __thumb · __name · __text · __sub · __hint · __check · __empty · __note[data-error]. Tokens: the field family
// (./field) + --vsl-menu-radius 18 · --vsl-menu-bg · --vsl-menu-shadow · --vsl-option-height 40 · --vsl-option-radius
// 12 · --vsl-select-max-height 320 · --vsl-thumb-radius 6 · --vsl-z-popover 1000.
import { useControlled, useLabels, useOpen } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import {
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { matchesText } from '@vessel-ui/core/internal'
import { composing, useFloating, useRovingKeys } from '../a11y'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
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
import { REQUIRED } from './field'
import './select.css'

export type { SelectOption } from './options'
export interface SelectProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  /** Selected value (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled select. */
  value?: string
  defaultValue?: string
  /** Fires with the picked option's value. */
  onChange?: (v: string) => void
  placeholder?: string
  options: SelectOption[]
  /** Text above the pill. */
  label?: ReactNode
  disabled?: boolean
  /** Adds a red `*` after the label; without a choice the form isn't submitted. */
  required?: boolean
  /** Red message below the pill: replaces the helper. */
  error?: ReactNode
  /** Grey hint below the pill. */
  helper?: ReactNode
  /** Show a filter box inside the sheet: it finds every typed word in the label or `sub`, with or without accents. */
  searchable?: boolean
  /** Adds a Browse square that calls this. */
  onBrowse?: () => void
  /** Float the sheet over what's below instead of pushing it down. */
  floating?: boolean
  /** Whether the list is open (controlled); leave out and the field keeps it itself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Its texts. */
  labels?: LabelsOf<'select'>
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}

export function Select({
  value: valueProp,
  defaultValue = '',
  onChange,
  placeholder = '',
  options,
  label,
  disabled: off,
  required,
  error,
  helper,
  searchable,
  onBrowse,
  floating,
  labels: own,
  open: openProp,
  defaultOpen,
  onOpenChange,
  name,
  'aria-label': ariaLabel,
  ...props
}: SelectProps) {
  const labels = useLabels('select', own)
  const [disabled, probe] = useDisabled(off)
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange)
  const [q, setQ] = useState('')
  const [mark, setMark] = useState(() => markAt([], -1))
  const wrap = useRef<HTMLDivElement>(null)
  const wrapRef = useMergedRef(wrap, props.ref)
  const head = useRef<HTMLButtonElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const id = useId()
  const current = options.find((o) => o.value === value)
  const matching = (query: string) =>
    searchable && query ? options.filter((o) => matchesText(`${o.label} ${o.sub ?? ''}`, query)) : options
  const shown = matching(q)
  // In the order they're rendered, so the ids line up.
  const ordered = arrange(shown)
  const active = placeOf(ordered, mark)
  const optId = (i: number) => `${id}-opt-${i}`
  const shownOpen = open && !disabled
  useFloating(row, sheet, shownOpen && !!floating, { matchWidth: true })

  // Opened by a press, a key or the app: whole, and on the chosen option.
  const [was, setWas] = useState(false)
  if (shownOpen !== was) {
    setWas(shownOpen)
    setQ('')
    const all = arrange(options)
    const at = all.findIndex((o) => o.value === value && !o.disabled)
    setMark(markAt(all, !shownOpen ? -1 : at >= 0 ? at : firstEnabled(all)))
  }
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) head.current?.focus()
  }
  // A click outside closes the sheet (focus stays where the click put it).
  useEffect(() => {
    if (!shownOpen) return
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  })
  // Opened without a filter box: focus goes to the selected option (or the first enabled one).
  const enter = () => {
    const l = list.current
    const target =
      l?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]:not([aria-disabled="true"])') ??
      l?.querySelector<HTMLElement>('[role="option"]:not([aria-disabled="true"])') ??
      head.current
    target?.focus()
  }
  useEffect(() => {
    if (shownOpen && !searchable) enter()
  }, [shownOpen, searchable])
  // And again when the option it was on is gone: the keys of the list work inside it only.
  useEffect(() => {
    if (shownOpen && !searchable && document.activeElement === document.body) enter()
  }, [options])
  // Closed by the app with the focus inside: the pill takes it, not <body>.
  useEffect(() => {
    if (!shownOpen) return
    return () => {
      if (document.activeElement === document.body) head.current?.focus()
    }
  }, [shownOpen])
  // The combobox's active option stays in view.
  useEffect(() => {
    if (shownOpen && searchable && active >= 0)
      document.getElementById(optId(active))?.scrollIntoView?.({ block: 'nearest' })
  })

  const onListKey = useRovingKeys({ items: '[role="option"]', orientation: 'vertical', loop: false, typeahead: true })
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    // An input method mid-conversion owns its keys (Escape drops the candidate, not the sheet).
    if (e.defaultPrevented || composing(e)) return
    if (e.key === 'Escape' && shownOpen) {
      e.preventDefault()
      close(true)
    } else if (e.key === 'Tab' && shownOpen) {
      // Close and let the Tab carry on from the pill (forward to the next field, or back with Shift).
      close(true)
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target === head.current) {
      e.preventDefault()
      if (!shownOpen) setOpen(true)
      else list.current?.querySelector<HTMLElement>('[role="option"]:not([aria-disabled="true"])')?.focus()
    }
  }
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (composing(e)) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = nextEnabled(ordered, active, e.key === 'ArrowDown' ? 1 : -1)
      if (next >= 0) setMark(markAt(ordered, next))
    } else if (e.key === 'Enter') {
      // Without a match, too: Enter in this box is never a submit of the form around it.
      e.preventDefault()
      const o = ordered[active]
      if (o) pick(o)
    }
  }
  const pick = (o: SelectOption) => {
    if (o.disabled) return
    if (o.value !== value) setValue(o.value)
    close(true)
  }
  const places = new Map(ordered.map((o, i) => [o, i]))
  const renderRow = (o: SelectOption) => {
    const i = places.get(o) ?? -1
    return (
      <OptionRow
        key={o.value}
        o={o}
        id={optId(i)}
        selected={o.value === value}
        active={searchable ? i === active : undefined}
        onPick={pick}
        onActive={() => setMark(markAt(ordered, i))}
      />
    )
  }
  const labelId = `${id}-label`
  const valueId = `${id}-value`
  const noteId = `${id}-note`
  const { className, style, rest } = rootProps('vsl-select', props)
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys bubble up from the pill and the listbox (one handler for both)
    <div
      data-open={shownOpen || undefined}
      data-invalid={error ? '' : undefined}
      data-disabled={disabled || undefined}
      {...rest}
      ref={wrapRef}
      className={className}
      style={style}
      // The caller's keys run too; onKey itself skips a key the caller prevented.
      onKeyDown={(e) => {
        rest.onKeyDown?.(e)
        onKey(e)
      }}
    >
      {label != null && (
        <label className="vsl-field__label vsl-select__label" id={labelId} htmlFor={`${id}-head`}>
          {label}
          {required && REQUIRED}
        </label>
      )}
      <div className="vsl-select__row" ref={row}>
        <button
          ref={head}
          id={`${id}-head`}
          type="button"
          className="vsl-select__head"
          aria-haspopup="listbox"
          aria-expanded={shownOpen}
          aria-controls={shownOpen && shown.length ? `${id}-list` : undefined}
          // The name reads the label and then the current value, as a native <select> does.
          aria-labelledby={label != null ? `${labelId} ${valueId}` : undefined}
          aria-label={ariaLabel && `${ariaLabel}, ${current?.label ?? placeholder}`}
          aria-describedby={error || helper ? noteId : undefined}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          // Closing forgets the query too — reopened, the list starts whole, not on a stale "No matches".
          onClick={() => !disabled && (open ? close(true) : setOpen(true))}
        >
          <OptionLead o={current} />
          <span className="vsl-select__value" id={valueId} data-set={current ? '' : undefined}>
            {current ? current.label : placeholder}
          </span>
          <span className="vsl-select__chevron">
            <Icon className="vsl-select__chevron-icon" name="expand_more" />
          </span>
        </button>
        {onBrowse && (
          <button
            type="button"
            className="vsl-select__browse"
            disabled={disabled}
            onClick={onBrowse}
            title={labels.browse}
            aria-label={labels.browse}
          >
            <Icon className="vsl-select__browse-icon" name="folder_open" />
          </button>
        )}
      </div>
      {shownOpen && (
        <div
          ref={sheet}
          className="vsl-select__sheet"
          data-floating={floating || undefined}
          popover={floating ? 'manual' : undefined}
        >
          {searchable && (
            <div className="vsl-select__search">
              <Icon className="vsl-select__lead" name="search" />
              <input
                className="vsl-select__search-input"
                role="combobox"
                aria-expanded
                aria-controls={shown.length ? `${id}-list` : undefined}
                aria-autocomplete="list"
                aria-activedescendant={active >= 0 && ordered[active] ? optId(active) : undefined}
                autoFocus
                value={q}
                placeholder={labels.search}
                aria-label={labels.search}
                onKeyDown={onSearchKey}
                onChange={(e) => {
                  setQ(e.target.value)
                  const found = arrange(matching(e.target.value))
                  setMark(markAt(found, firstEnabled(found)))
                }}
              />
            </div>
          )}
          {shown.length === 0 ? (
            <div className="vsl-select__empty" role="status">
              {labels.empty}
            </div>
          ) : (
            <div
              ref={list}
              id={`${id}-list`}
              role="listbox"
              className="vsl-select__list"
              aria-labelledby={label != null ? labelId : undefined}
              aria-label={ariaLabel}
              onKeyDown={searchable ? undefined : onListKey}
            >
              <OptionGroups options={shown} row={renderRow} />
            </div>
          )}
        </div>
      )}
      {error ? (
        <div className="vsl-select__note" id={noteId} data-error="" role="alert">
          <Icon className="vsl-select__note-icon" name="error" filled />
          {error}
        </div>
      ) : (
        helper && (
          <div className="vsl-select__note" id={noteId}>
            {helper}
          </div>
        )
      )}
      <FormValue name={name} value={value || undefined} disabled={disabled} probe={probe} onReset={reset} />
      {required && <RequiredCheck on={value !== ''} disabled={disabled} focus={() => head.current?.focus()} />}
    </div>
  )
}
