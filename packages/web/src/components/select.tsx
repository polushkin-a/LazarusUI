// v2 Select (canon: Ref - Components §09). A 44px --s2 pill that opens a --s1 popover (1px outline + drop shadow) —
// in the flow by default, or `floating` over the content below. The selected row is primary text + a right-aligned
// check (no fill); only the hovered / focused row fills. Options carry optional icons, pictures, shortcut hints, group
// headers and a disabled flag. Error ring + message, a note, an in-sheet filter (`searchable`) and a Browse square
// (`onBrowse`). Keyboard: Enter/Space/↓ opens, ↑/↓ move, Enter picks, Esc closes; a click outside closes.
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
import { type NativeProps, rootProps, sc, type StyleProps, useControlled } from '../system'
import { Caption } from './field'
import {
  BrowseSq,
  Chevron,
  Empty,
  GroupHead,
  HeadRow,
  OptHint,
  OptionRow,
  OptionsSheet,
  OptName,
  OptSub,
  OptText,
  SearchBox,
  SearchInp,
  SelectHead,
  SelectNote,
  SelectValue,
  SelectWrap,
  Thumb,
} from './select.styles'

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
  const headRing = error ? 'inset 0 0 0 2px var(--crit)' : open && !disabled ? 'inset 0 0 0 2px var(--primary)' : 'none'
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
  const renderRow = (o: SelectOption) => {
    const sel = o.value === value
    return (
      <OptionRow
        key={o.value}
        className="lz-Select-option"
        role="option"
        tabIndex={-1}
        aria-selected={sel}
        aria-disabled={o.disabled || undefined}
        $sel={sel}
        $disabled={o.disabled}
        onClick={() => pick(o)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          pick(o)
        }}
      >
        {o.image ? (
          <Thumb src={o.image} alt="" />
        ) : (
          o.icon && <Icon name={o.icon} size={sc(18)} color="var(--on-var)" />
        )}
        {o.sub ? (
          <OptText>
            <OptName>{o.label}</OptName>
            <OptSub>{o.sub}</OptSub>
          </OptText>
        ) : (
          <OptName>{o.label}</OptName>
        )}
        {o.hint && <OptHint>{o.hint}</OptHint>}
        {sel && <Icon name="check" size={sc(19)} color="var(--primary)" />}
      </OptionRow>
    )
  }
  const { className, style, rest } = rootProps('lz-Select', props)
  return (
    <SelectWrap
      $op={disabled ? 0.45 : 1}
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
        <Caption as="label" htmlFor={`${id}-head`} style={{ display: 'block', marginBottom: sc(7) }}>
          {label}
        </Caption>
      )}
      <HeadRow>
        <SelectHead
          id={`${id}-head`}
          type="button"
          className="lz-Select-head"
          aria-haspopup="listbox"
          aria-expanded={open && !disabled}
          aria-controls={`${id}-list`}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          style={{ boxShadow: headRing }}
          $open={open && !disabled}
          $disabled={!!disabled}
          // Closing forgets the query too — reopened, the list starts whole, not on a stale "No matches".
          onClick={() => !disabled && (open ? close() : setOpen(true))}
        >
          {current?.image ? (
            <Thumb src={current.image} alt="" />
          ) : (
            current?.icon && <Icon name={current.icon} size={sc(18)} color="var(--on-var)" />
          )}
          <SelectValue $set={!!current}>{current ? current.label : placeholder}</SelectValue>
          <Chevron $open={open && !disabled}>
            <Icon name="expand_more" size={sc(22)} />
          </Chevron>
        </SelectHead>
        {onBrowse && (
          <BrowseSq
            type="button"
            onClick={onBrowse}
            title={labels.browse ?? 'Browse'}
            aria-label={labels.browse ?? 'Browse'}
          >
            <Icon name="folder_open" size={sc(21)} color="currentColor" />
          </BrowseSq>
        )}
      </HeadRow>
      {open && !disabled && (
        <OptionsSheet ref={sheet} id={`${id}-list`} role="listbox" className="lz-Select-sheet" $floating={floating}>
          {searchable && (
            <SearchBox>
              <Icon name="search" size={sc(18)} color="var(--on-var)" />
              <SearchInp
                autoFocus
                value={q}
                placeholder={labels.search ?? 'Search…'}
                aria-label={labels.search ?? 'Search…'}
                onChange={(e) => setQ(e.target.value)}
              />
            </SearchBox>
          )}
          {shown.length === 0 ? (
            <Empty>{labels.empty ?? 'No matches'}</Empty>
          ) : groups.length > 0 ? (
            groups.map((g) => (
              // biome-ignore lint/a11y/useSemanticElements: an ARIA listbox groups options with role="group", not <fieldset>
              <div key={g} role="group" aria-label={g}>
                <GroupHead>{g}</GroupHead>
                {shown.filter((o) => o.group === g).map(renderRow)}
              </div>
            ))
          ) : (
            shown.map(renderRow)
          )}
        </OptionsSheet>
      )}
      {error ? (
        <SelectNote $err role="alert">
          <Icon name="error" size={sc(15)} color="var(--crit)" />
          {error}
        </SelectNote>
      ) : (
        note && <SelectNote>{note}</SelectNote>
      )}
    </SelectWrap>
  )
}
