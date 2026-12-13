'use client'
// v2 MultiSelect (canon: Tile Settings isMulti): an --s2 card with a "Select all" header row + checkbox item rows.
// Keyboard: Tab between rows, Space / Enter flips. Parts: .lz-multi-select · __row[data-all] · __all · __count ·
// __icon · __meta · __name · __sub · __in-use. Tokens: --lz-card-radius 16 · --lz-field-bg · --lz-chip-radius 8.
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react'
import { FormValue } from '../a11y'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import { Check } from './check'
import './multiselect.css'

export interface MultiItem {
  value: string
  name: string
  sub?: string
  current?: boolean
  /** A glyph before the name (an output's headphones / speaker). */
  icon?: string
}
export interface MultiSelectProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onToggle' | 'onChange'> {
  items: MultiItem[]
  /** Selected values (controlled). Leave out, optionally with `defaultSelected`, for an uncontrolled list. */
  selected?: string[]
  defaultSelected?: string[]
  /** Flip one item. */
  onToggle?: (v: string) => void
  /** The "Select all" row. Default: selects every item, or clears them all when all are on — via `onChange`. */
  onAll?: () => void
  /** Fires with the whole new selection (an alternative to `onToggle` / `onAll`). */
  onChange?: (selected: string[]) => void
  /** Right side of the header row (`3 of 5`). Default `n / total`. */
  countLabel?: ReactNode
  /** Texts (i18n). */
  labels?: { all?: string; inUse?: string }
  /** Submits each selected value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}
const NONE: string[] = []

export function MultiSelect({
  items,
  selected: selectedProp,
  defaultSelected = NONE,
  onToggle,
  onAll,
  onChange,
  countLabel,
  labels = {},
  name,
  ...props
}: MultiSelectProps) {
  const [selected, setSelected] = useControlled(selectedProp, defaultSelected, onChange)
  const all = items.length > 0 && items.every((i) => selected.includes(i.value))
  const some = items.some((i) => selected.includes(i.value))
  const all_ = () => (onAll ? onAll() : setSelected(all ? [] : items.map((i) => i.value)))
  const flip = (v: string) => {
    onToggle?.(v)
    setSelected(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v])
  }
  const key = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    fn()
  }
  const { className, style, rest } = rootProps('lz-multi-select', props)
  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> brings UA borders and min-width quirks; role=group is equivalent
    <div role="group" {...rest} className={className} style={style}>
      {/* biome-ignore lint/a11y/useSemanticElements: a whole row is the checkbox (box + text + count), per the ARIA pattern */}
      <div
        className="lz-multi-select__row"
        data-all=""
        role="checkbox"
        aria-checked={all ? true : some ? 'mixed' : false}
        tabIndex={0}
        onClick={all_}
        onKeyDown={key(all_)}
      >
        <Check on={all} mixed={some && !all} aria-hidden />
        <span className="lz-multi-select__all">{labels.all ?? 'Select all'}</span>
        <span className="lz-multi-select__count">
          {countLabel ?? `${items.filter((i) => selected.includes(i.value)).length} / ${items.length}`}
        </span>
      </div>
      {items.map((i) => (
        // biome-ignore lint/a11y/useSemanticElements: a whole row is the checkbox (icon + name + sub), per the ARIA pattern
        <div
          key={i.value}
          className="lz-multi-select__row"
          role="checkbox"
          tabIndex={0}
          aria-checked={selected.includes(i.value)}
          onClick={() => flip(i.value)}
          onKeyDown={key(() => flip(i.value))}
        >
          <Check on={selected.includes(i.value)} aria-hidden />
          {i.icon && <Icon className="lz-multi-select__icon" name={i.icon} />}
          <div className="lz-multi-select__meta">
            <div className="lz-multi-select__name">{i.name}</div>
            {i.sub && <div className="lz-multi-select__sub">{i.sub}</div>}
          </div>
          {i.current && <span className="lz-multi-select__in-use">{labels.inUse ?? 'In use'}</span>}
        </div>
      ))}
      <FormValue name={name} value={selected} />
    </div>
  )
}
