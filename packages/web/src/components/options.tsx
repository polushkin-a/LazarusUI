'use client'
// The rows of an options sheet, shared by Select and Combobox. Styles: ./select.css (.vsl-select__option …). Not part
// of the public API but for the `SelectOption` type.
import type { ReactNode } from 'react'
import { Icon, type IconSource } from '../Icon'

export interface SelectOption {
  value: string
  label: string
  icon?: IconSource
  /** A picture before the label (a cover, an avatar): a URL or data URI, drawn 28 px tall. */
  image?: string
  /** A second, quieter line under the label (a date, a status). */
  sub?: string
  hint?: string
  group?: string
  disabled?: boolean
}
/** The group names, in the order they first come up. */
const groupsOf = (options: SelectOption[]) => [...new Set(options.map((o) => o.group).filter(Boolean))] as string[]
const inGroup = (options: SelectOption[], g: string) => options.filter((o) => o.group === g)

/** Options in the order the sheet renders them: ungrouped first, then each group under its header. */
export const arrange = (options: SelectOption[]): SelectOption[] => [
  ...options.filter((o) => !o.group),
  ...groupsOf(options).flatMap((g) => inGroup(options, g)),
]
/** The first option that can be picked (-1: none can). */
export const firstEnabled = (list: SelectOption[]) => list.findIndex((o) => !o.disabled)
/** The option `dir` of `from` that can be picked, from either end when `from` is -1 (-1: there is none). */
export function nextEnabled(list: SelectOption[], from: number, dir: 1 | -1): number {
  for (let i = from < 0 ? (dir > 0 ? 0 : list.length - 1) : from + dir; i >= 0 && i < list.length; i += dir)
    if (!list[i]?.disabled) return i
  return -1
}

/** The option the keys are on: its value with its place, since the options may change under it (a server's). */
export type Mark = { at: number; value?: string }
export const markAt = (list: SelectOption[], at: number): Mark => ({ at, value: list[at]?.value })
/** Where a marked option is now (-1: gone). Its old place first: two options may share a value. */
export const placeOf = (list: SelectOption[], { at, value }: Mark): number =>
  list[at]?.value === value ? at : list.findIndex((o) => o.value === value)

/** The picture or icon before a label. */
export function OptionLead({ o }: { o: SelectOption | undefined }) {
  if (o?.image) return <img className="vsl-select__thumb" src={o.image} alt="" />
  return o?.icon ? <Icon className="vsl-select__lead" name={o.icon} /> : null
}

export function OptionRow({
  o,
  id,
  selected,
  active,
  start,
  onPick,
  onActive,
}: {
  o: SelectOption
  id?: string
  selected: boolean
  /** Set when a text box keeps the focus and points at its active option; left out, the option itself takes focus. */
  active?: boolean
  /** The one that takes the focus when a popup opens. */
  start?: boolean
  onPick: (o: SelectOption) => void
  /** The pointer is on it. */
  onActive?: () => void
}) {
  const box = active !== undefined
  return (
    <div
      id={id}
      className="vsl-select__option"
      role="option"
      tabIndex={box ? undefined : -1}
      aria-selected={selected}
      aria-disabled={o.disabled || undefined}
      data-selected={selected || undefined}
      data-disabled={o.disabled || undefined}
      data-active={active ? '' : undefined}
      data-autofocus={start ? '' : undefined}
      onClick={() => onPick(o)}
      // The text box keeps focus: a press on an option mustn't blur it.
      onMouseDown={box ? (e) => e.preventDefault() : undefined}
      onPointerMove={box && !o.disabled ? onActive : undefined}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        onPick(o)
      }}
    >
      <OptionLead o={o} />
      {o.sub ? (
        <span className="vsl-select__text">
          <span className="vsl-select__name">{o.label}</span>
          <span className="vsl-select__sub">{o.sub}</span>
        </span>
      ) : (
        <span className="vsl-select__name">{o.label}</span>
      )}
      {o.hint && <span className="vsl-select__hint">{o.hint}</span>}
      {selected && <Icon className="vsl-select__check" name="check_bold" />}
    </div>
  )
}

/** The rows, ungrouped ones first, then each group under its header. */
export function OptionGroups({ options, row }: { options: SelectOption[]; row: (o: SelectOption) => ReactNode }) {
  return (
    <>
      {options.filter((o) => !o.group).map(row)}
      {groupsOf(options).map((g) => (
        // biome-ignore lint/a11y/useSemanticElements: an ARIA listbox groups options with role="group", not <fieldset>
        <div key={g} role="group" aria-label={g}>
          <div className="vsl-select__group-head" aria-hidden>
            {g}
          </div>
          {inGroup(options, g).map(row)}
        </div>
      ))}
    </>
  )
}
