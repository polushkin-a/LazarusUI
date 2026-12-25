'use client'
// MultiSelect: an --vsl-s2 card with a "Select all" header row + checkbox item rows.
// "Select all" is about the options in the list: a chosen value that isn't among them (a filtered list) stays chosen.
// Keyboard: Tab between rows, Space / Enter flips. Parts: .vsl-multi-select[data-disabled] · __row[data-all] · __all · __count ·
// __icon · __meta · __name · __sub · __in-use. Tokens: --vsl-multi-select-radius 16 · --vsl-field-bg · --vsl-chip-radius 8.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { Icon, type IconSource } from '../Icon'
import type { NativeProps, StyleProps } from '../system'
import { Check } from './check'
import { ControlFrame, type ControlFrameProps } from './field'
import './multiselect.css'

export interface MultiOption {
  value: string
  label: ReactNode
  sub?: string
  current?: boolean
  /** A glyph before the label (e.g. a device type). */
  icon?: IconSource
  disabled?: boolean
}
export interface MultiSelectProps
  extends StyleProps,
    ControlFrameProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: MultiOption[]
  /** Selected values (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled list. */
  value?: string[]
  defaultValue?: string[]
  /** Fires with the whole new selection, after a row flips or after "Select all", which picks every option listed (or,
   * when all are on, clears them). */
  onChange?: (value: string[]) => void
  /** `count` is the right side of the header row. */
  labels?: LabelsOf<'multiSelect'>
  disabled?: boolean
  /** Submits each selected value with a `<form>` under this name. */
  name?: string
  ref?: Ref<HTMLDivElement>
}
const NONE: string[] = []

export function MultiSelect({
  options,
  value,
  defaultValue = NONE,
  onChange,
  labels: own,
  disabled: off,
  name,
  ...props
}: MultiSelectProps) {
  const labels = useLabels('multiSelect', own)
  const [selected, setSelected, reset] = useControlled(value, defaultValue, onChange)
  const [disabled, probe] = useDisabled(off)
  const free = options.filter((i) => !i.disabled)
  const all = free.length > 0 && free.every((i) => selected.includes(i.value))
  const some = options.some((i) => selected.includes(i.value))
  const flipAll = () => {
    const rest = selected.filter((v) => !free.some((i) => i.value === v))
    setSelected(all ? rest : [...rest, ...free.map((i) => i.value)])
  }
  const flip = (v: string) => setSelected(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v])
  return (
    <ControlFrame name="vsl-multi-select" props={props}>
      {({ className, style, rest, a11y }) => (
        // biome-ignore lint/a11y/useSemanticElements: a <fieldset> brings UA borders and min-width quirks; role=group is equivalent
        <div
          role="group"
          aria-disabled={disabled || undefined}
          data-disabled={disabled || undefined}
          {...a11y}
          {...rest}
          className={className}
          style={style}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: a whole row is the checkbox (box + text + count), per the ARIA pattern */}
          <button
            type="button"
            className="vsl-multi-select__row vsl-unbutton"
            data-all=""
            role="checkbox"
            aria-checked={all ? true : some ? 'mixed' : false}
            disabled={disabled || !free.length}
            onClick={flipAll}
          >
            <Check on={all} mixed={some && !all} aria-hidden />
            <span className="vsl-multi-select__all">{labels.all}</span>
            <span className="vsl-multi-select__count">
              {labels.count(options.filter((i) => selected.includes(i.value)).length, options.length)}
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
              disabled={disabled || i.disabled}
              onClick={() => flip(i.value)}
            >
              <Check on={selected.includes(i.value)} aria-hidden />
              {i.icon && <Icon className="vsl-multi-select__icon" name={i.icon} />}
              <span className="vsl-multi-select__meta">
                <span className="vsl-multi-select__name">{i.label}</span>
                {i.sub && <span className="vsl-multi-select__sub">{i.sub}</span>}
              </span>
              {i.current && <span className="vsl-multi-select__in-use">{labels.inUse}</span>}
            </button>
          ))}
          <FormValue name={name} value={selected} disabled={disabled} probe={probe} onReset={reset} />
          {props.required && <RequiredCheck on={selected.length > 0} disabled={disabled} />}
        </div>
      )}
    </ControlFrame>
  )
}
