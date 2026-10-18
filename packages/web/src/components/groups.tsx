// v2 connected button group + scrollable category tabs (canon: Ref - Components §02 connected group,
// §03 scrollable tabs). The group's selected member grows and rounds fully; the tab strip scrolls
// sideways with the wheel and shows fade arrows at the ends.
import { useLayoutEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

// ── Connected button group: h52, 3px gaps, inner r8 / outer r26; the selected member grows to flex 1.45,
// turns --primary, rounds fully and shows a check. ──
const GroupRow = styled.div<{ $disabled?: boolean }>`
  display: flex;
  gap: 3px;
  width: 100%;
  opacity: ${(p) => (p.$disabled ? 0.4 : 1)};
`
const Member = styled.button<{ $sel: boolean; $radius: string }>`
  flex: ${(p) => (p.$sel ? 1.45 : 1)};
  min-width: 0;
  height: 52px;
  border: none;
  border-radius: ${(p) => (p.$sel ? '26px' : p.$radius)};
  background: ${(p) => (p.$sel ? 'var(--primary)' : 'var(--s2)')};
  color: ${(p) => (p.$sel ? 'var(--on-primary)' : 'var(--on)')};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-family: var(--font-ui);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition:
    flex 0.43s var(--sp-def),
    border-radius 0.36s var(--sp-fast),
    background-color 0.23s var(--fx),
    transform 0.36s var(--sp-fast);
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--primary)' : 'var(--s3)')};
  }
  &:active {
    transform: scale(0.96);
    border-radius: 12px;
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
export interface GroupOption {
  value: string
  label: string
  disabled?: boolean
}
export function ConnectedGroup({
  options,
  value,
  onChange,
  disabled,
}: {
  options: GroupOption[]
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}) {
  const last = options.length - 1
  return (
    <GroupRow $disabled={disabled}>
      {options.map((o, i) => {
        const r = i === 0 ? '26px 8px 8px 26px' : i === last ? '8px 26px 26px 8px' : '8px'
        const sel = o.value === value
        return (
          <Member key={o.value} $sel={sel} $radius={r} disabled={o.disabled} onClick={() => onChange(o.value)}>
            {sel && <Icon name="check" size={19} color="currentColor" />}
            {o.label}
          </Member>
        )
      })}
    </GroupRow>
  )
}

// ── Scrollable category tabs: a pill track that scrolls sideways (wheel + arrows), fade arrows at the ends,
// the selected tab is --pc, an off plugin shows a power icon. ──
const StripWrap = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  border-radius: 20px;
  background: var(--s2);
  max-width: 100%;
`
const Strip = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  gap: 4px;
  padding: 3px;
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
`
const CatTab = styled.button<{ $sel: boolean }>`
  flex: none;
  height: 32px;
  padding: 0 12px;
  border: none;
  border-radius: 16px;
  display: flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-ui);
  font-size: 13.5px;
  font-weight: ${(p) => (p.$sel ? 700 : 600)};
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--pc)' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on-var)')};
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--pc)' : 'var(--s3)')};
    color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on)')};
  }
`
const Arrow = styled.button<{ $side: 'left' | 'right' }>`
  position: absolute;
  ${(p) => p.$side}: 3px;
  top: 3px;
  z-index: 2;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 16px;
  background: var(--s3);
  color: var(--on);
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: ${(p) => (p.$side === 'left' ? '8px' : '-8px')} 0 10px -2px var(--s2);
`
export interface CatOption {
  value: string
  label: string
  off?: boolean
}
export function ScrollableTabs({
  options,
  value,
  onChange,
}: {
  options: CatOption[]
  value: string
  onChange: (v: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [ends, setEnds] = useState({ l: false, r: false })
  const sync = () => {
    const el = ref.current
    if (!el) return
    setEnds({ l: el.scrollLeft > 4, r: el.scrollLeft < el.scrollWidth - el.clientWidth - 4 })
  }
  useLayoutEffect(sync, [])
  const nudge = (d: number) => ref.current?.scrollBy({ left: d, behavior: 'smooth' })
  return (
    <StripWrap>
      {ends.l && (
        <Arrow $side="left" onClick={() => nudge(-160)}>
          <Icon name="chevron_left" size={20} color="currentColor" />
        </Arrow>
      )}
      <Strip
        ref={ref}
        onScroll={sync}
        onWheel={(e) => {
          if (ref.current) {
            ref.current.scrollLeft += e.deltaY
          }
        }}
      >
        {options.map((o) => (
          <CatTab key={o.value} $sel={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
            {o.off && <Icon name="power_settings_new" size={14} color="currentColor" />}
          </CatTab>
        ))}
      </Strip>
      {ends.r && (
        <Arrow $side="right" onClick={() => nudge(160)}>
          <Icon name="chevron_right" size={20} color="currentColor" />
        </Arrow>
      )}
    </StripWrap>
  )
}

// ── Breadcrumbs (§15): a 32 back square (dim at the root), muted crumbs, the current one bold, a collapsed
// middle "…", crumb hover → --primary underline, and an "open next ›" affordance. ──
const CrumbBar = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-ui);
  font-size: 14px;
`
const BackBtn = styled.button<{ $dim: boolean }>`
  width: 32px;
  height: 32px;
  flex: none;
  border: none;
  border-radius: 16px;
  background: var(--s2);
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: ${(p) => (p.$dim ? 'default' : 'pointer')};
  opacity: ${(p) => (p.$dim ? 0.4 : 1)};
  &:hover {
    color: ${(p) => (p.$dim ? 'var(--on-var)' : 'var(--on)')};
  }
`
const Crumb = styled.span<{ $cur: boolean }>`
  color: ${(p) => (p.$cur ? 'var(--on)' : 'var(--on-var)')};
  font-weight: ${(p) => (p.$cur ? 700 : 500)};
  cursor: ${(p) => (p.$cur ? 'default' : 'pointer')};
  white-space: nowrap;
  &:hover {
    color: ${(p) => (p.$cur ? 'var(--on)' : 'var(--primary)')};
    text-decoration: ${(p) => (p.$cur ? 'none' : 'underline')};
    text-underline-offset: 3px;
  }
`
const Sep = styled.span`
  color: var(--on-var);
  opacity: 0.6;
`
const OpenNext = styled.span`
  margin-left: 8px;
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
  cursor: pointer;
`
export function Breadcrumbs({
  path,
  onNavigate,
  onBack,
  canBack = true,
  collapse,
  onDeeper,
}: {
  path: string[]
  onNavigate?: (i: number) => void
  onBack?: () => void
  canBack?: boolean
  collapse?: boolean
  onDeeper?: () => void
}) {
  // Collapse the middle to "…" when the trail is long.
  const parts: { label: string; i: number; ellipsis?: boolean }[] =
    collapse && path.length > 3
      ? [
          { label: path[0], i: 0 },
          { label: '…', i: -1, ellipsis: true },
          { label: path[path.length - 1], i: path.length - 1 },
        ]
      : path.map((label, i) => ({ label, i }))
  return (
    <CrumbBar>
      <BackBtn $dim={!canBack} onClick={canBack ? onBack : undefined} title="Back">
        <Icon name="chevron_left" size={20} color="currentColor" />
      </BackBtn>
      {parts.map((p, k) => {
        const cur = p.i === path.length - 1
        return (
          <span key={`${p.label}-${k}`} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {k > 0 && <Sep>/</Sep>}
            <Crumb $cur={cur} onClick={() => !cur && !p.ellipsis && onNavigate?.(p.i)}>
              {p.label}
            </Crumb>
          </span>
        )
      })}
      {onDeeper && <OpenNext onClick={onDeeper}>open next ›</OpenNext>}
    </CrumbBar>
  )
}

// ── Floating tab bar (§03): an --s3 pill (64·r32); the selected tab expands to --pc with its label,
// the others are 56-wide icon-only. ──
const FloatBar = styled.div`
  height: 64px;
  box-sizing: border-box;
  padding: 6px;
  border-radius: 32px;
  background: var(--s3);
  display: inline-flex;
  gap: 4px;
`
const FloatTab = styled.button<{ $sel: boolean }>`
  height: 52px;
  box-sizing: border-box;
  border: none;
  border-radius: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--pc)' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on-var)')};
  padding: ${(p) => (p.$sel ? '0 18px' : '0')};
  width: ${(p) => (p.$sel ? 'auto' : '56px')};
  font-family: var(--font-ui);
  font-size: 14px;
  font-weight: 700;
  transition:
    background-color 0.2s var(--fx),
    width 0.3s var(--sp-def);
  &:hover:not(:disabled) {
    background: ${(p) => (p.$sel ? 'var(--pc)' : 'var(--s2)')};
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
export function FloatingTabBar({
  items,
  value,
  onChange,
}: {
  items: { value: string; label: string; icon: string; disabled?: boolean }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <FloatBar>
      {items.map((it) => {
        const sel = it.value === value
        return (
          <FloatTab
            key={it.value}
            $sel={sel}
            disabled={it.disabled}
            onClick={() => onChange(it.value)}
            title={it.label}
          >
            <Icon name={it.icon} size={23} color="currentColor" />
            {sel && it.label}
          </FloatTab>
        )
      })}
    </FloatBar>
  )
}
