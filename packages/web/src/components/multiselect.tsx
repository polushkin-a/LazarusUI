'use client'
// MultiSelect: an --vsl-s2 card with a "Select all" header row + checkbox item rows.
// Keyboard: Tab between rows, Space / Enter flips. Parts: .vsl-multi-select · __row[data-all] · __all · __count ·
// __icon · __meta · __name · __sub · __in-use. Tokens: --vsl-card-radius 16 · --vsl-field-bg · --vsl-chip-radius 8.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { FormValue } from '../form'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import { Check } from './check'
import './multiselect.css'

export interface MultiOption {
  value: string
  label: ReactNode
  sub?: string
  current?: boolean
  /** A glyph before the label (e.g. a device type). */
  icon?: string
}
export interface MultiSelectProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  options: MultiOption[]
  /** Selected values (controlled). Leave out, optionally with `defaultSelected`, for an uncontrolled list. */
  selected?: string[]
  defaultSelected?: string[]
  /** Fires with the whole new selection — after a row flips, or after "Select all" selects every item (clears them all
   * when all are on). */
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
  options,
  selected: selectedProp,
  defaultSelected = NONE,
  onChange,
  countLabel,
  labels = {},
  name,
  ...props
}: MultiSelectProps) {
  const [selected, setSelected, reset] = useControlled(selectedProp, defaultSelected, onChange)
  const all = options.length > 0 && options.every((i) => selected.includes(i.value))
  const some = options.some((i) => selected.includes(i.value))
  const all_ = () => setSelected(all ? [] : options.map((i) => i.value))
  const flip = (v: string) => setSelected(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v])
  const { className, style, rest } = rootProps('vsl-multi-select', props)
  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> brings UA borders and min-width quirks; role=group is equivalent
    <div role="group" {...rest} className={className} style={style}>
      {/* biome-ignore lint/a11y/useSemanticElements: a whole row is the checkbox (box + text + count), per the ARIA pattern */}
      <button
        type="button"
        className="vsl-multi-select__row vsl-unbutton"
        data-all=""
        role="checkbox"
        aria-checked={all ? true : some ? 'mixed' : false}
        onClick={all_}
      >
        <Check on={all} mixed={some && !all} aria-hidden />
        <span className="vsl-multi-select__all">{labels.all ?? 'Select all'}</span>
        <span className="vsl-multi-select__count">
          {countLabel ?? `${options.filter((i) => selected.includes(i.value)).length} / ${options.length}`}
        </span>
      </button>
      {options.map((i) => (
        // biome-ignore lint/a11y/useSemanticElements: a whole row is the checkbox (icon + name + sub), per the ARIA pattern
        <button
          type="button"
          key={i.value}
          className="vsl-multi-select__row vsl-unbutton"
          role="checkbox"
          aria-checked={selected.includes(i.value)}
          onClick={() => flip(i.value)}
        >
          <Check on={selected.includes(i.value)} aria-hidden />
          {i.icon && <Icon className="vsl-multi-select__icon" name={i.icon} />}
          <span className="vsl-multi-select__meta">
            <span className="vsl-multi-select__name">{i.label}</span>
            {i.sub && <span className="vsl-multi-select__sub">{i.sub}</span>}
          </span>
          {i.current && <span className="vsl-multi-select__in-use">{labels.inUse ?? 'In use'}</span>}
        </button>
      ))}
      <FormValue name={name} value={selected} onReset={reset} />
    </div>
  )
}
