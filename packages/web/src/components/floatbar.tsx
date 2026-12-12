// v2 floating tab bar (canon §03 "Floating tab bar"; colours as ScrollableTabs). A 64·r32 --s2 pill; the selected
// tab grows to fit its label and a --pc indicator slides under it on a spring (canon "live · indicator slides on a
// spring": left/width 430ms --sp-def, colour 230ms --fx); others are 56 icon-only and lift to --s3 on hover.
import { type HTMLAttributes, useLayoutEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, sc, fs } from '../system'

const PAD = 6
const GAP = 4
const REST = 56
// an expanded tab = 18 padding · 23 icon · 6 gap · label · 18 padding
const expanded = (labelW: number) => 18 + 23 + 6 + labelW + 18

const Bar = styled.div`
  position: relative;
  height: ${sc(64)};
  box-sizing: border-box;
  padding: ${PAD}px;
  border-radius: 32px;
  background: var(--s2);
  display: inline-flex;
  gap: ${GAP}px;
`
const Indicator = styled.div`
  position: absolute;
  top: ${PAD}px;
  height: ${sc(52)};
  border-radius: 26px;
  background: var(--pc);
  transition:
    left 0.43s var(--sp-def),
    width 0.43s var(--sp-def);
`
const Tab = styled.button<{ $sel: boolean }>`
  position: relative;
  height: ${sc(52)};
  flex: none;
  box-sizing: border-box;
  border: none;
  border-radius: 26px;
  /* 56 at rest = 16.5 + 23 icon + 16.5 */
  padding: 0 ${(p) => (p.$sel ? 18 : 16.5)}px;
  overflow: hidden;
  white-space: nowrap;
  display: flex;
  align-items: center;
  justify-content: ${(p) => (p.$sel ? 'flex-start' : 'center')};
  gap: ${sc(6)};
  cursor: pointer;
  background: transparent;
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on-var)')};
  font-family: var(--font-ui);
  font-size: ${fs(14)};
  font-weight: 700;
  transition:
    width 0.43s var(--sp-def),
    color 0.23s var(--fx),
    background-color 0.15s var(--fx);
  &:hover:not(:disabled) {
    background: ${(p) => (p.$sel ? 'transparent' : 'var(--s3)')};
    color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on)')};
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
const Measure = styled.span`
  position: absolute;
  visibility: hidden;
  white-space: nowrap;
  font-family: var(--font-ui);
  font-size: ${fs(14)};
  font-weight: 700;
`

export interface FloatingTabBarProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'items' | 'value' | 'onChange'> {
  items: { value: string; label: string; icon: string; disabled?: boolean }[]
  value: string
  onChange: (v: string) => void
}

export function FloatingTabBar({ items, value, onChange, ...props }: FloatingTabBarProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-FloatingTabBar', props)
  // label widths, measured off-screen (and again once the web font lands) so the widths can animate in px
  const ref = useRef<HTMLDivElement>(null)
  const [labelW, setLabelW] = useState<number[]>([])
  useLayoutEffect(() => {
    const measure = () =>
      setLabelW([...(ref.current?.querySelectorAll('[data-m]') ?? [])].map((m) => m.getBoundingClientRect().width))
    measure()
    document.fonts?.ready.then(measure)
  }, [items])
  const widths = items.map((it, i) => (it.value === value ? expanded(labelW[i] ?? 0) : REST))
  const at = items.findIndex((it) => it.value === value)
  const left = PAD + widths.slice(0, Math.max(0, at)).reduce((s, w) => s + w + GAP, 0)
  return (
    <Bar {...lzRest} className={lzClass} style={lzStyle} ref={ref}>
      {items.map((it) => (
        <Measure key={it.value} data-m>
          {it.label}
        </Measure>
      ))}
      {at >= 0 && <Indicator style={{ left, width: widths[at] }} />}
      {items.map((it, i) => {
        const sel = it.value === value
        return (
          <Tab
            key={it.value}
            $sel={sel}
            style={{ width: widths[i] }}
            disabled={it.disabled}
            onClick={() => onChange(it.value)}
            title={it.label}
          >
            <span style={{ display: 'grid', flex: 'none' }}>
              <Icon name={it.icon} size={23} color="currentColor" />
            </span>
            {sel && it.label}
          </Tab>
        )
      })}
    </Bar>
  )
}
