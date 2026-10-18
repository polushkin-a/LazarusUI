// v2 navigation & choice controls (canon: Ref - Components §02 Segmented, §03 Tabs & chips, §12 Radio,
// §15 Breadcrumbs). Segmented lifts the selected option to --s1; tabs are a pill track; chips are an
// outlined pill that fills --pc when on; the radio dot springs in; breadcrumbs mute all but the current.
import styled from 'styled-components'
import { Icon } from '../Icon'

export interface SegOption {
  value: string
  label?: string
  icon?: string
  disabled?: boolean
}

const SegTrack = styled.div<{ $h: number; $off?: boolean }>`
  height: ${(p) => p.$h}px;
  box-sizing: border-box;
  padding: 3px;
  border-radius: ${(p) => Math.round(p.$h / 2)}px;
  background: var(--s2);
  display: inline-flex;
  gap: 2px;
  opacity: ${(p) => (p.$off ? 0.4 : 1)};
  pointer-events: ${(p) => (p.$off ? 'none' : 'auto')};
`
const SegItem = styled.button<{ $sel: boolean; $icon: boolean; $r: number }>`
  height: 100%;
  box-sizing: border-box;
  padding: ${(p) => (p.$icon ? '0' : '0 14px')};
  width: ${(p) => (p.$icon ? '30px' : 'auto')};
  border: none;
  border-radius: ${(p) => p.$r}px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-family: var(--font-ui);
  font-size: 13.5px;
  font-weight: ${(p) => (p.$sel ? 700 : 600)};
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--s1)' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on)' : 'var(--on-var)')};
  box-shadow: ${(p) => (p.$sel ? '0 1px 3px rgba(0,0,0,.18)' : 'none')};
  transition: background-color 0.23s var(--fx);
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--s1)' : 'var(--s3)')};
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
export function Segmented({
  options,
  value,
  onChange,
  size = 40,
  disabled,
}: {
  options: SegOption[]
  value: string
  onChange: (v: string) => void
  size?: number
  disabled?: boolean
}) {
  return (
    <SegTrack $h={size} $off={disabled}>
      {options.map((o) => {
        const sel = o.value === value
        return (
          <SegItem
            key={o.value}
            $sel={sel}
            $icon={!o.label}
            $r={(size - 6) / 2}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
          >
            {o.icon && <Icon name={o.icon} size={18} color="currentColor" />}
            {o.label}
          </SegItem>
        )
      })}
    </SegTrack>
  )
}

// ── Tabs: a pill track, selected tab lifts to --s1, optional count badge. ──
const TabTrack = styled.div`
  height: 36px;
  box-sizing: border-box;
  padding: 3px;
  border-radius: 18px;
  background: var(--s2);
  display: inline-flex;
  align-items: center;
  gap: 2px;
`
const TabItem = styled.button<{ $sel: boolean }>`
  height: 30px;
  box-sizing: border-box;
  padding: 0 14px;
  border: none;
  border-radius: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--s1)' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on)' : 'var(--on-var)')};
  transition: background-color 0.23s var(--fx);
  &:hover {
    color: var(--on);
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
const TabBadge = styled.span`
  font-family: var(--font-mono);
  height: 18px;
  min-width: 18px;
  box-sizing: border-box;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--crit);
  color: var(--on-status);
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
`
export interface TabOption {
  value: string
  label: string
  badge?: number
  disabled?: boolean
}
export function Tabs({
  options,
  value,
  onChange,
}: {
  options: TabOption[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <TabTrack>
      {options.map((o) => (
        <TabItem key={o.value} $sel={o.value === value} disabled={o.disabled} onClick={() => onChange(o.value)}>
          {o.label}
          {o.badge ? <TabBadge>{o.badge}</TabBadge> : null}
        </TabItem>
      ))}
    </TabTrack>
  )
}

// ── Chip: outlined filter pill, fills --pc and squares a touch when selected. ──
const ChipBase = styled.button<{ $sel: boolean }>`
  height: 36px;
  box-sizing: border-box;
  padding: 0 14px;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-ui);
  font-size: 13.5px;
  font-weight: ${(p) => (p.$sel ? 700 : 600)};
  white-space: nowrap;
  cursor: pointer;
  border-radius: ${(p) => (p.$sel ? '10px' : '18px')};
  background: ${(p) => (p.$sel ? 'var(--pc)' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on-var)')};
  box-shadow: ${(p) => (p.$sel ? 'none' : 'inset 0 0 0 1.5px var(--outline)')};
  transition:
    border-radius 0.3s var(--sp-fast),
    background-color 0.18s var(--fx),
    color 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--pc)' : 'var(--s2)')};
    color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on)')};
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
const ChipCount = styled.span`
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: ${(p) => (p.color === 'sel' ? 'var(--on-pc)' : 'var(--on-var)')};
`
export function Chip({
  label,
  icon,
  count,
  selected,
  disabled,
  onClick,
}: {
  label: string
  icon?: string
  count?: number
  selected?: boolean
  disabled?: boolean
  onClick?: () => void
}) {
  return (
    <ChipBase $sel={!!selected} disabled={disabled} onClick={onClick}>
      {icon && <Icon name={icon} size={17} color="currentColor" />}
      {label}
      {count != null && <ChipCount color={selected ? 'sel' : ''}>{count}</ChipCount>}
    </ChipBase>
  )
}

// ── Radio: 22 ring, dot springs 0→1 on select. RadioGroup lays out a labelled list or cards. ──
const RadioRow = styled.button<{ $card: boolean; $sel: boolean }>`
  border: none;
  background: ${(p) => (p.$card ? 'var(--s2)' : 'transparent')};
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: ${(p) => (p.$card ? '12px' : '10px')};
  text-align: left;
  width: ${(p) => (p.$card ? '100%' : 'auto')};
  box-sizing: border-box;
  ${(p) =>
    p.$card
      ? `height:56px;border-radius:16px;padding:0 14px 0 12px;box-shadow:${
          p.$sel ? 'inset 0 0 0 2px var(--primary)' : 'none'
        };`
      : 'padding:4px 0;'}
  transition: box-shadow 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$card ? 'var(--s3)' : 'transparent')};
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
const RadioRing = styled.span<{ $sel: boolean }>`
  width: 22px;
  height: 22px;
  flex: none;
  border-radius: 11px;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 2px ${(p) => (p.$sel ? 'var(--primary)' : 'var(--on-var)')};
  & > span {
    width: 10px;
    height: 10px;
    border-radius: 5px;
    background: var(--primary);
    transform: scale(${(p) => (p.$sel ? 1 : 0)});
    transition: transform 0.23s var(--sp-fast);
  }
`
const RadioLabel = styled.span`
  font-family: var(--font-ui);
  font-size: 14px;
  color: var(--on);
`
const CardMeta = styled.div`
  flex: 1;
  min-width: 0;
`
const CardName = styled.div`
  font-size: 14px;
  font-weight: 700;
  color: var(--on);
`
const CardSub = styled.div`
  font-size: 12px;
  color: var(--on-var);
`
export interface RadioItem {
  value: string
  label: string
  sub?: string
  disabled?: boolean
}
export function RadioGroup({
  items,
  value,
  onChange,
  cards,
}: {
  items: RadioItem[]
  value: string
  onChange: (v: string) => void
  cards?: boolean
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: cards ? 8 : 4 }}>
      {items.map((o) => {
        const sel = o.value === value
        return (
          <RadioRow key={o.value} $card={!!cards} $sel={sel} disabled={o.disabled} onClick={() => onChange(o.value)}>
            <RadioRing $sel={sel}>
              <span />
            </RadioRing>
            {cards ? (
              <CardMeta>
                <CardName>{o.label}</CardName>
                {o.sub && <CardSub>{o.sub}</CardSub>}
              </CardMeta>
            ) : (
              <RadioLabel>{o.label}</RadioLabel>
            )}
          </RadioRow>
        )
      })}
    </div>
  )
}

// Breadcrumbs + FloatingTabBar live in ./groups (kept nav.tsx under the line cap).
