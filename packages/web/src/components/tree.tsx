'use client'
// tree select. Sections → groups → items with tri-state
// checkboxes that roll up; counts show ticked/total; rows flagged `warn` carry a warning. Rows with a
// `group` nest under an expandable group row. The ticked item paths are the value (`value` / `defaultValue` /
// `onChange`, plus `name` for forms).
// Keyboard (APG tree view): one tab stop; ↑/↓ move, → expands (or steps into a branch), ← collapses (or steps out to
// the parent), Home / End, a letter jumps; Space ticks the focused row (a branch ticks all its items), Enter toggles
// a branch open / ticks an item. A `disabled` section can't be ticked or opened.
// Parts: .vsl-tree-select · __group · __row[data-depth][data-open][data-leaf][data-checked][data-disabled] · __chevron
// · __chevron-icon · __spacer · __box[data-checked] · __box-icon · __icon · __meta · __name · __warn-icon · __path ·
// __count · __value[data-crit].
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { openAtFirst } from '@unspoken/vessel-ui-core/internal'
import { type HTMLAttributes, type KeyboardEvent, type MouseEvent, type Ref, useId, useState } from 'react'
import { chord, idPart, isRtl, useRovingKeys } from '../a11y'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { Icon, type IconSource } from '../Icon'
import type { NativeProps, StyleProps } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './tree.css'

export interface TreeRow {
  path: string
  name: string
  value?: string
  /** Value tone: --vsl-crit when over its limit. */
  crit?: boolean
  warn?: boolean
  /** Group (Reports / Notes / …) — rows with one nest under a group row. */
  group?: string
}
export interface TreeSection {
  id: string
  name: string
  icon: IconSource
  /** How many items the section has, when `rows` holds only some of them: its box is then never all ticked. Default: the `rows`. */
  total?: number
  rows: TreeRow[]
  disabled?: boolean
}

function Box({ on, mixed, onClick }: { on: boolean; mixed?: boolean; onClick?: (e: MouseEvent) => void }) {
  return (
    <span className="vsl-tree-select__box" data-checked={on || mixed || undefined} aria-hidden onClick={onClick}>
      {on || mixed ? <Icon className="vsl-tree-select__box-icon" name={mixed ? 'remove_bold' : 'check_bold'} /> : null}
    </span>
  )
}

export interface TreeSelectProps
  extends StyleProps,
    ControlFrameProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  sections: TreeSection[]
  /** Ticked item paths (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled tree. */
  value?: string[]
  defaultValue?: string[]
  /** Fires with every ticked path after a change. */
  onChange?: (paths: string[]) => void
  /** Rows open at first: section ids and `section/group` keys. Default: the first section. */
  defaultExpanded?: string[]
  /** Nothing can be ticked; branches still open. */
  disabled?: boolean
  /** Submits each ticked path with a `<form>` under this name. */
  name?: string
  /** `warn` stands under a `warn` row. */
  labels?: LabelsOf<'treeSelect'>
  ref?: Ref<HTMLDivElement>
}

const EMPTY: string[] = []

export function TreeSelect({
  sections,
  value: valueProp,
  defaultValue = EMPTY,
  onChange,
  defaultExpanded,
  disabled: offProp,
  name,
  labels: own,
  ...props
}: TreeSelectProps) {
  const labels = useLabels('treeSelect', own)
  const [off, probe] = useDisabled(offProp)
  const base = useId()
  const [checked, setChecked, reset] = useControlled(valueProp, defaultValue, onChange)
  const on = new Set(checked)
  // section ids and `${section}/${group}` keys → expanded
  const [open, setOpen] = useState(() => openAtFirst(sections, defaultExpanded))
  const [focusKey, setFocusKey] = useState<string>(() => `s:${sections[0]?.id ?? ''}`)
  const setOpenKey = (k: string, v: boolean) => setOpen((o) => ({ ...o, [k]: v }))
  const count = (rows: TreeRow[]) => rows.filter((r) => on.has(r.path)).length
  const setRows = (rows: TreeRow[], v: boolean) => {
    if (off || !rows.length) return
    const next = new Set(on)
    for (const r of rows) {
      if (v) next.add(r.path)
      else next.delete(r.path)
    }
    setChecked([...next])
  }
  const toggleAll = (rows: TreeRow[]) => setRows(rows, count(rows) !== rows.length)
  // A section that holds only some of its items (`total`) is never all ticked.
  const state = (rows: TreeRow[], total = rows.length): boolean | 'mixed' => {
    const n = count(rows)
    return n > 0 && n === rows.length && total <= n ? true : n > 0 ? 'mixed' : false
  }
  // The tab stop: the last focused row while it's still shown, else the first section.
  const shownKeys = new Set<string>()
  for (const s of sections) {
    shownKeys.add(`s:${s.id}`)
    if (!open[s.id] || s.disabled) continue
    for (const r of s.rows) {
      if (!r.group) shownKeys.add(`r:${r.path}`)
      else {
        shownKeys.add(`g:${s.id}/${r.group}`)
        if (open[`${s.id}/${r.group}`]) shownKeys.add(`r:${r.path}`)
      }
    }
  }
  const stopKey = shownKeys.has(focusKey) ? focusKey : `s:${sections[0]?.id ?? ''}`
  const domId = (k: string) => `${base}-${idPart(k)}`

  // Navigation that needs the tree's shape: → steps into an open branch, ← steps out to the parent.
  const roving = useRovingKeys({
    items: '[role="treeitem"]',
    orientation: 'vertical',
    loop: false,
    typeahead: true,
    focusDisabled: true,
  })
  const onTreeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    roving(e)
    if (e.defaultPrevented) return
    const row = (e.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')
    if (!row) return
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="treeitem"]')]
    const at = items.indexOf(row)
    const level = Number(row.getAttribute('aria-level'))
    const forward = (e.key === 'ArrowRight') !== isRtl(row)
    if (chord(e) || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
    if (forward && row.getAttribute('aria-expanded') === 'true') {
      e.preventDefault()
      const next = items[at + 1]
      if (Number(next?.getAttribute('aria-level')) > level) next?.focus() // an open branch may be empty
    } else if (!forward && row.getAttribute('aria-expanded') !== 'true') {
      e.preventDefault()
      for (let i = at - 1; i >= 0; i--) {
        if (Number(items[i]?.getAttribute('aria-level')) < level) {
          items[i]?.focus()
          break
        }
      }
    }
  }

  // The keys a row handles itself: expand / collapse, tick.
  const rowKeys =
    (opts: { branch?: string; isOpen?: boolean; disabled?: boolean; tick: () => void }) =>
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget || chord(e)) return
      const rtl = isRtl(e.currentTarget)
      const fwd = rtl ? 'ArrowLeft' : 'ArrowRight'
      const back = rtl ? 'ArrowRight' : 'ArrowLeft'
      if (opts.branch && !opts.disabled && e.key === fwd && !opts.isOpen) {
        e.preventDefault()
        setOpenKey(opts.branch, true)
      } else if (opts.branch && e.key === back && opts.isOpen) {
        e.preventDefault()
        setOpenKey(opts.branch, false)
      } else if (e.key === ' ' || (e.key === 'Enter' && !opts.branch)) {
        e.preventDefault()
        if (!opts.disabled) opts.tick()
      } else if (e.key === 'Enter' && opts.branch && !opts.disabled) {
        e.preventDefault()
        setOpenKey(opts.branch, !opts.isOpen)
      }
    }

  const item = (key: string, level: number, pos: number, size: number) => ({
    'aria-level': level,
    'aria-posinset': pos,
    'aria-setsize': size,
    'aria-labelledby': domId(`${key}-n`),
    onFocus: (e: { target: EventTarget; currentTarget: EventTarget }) => {
      if (e.target === e.currentTarget) setFocusKey(key)
    },
  })

  const chevron = (
    <span className="vsl-tree-select__chevron" aria-hidden>
      <Icon className="vsl-tree-select__chevron-icon" name="expand_more" />
    </span>
  )
  const leaf = (r: TreeRow, depth: 1 | 2, pos: number, size: number) => {
    const key = `r:${r.path}`
    const ron = on.has(r.path)
    const tick = () => setRows([r], !ron)
    return (
      <div
        key={r.path}
        role="treeitem"
        tabIndex={key === stopKey ? 0 : -1}
        {...item(key, depth + 1, pos, size)}
        aria-checked={ron}
        aria-disabled={off || undefined}
        aria-describedby={domId(`${key}-d`)}
        className="vsl-tree-select__row"
        data-depth={depth}
        data-leaf=""
        data-checked={ron || undefined}
        onClick={tick}
        onKeyDown={rowKeys({ tick })}
      >
        <span className="vsl-tree-select__spacer" />
        <Box on={ron} />
        <span className="vsl-tree-select__meta">
          <span className="vsl-tree-select__name" id={domId(`${key}-n`)}>
            {r.name}
            {r.warn && <Icon className="vsl-tree-select__warn-icon" name="warning" filled />}
          </span>
          <span className="vsl-tree-select__path" id={domId(`${key}-d`)}>
            {r.warn ? labels.warn : r.path}
          </span>
        </span>
        {r.value && (
          <span className="vsl-tree-select__value" data-crit={r.crit || undefined}>
            {r.value}
          </span>
        )}
      </div>
    )
  }
  return (
    <ControlFrame name="vsl-tree-select" props={props}>
      {({ className, style, rest, a11y }) => (
        <div
          role="tree"
          aria-multiselectable
          aria-disabled={off || undefined}
          aria-required={props.required || undefined}
          aria-invalid={props.error ? true : undefined}
          data-disabled={off || undefined}
          {...a11y}
          {...rest}
          className={className}
          style={style}
          onKeyDown={(e) => {
            rest.onKeyDown?.(e)
            onTreeKey(e)
          }}
        >
          {sections.map((s, si) => {
            const groups = [...new Set(s.rows.map((r) => r.group).filter(Boolean))] as string[]
            const loose = s.rows.filter((r) => !r.group)
            const sKey = `s:${s.id}`
            const sOpen = !!open[s.id] && !s.disabled
            const kids = groups.length + loose.length
            return (
              <div key={s.id} className="vsl-tree-select__group" role="none">
                <div
                  role="treeitem"
                  tabIndex={sKey === stopKey ? 0 : -1}
                  {...item(sKey, 1, si + 1, sections.length)}
                  aria-expanded={sOpen}
                  aria-checked={state(s.rows, s.total)}
                  aria-disabled={s.disabled || off || undefined}
                  className="vsl-tree-select__row"
                  data-depth={0}
                  data-open={sOpen || undefined}
                  data-disabled={s.disabled || undefined}
                  onClick={() => !s.disabled && setOpenKey(s.id, !sOpen)}
                  onKeyDown={rowKeys({
                    branch: s.id,
                    isOpen: sOpen,
                    disabled: s.disabled,
                    tick: () => toggleAll(s.rows),
                  })}
                >
                  {chevron}
                  <Box
                    on={state(s.rows, s.total) === true}
                    mixed={state(s.rows, s.total) === 'mixed'}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (!s.disabled) toggleAll(s.rows)
                    }}
                  />
                  <Icon className="vsl-tree-select__icon" name={s.icon} />
                  <span className="vsl-tree-select__meta">
                    <span className="vsl-tree-select__name" id={domId(`${sKey}-n`)}>
                      {s.name}
                    </span>
                  </span>
                  <span className="vsl-tree-select__count">
                    {count(s.rows)}/{s.total ?? s.rows.length}
                  </span>
                </div>
                {sOpen &&
                  groups.map((g, gi) => {
                    const rows = s.rows.filter((r) => r.group === g)
                    const key = `${s.id}/${g}`
                    const gKey = `g:${key}`
                    const gOpen = !!open[key]
                    return (
                      <div key={key} className="vsl-tree-select__group" role="none">
                        <div
                          role="treeitem"
                          tabIndex={gKey === stopKey ? 0 : -1}
                          {...item(gKey, 2, gi + 1, kids)}
                          aria-expanded={gOpen}
                          aria-checked={state(rows)}
                          aria-disabled={off || undefined}
                          className="vsl-tree-select__row"
                          data-depth={1}
                          data-open={gOpen || undefined}
                          onClick={() => setOpenKey(key, !gOpen)}
                          onKeyDown={rowKeys({ branch: key, isOpen: gOpen, tick: () => toggleAll(rows) })}
                        >
                          {chevron}
                          <Box
                            on={state(rows) === true}
                            mixed={state(rows) === 'mixed'}
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleAll(rows)
                            }}
                          />
                          <span className="vsl-tree-select__meta">
                            <span className="vsl-tree-select__name" id={domId(`${gKey}-n`)}>
                              {g}
                            </span>
                          </span>
                          <span className="vsl-tree-select__count">
                            {count(rows)}/{rows.length}
                          </span>
                        </div>
                        {gOpen && rows.map((r, ri) => leaf(r, 2, ri + 1, rows.length))}
                      </div>
                    )
                  })}
                {sOpen && loose.map((r, ri) => leaf(r, 1, groups.length + ri + 1, kids))}
              </div>
            )
          })}
          <FormValue name={name} value={checked} disabled={off} probe={probe} onReset={reset} />
          {props.required && <RequiredCheck on={checked.length > 0} disabled={off} />}
        </div>
      )}
    </ControlFrame>
  )
}
