'use client'
// v2 Select (canon: Ref - Components §09). A 44px --s2 pill that opens a --s1 popover (1px outline + drop shadow) —
// in the flow by default, or `floating` over the content below. The selected row is primary text + a right-aligned
// check (no fill); only the hovered / focused row fills. Options carry optional icons, pictures, shortcut hints, group
// headers and a disabled flag. Error ring + message, a note, an in-sheet filter (`searchable`) and a Browse square
// (`onBrowse`). Keyboard (APG): Enter / Space / ↓ / ↑ open on the selected option; ↑/↓ / Home / End move, a letter
// jumps (typeahead), Enter / Space pick and Esc closes — both return focus to the pill; Tab closes and moves on. With
// `searchable` the filter box is a combobox: focus stays in it and ↑/↓ move the active option (aria-activedescendant).
// `floating` sheets go to the browser's top layer and flip above the pill when there's no room below. `name` submits
// the value with a form.
// Parts: .lz-select[data-open][data-invalid][data-disabled] · __label · __row · __head · __value[data-set] · __chevron ·
// __browse · __sheet[data-floating][data-side] · __search · __search-input · __list · __group-head ·
// __option[data-selected][data-disabled][data-active]
// · __thumb · __name · __text · __sub · __hint · __check · __empty · __note[data-error]. Tokens: the field family
// (./field) + --lz-menu-radius 18 · --lz-menu-bg · --lz-menu-shadow · --lz-option-height 40 · --lz-option-radius 12 ·
// --lz-select-max-height 320 · --lz-thumb-radius 6 · --lz-z-popover 1000.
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
import { composing, FormValue, useFloating, useRovingKeys } from '../a11y'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled, useMergedRef } from '../system'
import './field.css'
import './select.css'

export interface SelectOption {
  value: string
  label: string
  icon?: string
  /** A picture before the label (a game's art, a friend's avatar): a URL or data URI, drawn 28 px tall. */
  image?: string
  /** A second, quieter line under the label (hours played, status). */
  sub?: string
  hint?: string
  group?: string
  disabled?: boolean
}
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
  error?: string
  /** A quiet note below (hidden while there's an error). */
  note?: string
  /** Show a filter box inside the sheet. */
  searchable?: boolean
  /** Adds a Browse square that calls this. */
  onBrowse?: () => void
  /** Float the sheet over what's below instead of pushing it down. */
  floating?: boolean
  /** Texts (i18n). */
  labels?: { search?: string; empty?: string; browse?: string }
  /** Submits the value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}

/** Options in the order the sheet renders them: ungrouped first, then each group under its header. */
function arrange(shown: SelectOption[]): SelectOption[] {
  const groups = [...new Set(shown.map((o) => o.group).filter(Boolean))]
  return [...shown.filter((o) => !o.group), ...groups.flatMap((g) => shown.filter((o) => o.group === g))]
}
/** The first option that can be picked (-1: none can). */
const firstEnabled = (list: SelectOption[]) => list.findIndex((o) => !o.disabled)

export function Select({
  value: valueProp,
  defaultValue = '',
  onChange,
  placeholder = '',
  options,
  label,
  disabled,
  error,
  note,
  searchable,
  onBrowse,
  floating,
  labels = {},
  name,
  ...props
}: SelectProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(-1)
  const wrap = useRef<HTMLDivElement>(null)
  const wrapRef = useMergedRef(wrap, props.ref)
  const head = useRef<HTMLButtonElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const id = useId()
  const current = options.find((o) => o.value === value)
  const matching = (query: string) =>
    searchable && query ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())) : options
  const shown = matching(q)
  // Ungrouped options first, then each group under its header — in the order they're rendered, so the ids line up.
  const groups = [...new Set(shown.map((o) => o.group).filter(Boolean))] as string[]
  const ordered = arrange(shown)
  const optId = (i: number) => `${id}-opt-${i}`
  const shownOpen = open && !disabled
  useFloating(row, sheet, shownOpen && !!floating, { matchWidth: true })

  const close = (refocus: boolean) => {
    setOpen(false)
    setQ('')
    setActive(-1)
    if (refocus) head.current?.focus()
  }
  const openSheet = () => {
    const at = ordered.findIndex((o) => o.value === value && !o.disabled)
    setActive(at >= 0 ? at : firstEnabled(ordered))
    setOpen(true)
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
  useEffect(() => {
    if (!shownOpen || searchable) return
    const l = list.current
    const target =
      l?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]:not([aria-disabled="true"])') ??
      l?.querySelector<HTMLElement>('[role="option"]:not([aria-disabled="true"])')
    target?.focus()
  }, [shownOpen, searchable])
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
      if (!shownOpen) openSheet()
      else list.current?.querySelector<HTMLElement>('[role="option"]:not([aria-disabled="true"])')?.focus()
    }
  }
  const enabledAt = (from: number, dir: 1 | -1) => {
    for (let i = from; i >= 0 && i < ordered.length; i += dir) if (!ordered[i].disabled) return i
    return -1
  }
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (composing(e)) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const dir = e.key === 'ArrowDown' ? 1 : -1
      const next = enabledAt(active < 0 ? (dir > 0 ? 0 : ordered.length - 1) : active + dir, dir)
      if (next >= 0) setActive(next)
    } else if (e.key === 'Enter' && active >= 0 && ordered[active]) {
      e.preventDefault()
      pick(ordered[active])
    }
  }
  const pick = (o: SelectOption) => {
    if (o.disabled) return
    setValue(o.value)
    close(true)
  }
  const lead = (o: SelectOption | undefined) =>
    o?.image ? (
      <img className="lz-select__thumb" src={o.image} alt="" />
    ) : (
      o?.icon && <Icon className="lz-select__lead" name={o.icon} />
    )
  const renderRow = (o: SelectOption) => {
    const i = ordered.indexOf(o)
    const sel = o.value === value
    return (
      <div
        key={o.value}
        id={optId(i)}
        className="lz-select__option"
        role="option"
        tabIndex={searchable ? undefined : -1}
        aria-selected={sel}
        aria-disabled={o.disabled || undefined}
        data-selected={sel || undefined}
        data-disabled={o.disabled || undefined}
        data-active={searchable && i === active ? '' : undefined}
        onClick={() => pick(o)}
        // In the combobox the filter box keeps focus: a press on an option mustn't blur it.
        onMouseDown={searchable ? (e) => e.preventDefault() : undefined}
        onPointerMove={searchable && !o.disabled ? () => setActive(i) : undefined}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          pick(o)
        }}
      >
        {lead(o)}
        {o.sub ? (
          <span className="lz-select__text">
            <span className="lz-select__name">{o.label}</span>
            <span className="lz-select__sub">{o.sub}</span>
          </span>
        ) : (
          <span className="lz-select__name">{o.label}</span>
        )}
        {o.hint && <span className="lz-select__hint">{o.hint}</span>}
        {sel && <Icon className="lz-select__check" name="check" />}
      </div>
    )
  }
  const labelId = `${id}-label`
  const valueId = `${id}-value`
  const noteId = `${id}-note`
  const { className, style, rest } = rootProps('lz-select', props)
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
        <label className="lz-field__label lz-select__label" id={labelId} htmlFor={`${id}-head`}>
          {label}
        </label>
      )}
      <div className="lz-select__row" ref={row}>
        <button
          ref={head}
          id={`${id}-head`}
          type="button"
          className="lz-select__head"
          aria-haspopup="listbox"
          aria-expanded={shownOpen}
          aria-controls={shownOpen && shown.length ? `${id}-list` : undefined}
          // The name reads the label and then the current value, as a native <select> does.
          aria-labelledby={label != null ? `${labelId} ${valueId}` : undefined}
          aria-describedby={error || note ? noteId : undefined}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          // Closing forgets the query too — reopened, the list starts whole, not on a stale "No matches".
          onClick={() => !disabled && (open ? close(true) : openSheet())}
        >
          {lead(current)}
          <span className="lz-select__value" id={valueId} data-set={current ? '' : undefined}>
            {current ? current.label : placeholder}
          </span>
          <span className="lz-select__chevron">
            <Icon className="lz-select__chevron-icon" name="expand_more" />
          </span>
        </button>
        {onBrowse && (
          <button
            type="button"
            className="lz-select__browse"
            onClick={onBrowse}
            title={labels.browse ?? 'Browse'}
            aria-label={labels.browse ?? 'Browse'}
          >
            <Icon className="lz-select__browse-icon" name="folder_open" />
          </button>
        )}
      </div>
      {shownOpen && (
        <div
          ref={sheet}
          className="lz-select__sheet"
          data-floating={floating || undefined}
          popover={floating ? 'manual' : undefined}
        >
          {searchable && (
            <div className="lz-select__search">
              <Icon className="lz-select__lead" name="search" />
              <input
                className="lz-select__search-input"
                role="combobox"
                aria-expanded
                aria-controls={shown.length ? `${id}-list` : undefined}
                aria-autocomplete="list"
                aria-activedescendant={active >= 0 && ordered[active] ? optId(active) : undefined}
                autoFocus
                value={q}
                placeholder={labels.search ?? 'Search…'}
                aria-label={labels.search ?? 'Search…'}
                onKeyDown={onSearchKey}
                onChange={(e) => {
                  setQ(e.target.value)
                  setActive(firstEnabled(arrange(matching(e.target.value))))
                }}
              />
            </div>
          )}
          {shown.length === 0 ? (
            <div className="lz-select__empty" role="status">
              {labels.empty ?? 'No matches'}
            </div>
          ) : (
            <div
              ref={list}
              id={`${id}-list`}
              role="listbox"
              className="lz-select__list"
              aria-labelledby={label != null ? labelId : undefined}
              onKeyDown={searchable ? undefined : onListKey}
            >
              {shown.filter((o) => !o.group).map(renderRow)}
              {groups.map((g) => (
                // biome-ignore lint/a11y/useSemanticElements: an ARIA listbox groups options with role="group", not <fieldset>
                <div key={g} role="group" aria-label={g}>
                  <div className="lz-select__group-head" aria-hidden>
                    {g}
                  </div>
                  {shown.filter((o) => o.group === g).map(renderRow)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {error ? (
        <div className="lz-select__note" id={noteId} data-error="" role="alert">
          <Icon className="lz-select__note-icon" name="error" />
          {error}
        </div>
      ) : (
        note && (
          <div className="lz-select__note" id={noteId}>
            {note}
          </div>
        )
      )}
      <FormValue name={name} value={value || undefined} disabled={disabled} />
    </div>
  )
}
