'use client'
// v2 tree select (canon: Ref - Components §16). Hardware sections → sensor groups → sensors with tri-state
// checkboxes that roll up; counts show ticked/total; rows that may stall polling carry a warning. Rows with a
// `group` nest under an expandable group row. Self-managed selection state — the Telemetry tab wires its own data
// in; this is the reusable shell + gallery specimen.
// Parts: .lz-tree-select · __group · __row[data-depth][data-open][data-leaf][data-checked][data-disabled] · __chevron ·
// __chevron-icon · __spacer · __box[data-checked] · __box-icon · __icon · __meta · __name · __warn-icon · __path ·
// __count · __value[data-crit].
import { type HTMLAttributes, type MouseEvent, type Ref, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './tree.css'

export interface TreeRow {
  path: string
  name: string
  value?: string
  /** Value tone: --crit when over its limit. */
  crit?: boolean
  warn?: boolean
  /** Sensor group (Temperature / Load / …) — rows with one nest under a group row. */
  group?: string
}
export interface TreeSection {
  id: string
  name: string
  icon: string
  total: number
  rows: TreeRow[]
  disabled?: boolean
}

function Box({ on, mixed, onClick }: { on: boolean; mixed?: boolean; onClick?: (e: MouseEvent) => void }) {
  return (
    <span className="lz-tree-select__box" data-checked={on || mixed || undefined} onClick={onClick}>
      {on || mixed ? <Icon className="lz-tree-select__box-icon" name={mixed ? 'remove' : 'check'} /> : null}
    </span>
  )
}

export interface TreeSelectProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  sections: TreeSection[]
  ref?: Ref<HTMLDivElement>
}
export function TreeSelect({ sections, ...props }: TreeSelectProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-tree-select', props)
  // section ids and `${section}/${group}` keys → expanded
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(sections.map((s, i) => [s.id, i === 0])),
  )
  const [on, setOn] = useState<Record<string, boolean>>({})
  const flip = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }))
  const count = (rows: TreeRow[]) => rows.filter((r) => on[r.path]).length
  const setAll = (rows: TreeRow[]) => {
    const all = count(rows) === rows.length
    setOn((o) => ({ ...o, ...Object.fromEntries(rows.map((r) => [r.path, !all])) }))
  }
  const triBox = (rows: TreeRow[]) => {
    const n = count(rows)
    return (
      <Box
        on={n === rows.length && n > 0}
        mixed={n > 0 && n < rows.length}
        onClick={(e) => {
          e.stopPropagation()
          setAll(rows)
        }}
      />
    )
  }
  const chevron = (
    <span className="lz-tree-select__chevron">
      <Icon className="lz-tree-select__chevron-icon" name="expand_more" />
    </span>
  )
  const leaf = (r: TreeRow, depth: 1 | 2) => {
    const ron = !!on[r.path]
    return (
      <div
        key={r.path}
        className="lz-tree-select__row"
        data-depth={depth}
        data-leaf=""
        data-checked={ron || undefined}
        onClick={() => setOn((o) => ({ ...o, [r.path]: !o[r.path] }))}
      >
        <span className="lz-tree-select__spacer" />
        <Box on={ron} />
        <span className="lz-tree-select__meta">
          <span className="lz-tree-select__name">
            {r.name}
            {r.warn && <Icon className="lz-tree-select__warn-icon" name="warning" />}
          </span>
          <span className="lz-tree-select__path">{r.warn ? 'May stall polling' : r.path}</span>
        </span>
        {r.value && (
          <span className="lz-tree-select__value" data-crit={r.crit || undefined}>
            {r.value}
          </span>
        )}
      </div>
    )
  }
  return (
    <div {...lzRest} className={lzClass} style={lzStyle}>
      {sections.map((s) => {
        const groups = [...new Set(s.rows.map((r) => r.group).filter(Boolean))] as string[]
        const loose = s.rows.filter((r) => !r.group)
        return (
          <div key={s.id} className="lz-tree-select__group">
            <div
              className="lz-tree-select__row"
              data-depth={0}
              data-open={open[s.id] || undefined}
              data-disabled={s.disabled || undefined}
              onClick={() => flip(s.id)}
            >
              {chevron}
              {triBox(s.rows)}
              <Icon className="lz-tree-select__icon" name={s.icon} />
              <span className="lz-tree-select__meta">
                <span className="lz-tree-select__name">{s.name}</span>
              </span>
              <span className="lz-tree-select__count">
                {count(s.rows)}/{s.total}
              </span>
            </div>
            {open[s.id] &&
              groups.map((g) => {
                const rows = s.rows.filter((r) => r.group === g)
                const key = `${s.id}/${g}`
                return (
                  <div key={key} className="lz-tree-select__group">
                    <div
                      className="lz-tree-select__row"
                      data-depth={1}
                      data-open={open[key] || undefined}
                      onClick={() => flip(key)}
                    >
                      {chevron}
                      {triBox(rows)}
                      <span className="lz-tree-select__meta">
                        <span className="lz-tree-select__name">{g}</span>
                      </span>
                      <span className="lz-tree-select__count">
                        {count(rows)}/{rows.length}
                      </span>
                    </div>
                    {open[key] && rows.map((r) => leaf(r, 2))}
                  </div>
                )
              })}
            {open[s.id] && loose.map((r) => leaf(r, 1))}
          </div>
        )
      })}
    </div>
  )
}
