// v2 tree select (canon: Ref - Components §16). Hardware sections → sensor groups → sensors with tri-state
// checkboxes that roll up; counts show ticked/total; rows that may stall polling carry a warning. Rows with a
// `group` nest under an expandable group row. Self-managed selection state — the Telemetry tab wires its own data
// in; this is the reusable shell + gallery specimen.
import { type HTMLAttributes, type Ref, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, sc, fs } from '../system'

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

const Card = styled.div`
  box-sizing: border-box;
  border-radius: 22px;
  background: var(--s2);
  padding: ${sc(6)};
  display: flex;
  flex-direction: column;
  gap: 1px;
`
const RowBox = styled.div<{ $pl: number; $off?: boolean }>`
  height: ${sc(40)};
  box-sizing: border-box;
  border-radius: 12px;
  padding: 0 ${sc(10)} 0 ${(p) => p.$pl}px;
  display: flex;
  align-items: center;
  gap: ${sc(10)};
  cursor: pointer;
  opacity: ${(p) => (p.$off ? 0.45 : 1)};
  pointer-events: ${(p) => (p.$off ? 'none' : 'auto')};
  &:hover {
    background: var(--s3);
  }
`
const Chevron = styled.span<{ $open: boolean }>`
  width: ${sc(20)};
  display: grid;
  place-items: center;
  flex: none;
  color: var(--on-var);
  transform: rotate(${(p) => (p.$open ? '0deg' : '-90deg')});
  transition: transform 0.36s var(--sp-fast);
`
const CBox = styled.span<{ $fill: boolean }>`
  width: ${sc(22)};
  height: ${sc(22)};
  flex: none;
  box-sizing: border-box;
  border-radius: 6px;
  display: grid;
  place-items: center;
  background: ${(p) => (p.$fill ? 'var(--primary)' : 'transparent')};
  box-shadow: ${(p) => (p.$fill ? 'none' : 'inset 0 0 0 2px var(--on-var)')};
  transition: background-color 0.15s var(--fx);
`
const Meta = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
`
const Name = styled.span<{ $w: number; $c: string }>`
  font-size: ${fs(14)};
  font-weight: ${(p) => p.$w};
  color: ${(p) => p.$c};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: flex;
  align-items: center;
  gap: ${sc(4)};
`
const Path = styled.span`
  font-family: var(--font-mono);
  font-size: ${fs(10.5)};
  color: var(--on-var);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`
const Count = styled.span`
  font-family: var(--font-mono);
  font-size: ${fs(12)};
  color: var(--on-var);
`
const Value = styled.span<{ $crit?: boolean }>`
  flex: none;
  font-family: var(--font-mono);
  font-size: ${fs(13)};
  font-weight: 700;
  color: ${(p) => (p.$crit ? 'var(--crit)' : 'var(--on)')};
`

function Box({ on, mixed, onClick }: { on: boolean; mixed?: boolean; onClick?: (e: React.MouseEvent) => void }) {
  return (
    <CBox $fill={on || !!mixed} onClick={onClick}>
      {on || mixed ? <Icon name={mixed ? 'remove' : 'check'} size={17} color="var(--on-primary)" /> : null}
    </CBox>
  )
}

export interface TreeSelectProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  sections: TreeSection[]
  ref?: Ref<HTMLDivElement>
}
export function TreeSelect({ sections, ...props }: TreeSelectProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-TreeSelect', props)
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
  const leaf = (r: TreeRow, pl: number) => {
    const ron = !!on[r.path]
    return (
      <RowBox key={r.path} $pl={pl} onClick={() => setOn((o) => ({ ...o, [r.path]: !o[r.path] }))}>
        <span style={{ width: 20, flex: 'none' }} />
        <Box on={ron} />
        <Meta>
          <Name $w={500} $c={ron ? 'var(--on)' : 'var(--on-var)'}>
            {r.name}
            {r.warn && <Icon name="warning" size={15} color="var(--warn)" />}
          </Name>
          <Path>{r.warn ? 'May stall polling' : r.path}</Path>
        </Meta>
        {r.value && <Value $crit={r.crit}>{r.value}</Value>}
      </RowBox>
    )
  }
  return (
    <Card {...lzRest} className={lzClass} style={lzStyle}>
      {sections.map((s) => {
        const groups = [...new Set(s.rows.map((r) => r.group).filter(Boolean))] as string[]
        const loose = s.rows.filter((r) => !r.group)
        return (
          <div key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <RowBox $pl={10} $off={s.disabled} onClick={() => flip(s.id)}>
              <Chevron $open={!!open[s.id]}>
                <Icon name="expand_more" size={20} color="currentColor" />
              </Chevron>
              {triBox(s.rows)}
              <Icon name={s.icon} size={19} color="var(--on-var)" />
              <Meta>
                <Name $w={700} $c="var(--on)">
                  {s.name}
                </Name>
              </Meta>
              <Count>
                {count(s.rows)}/{s.total}
              </Count>
            </RowBox>
            {open[s.id] &&
              groups.map((g) => {
                const rows = s.rows.filter((r) => r.group === g)
                const key = `${s.id}/${g}`
                return (
                  <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <RowBox $pl={36} onClick={() => flip(key)}>
                      <Chevron $open={!!open[key]}>
                        <Icon name="expand_more" size={20} color="currentColor" />
                      </Chevron>
                      {triBox(rows)}
                      <Meta>
                        <Name $w={700} $c="var(--on)">
                          {g}
                        </Name>
                      </Meta>
                      <Count>
                        {count(rows)}/{rows.length}
                      </Count>
                    </RowBox>
                    {open[key] && rows.map((r) => leaf(r, 62))}
                  </div>
                )
              })}
            {open[s.id] && loose.map((r) => leaf(r, 36))}
          </div>
        )
      })}
    </Card>
  )
}
