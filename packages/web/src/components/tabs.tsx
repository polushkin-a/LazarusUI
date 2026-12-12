// v2 Tabs (canon: Ref - Components §03): a pill track; the selected tab lifts to --s1, with an optional count badge.
// A tablist to assistive tech; ←/→ move between tabs. Tokens: --lz-tabs-height 36 · --lz-tabs-font-size 13 ·
// --lz-tabs-bg (--s2) · --lz-tabs-selected (--s1).
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok, useControlled } from '../system'

const TabTrack = styled.div<{ $full?: boolean }>`
  height: ${tok('tabs-height', 36)};
  box-sizing: border-box;
  padding: ${sc(3)};
  border-radius: ${rtok('tabs-radius', 18)};
  background: var(--lz-tabs-bg, var(--s2));
  display: ${(p) => (p.$full ? 'flex' : 'inline-flex')};
  align-items: center;
  gap: ${sc(2)};
`
const TabItem = styled.button<{ $sel: boolean; $full?: boolean }>`
  height: 100%;
  box-sizing: border-box;
  flex: ${(p) => (p.$full ? '1 1 0' : 'none')};
  justify-content: center;
  padding: 0 ${sc(14)};
  border: none;
  border-radius: ${rtok('tabs-radius', 15)};
  display: flex;
  align-items: center;
  gap: ${sc(6)};
  font-family: var(--font-ui);
  font-size: ${ftok('tabs-font-size', 13)};
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--lz-tabs-selected, var(--s1))' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on)' : 'var(--on-var)')};
  transition: background-color 0.23s var(--fx);
  &:hover {
    color: var(--on);
  }
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: -2px;
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
const TabBadge = styled.span`
  font-family: var(--font-mono);
  height: ${sc(18)};
  min-width: ${sc(18)};
  box-sizing: border-box;
  padding: 0 ${sc(5)};
  border-radius: ${sc(9)};
  background: var(--crit);
  color: var(--on-status);
  font-size: ${ftok('badge-font-size', 11)};
  font-weight: 700;
  display: grid;
  place-items: center;
`
export interface TabOption {
  value: string
  label: ReactNode
  badge?: number
  disabled?: boolean
}

export interface TabsProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: TabOption[]
  /** Controlled value; leave out (with `defaultValue`) for uncontrolled tabs. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Tabs share the row equally. */
  fullWidth?: boolean
  ref?: Ref<HTMLDivElement>
}

export function Tabs({ options, value: valueProp, defaultValue, onChange, fullWidth, ...props }: TabsProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const live = options.filter((o) => !o.disabled)
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d || !live.length) return
    e.preventDefault()
    const at = live.findIndex((o) => o.value === value)
    setValue(live[(at + d + live.length) % live.length].value)
  }
  const { className, style, rest } = rootProps('lz-Tabs', props)
  return (
    <TabTrack role="tablist" $full={fullWidth} onKeyDown={onKey} {...rest} className={className} style={style}>
      {options.map((o) => {
        const sel = o.value === value
        return (
          <TabItem
            key={o.value}
            type="button"
            role="tab"
            aria-selected={sel}
            tabIndex={sel ? 0 : -1}
            className="lz-Tabs-tab"
            $sel={sel}
            $full={fullWidth}
            disabled={o.disabled}
            onClick={() => setValue(o.value)}
          >
            {o.label}
            {o.badge ? <TabBadge>{o.badge}</TabBadge> : null}
          </TabItem>
        )
      })}
    </TabTrack>
  )
}
