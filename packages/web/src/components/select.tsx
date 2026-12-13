'use client'
// v2 Select (canon: Ref - Components §09). A 44px --s2 pill that opens a --s1 popover (1px outline + drop shadow) —
// in the flow by default, or `floating` over the content below. The selected row is primary text + a right-aligned
// check (no fill); only the hovered / focused row fills. Options carry optional icons, pictures, shortcut hints, group
// headers and a disabled flag. Error ring + message, a note, an in-sheet filter (`searchable`) and a Browse square
// (`onBrowse`). Keyboard: Enter/Space/↓ opens, ↑/↓ move, Enter picks, Esc closes; a click outside closes.
// Parts: .lz-select[data-open][data-invalid][data-disabled] · __label · __row · __head · __value[data-set] · __chevron ·
// __browse · __sheet[data-floating] · __search · __search-input · __group-head · __option[data-selected][data-disabled]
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
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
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
  onPick?: (v: string) => void
  /** Alias of `onPick`. */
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
  ref?: Ref<HTMLDivElement>
}

export function Select({
  value: valueProp,
  defaultValue = '',
  onPick,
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
  ...props
}: SelectProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, (v: string) => {
    onPick?.(v)
    onChange?.(v)
  })
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const wrap = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const id = useId()
  const current = options.find((o) => o.value === value)
  const shown = searchable && q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options
  const groups = [...new Set(shown.map((o) => o.group).filter(Boolean))] as string[]
  const close = () => {
    setOpen(false)
    setQ('')
  }
  // A click outside closes the sheet.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) close()
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  const rows = () => [
    ...(sheet.current?.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])') ?? []),
  ]
  const move = (dir: 1 | -1) => {
    const all = rows()
    const at = all.indexOf(document.activeElement as HTMLElement)
    all[at < 0 ? (dir > 0 ? 0 : all.length - 1) : Math.max(0, Math.min(all.length - 1, at + dir))]?.focus()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      close()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) setOpen(true)
      else move(e.key === 'ArrowDown' ? 1 : -1)
    }
  }
  const pick = (o: SelectOption) => {
    if (o.disabled) return
    setValue(o.value)
    close()
  }
  const lead = (o: SelectOption | undefined) =>
    o?.image ? (
      <img className="lz-select__thumb" src={o.image} alt="" />
    ) : (
      o?.icon && <Icon className="lz-select__lead" name={o.icon} />
    )
  const renderRow = (o: SelectOption) => {
    const sel = o.value === value
    return (
      <div
        key={o.value}
        className="lz-select__option"
        role="option"
        tabIndex={-1}
        aria-selected={sel}
        aria-disabled={o.disabled || undefined}
        data-selected={sel || undefined}
        data-disabled={o.disabled || undefined}
        onClick={() => pick(o)}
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
  const shownOpen = open && !disabled
  const { className, style, rest } = rootProps('lz-select', props)
  return (
    <div
      data-open={shownOpen || undefined}
      data-invalid={error ? '' : undefined}
      data-disabled={disabled || undefined}
      {...rest}
      ref={(el: HTMLDivElement | null) => {
        wrap.current = el
        const r = props.ref
        if (typeof r === 'function') r(el)
        else if (r) r.current = el
      }}
      className={className}
      style={style}
      onKeyDown={onKey}
    >
      {label != null && (
        <label className="lz-field__label lz-select__label" htmlFor={`${id}-head`}>
          {label}
        </label>
      )}
      <div className="lz-select__row">
        <button
          id={`${id}-head`}
          type="button"
          className="lz-select__head"
          aria-haspopup="listbox"
          aria-expanded={shownOpen}
          aria-controls={`${id}-list`}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          // Closing forgets the query too — reopened, the list starts whole, not on a stale "No matches".
          onClick={() => !disabled && (open ? close() : setOpen(true))}
        >
          {lead(current)}
          <span className="lz-select__value" data-set={current ? '' : undefined}>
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
          id={`${id}-list`}
          role="listbox"
          className="lz-select__sheet"
          data-floating={floating || undefined}
        >
          {searchable && (
            <div className="lz-select__search">
              <Icon className="lz-select__lead" name="search" />
              <input
                className="lz-select__search-input"
                // biome-ignore lint/a11y/noAutofocus: the filter box only mounts when the user opens the sheet
                autoFocus
                value={q}
                placeholder={labels.search ?? 'Search…'}
                aria-label={labels.search ?? 'Search…'}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}
          {shown.length === 0 ? (
            <div className="lz-select__empty">{labels.empty ?? 'No matches'}</div>
          ) : groups.length > 0 ? (
            groups.map((g) => (
              // biome-ignore lint/a11y/useSemanticElements: an ARIA listbox groups options with role="group", not <fieldset>
              <div key={g} role="group" aria-label={g}>
                <div className="lz-select__group-head">{g}</div>
                {shown.filter((o) => o.group === g).map(renderRow)}
              </div>
            ))
          ) : (
            shown.map(renderRow)
          )}
        </div>
      )}
      {error ? (
        <div className="lz-select__note" data-error="" role="alert">
          <Icon className="lz-select__note-icon" name="error" />
          {error}
        </div>
      ) : (
        note && <div className="lz-select__note">{note}</div>
      )}
    </div>
  )
}
