// v2 tree select (canon: Ref - Components §16). Hardware sections → sensors with tri-state checkboxes
// that roll up; counts show ticked/total; rows that may stall polling carry a warning. Self-managed
// selection state — the Telemetry tab wires its own data in; this is the reusable shell + gallery specimen.
import { useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

export interface TreeRow {
  path: string
  name: string
  value?: string
  warn?: boolean
}
export interface TreeSection {
  id: string
  name: string
  icon: string
  total: number
  rows: TreeRow[]
}

const Card = styled.div`
  box-sizing: border-box;
  border-radius: 22px;
  background: var(--s2);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 1px;
`
const SecRow = styled.div`
  height: 40px;
  box-sizing: border-box;
  border-radius: 12px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  &:hover {
    background: var(--s3);
  }
`
const Chevron = styled.span<{ $open: boolean }>`
  display: grid;
  place-items: center;
  color: var(--on-var);
  transform: rotate(${(p) => (p.$open ? '0deg' : '-90deg')});
  transition: transform 0.36s var(--sp-fast);
`
const CBox = styled.span<{ $on: boolean; $mixed: boolean }>`
  width: 22px;
  height: 22px;
  flex: none;
  box-sizing: border-box;
  border-radius: 6px;
  display: grid;
  place-items: center;
  background: ${(p) => (p.$on || p.$mixed ? 'var(--primary)' : 'transparent')};
  box-shadow: ${(p) => (p.$on || p.$mixed ? 'none' : 'inset 0 0 0 2px var(--on-var)')};
  transition: background-color 0.15s var(--fx);
`
const Name = styled.span<{ $dim?: boolean }>`
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 700;
  color: ${(p) => (p.$dim ? 'var(--on-var)' : 'var(--on)')};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`
const Count = styled.span<{ $on: boolean }>`
  font-family: var(--font-mono);
  font-size: 12px;
  color: ${(p) => (p.$on ? 'var(--primary)' : 'var(--on-var)')};
`
const Body = styled.div`
  padding: 2px 0 6px 0;
  display: flex;
  flex-direction: column;
`
const Leaf = styled.div<{ $sel: boolean }>`
  height: 40px;
  box-sizing: border-box;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px 0 36px;
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--s2)' : 'transparent')};
  &:hover {
    background: var(--s3);
  }
`
const LeafMeta = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
`
const LeafName = styled.span<{ $on: boolean }>`
  font-size: 14px;
  font-weight: 500;
  color: ${(p) => (p.$on ? 'var(--on)' : 'var(--on-var)')};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`
const Path = styled.span`
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--on-var);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`
const Value = styled.span<{ $on: boolean }>`
  flex: none;
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  color: ${(p) => (p.$on ? 'var(--on)' : 'var(--on-var)')};
`
const Warn = styled.span`
  height: 20px;
  padding: 0 7px;
  border-radius: 10px;
  background: var(--warn-c);
  color: var(--warn);
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: 6px;
`

function Box({ on, mixed }: { on: boolean; mixed?: boolean }) {
  return (
    <CBox $on={on} $mixed={!!mixed}>
      {mixed ? (
        <Icon name="remove" size={16} color="var(--on-primary)" />
      ) : on ? (
        <Icon name="check" size={16} color="var(--on-primary)" />
      ) : null}
    </CBox>
  )
}

export function TreeSelect({ sections }: { sections: TreeSection[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(sections.map((s, i) => [s.id, i === 0])),
  )
  const [on, setOn] = useState<Record<string, boolean>>({})
  const secOn = (s: TreeSection) => s.rows.filter((r) => on[r.path]).length
  const toggleSec = (s: TreeSection) => {
    const all = secOn(s) === s.rows.length
    setOn((o) => ({ ...o, ...Object.fromEntries(s.rows.map((r) => [r.path, !all])) }))
  }
  return (
    <Card>
      {sections.map((s) => {
        const n = secOn(s)
        const full = n === s.rows.length
        return (
          <div key={s.id}>
            <SecRow>
              <Chevron
                $open={!!open[s.id]}
                onClick={(e) => {
                  e.stopPropagation()
                  setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))
                }}
              >
                <Icon name="expand_more" size={20} color="currentColor" />
              </Chevron>
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  toggleSec(s)
                }}
                style={{ display: 'grid' }}
              >
                <Box on={full} mixed={n > 0 && !full} />
              </span>
              <Icon name={s.icon} size={19} color="var(--on-var)" />
              <Name $dim={n === 0} onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}>
                {s.name}
              </Name>
              <Count $on={n > 0}>
                {n}/{s.total}
              </Count>
            </SecRow>
            {open[s.id] && (
              <Body>
                {s.rows.map((r) => {
                  const ron = !!on[r.path]
                  return (
                    <Leaf key={r.path} $sel={ron} onClick={() => setOn((o) => ({ ...o, [r.path]: !o[r.path] }))}>
                      <span style={{ width: 20, flex: 'none' }} />
                      <Box on={ron} />
                      <LeafMeta>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <LeafName $on={ron}>{r.name}</LeafName>
                          {r.warn && (
                            <Warn>
                              <Icon name="warning" size={14} color="var(--warn)" />
                              may stall polling
                            </Warn>
                          )}
                        </div>
                        <Path>{r.path}</Path>
                      </LeafMeta>
                      {r.value && <Value $on={ron}>{r.value}</Value>}
                    </Leaf>
                  )
                })}
              </Body>
            )}
          </div>
        )
      })}
    </Card>
  )
}
