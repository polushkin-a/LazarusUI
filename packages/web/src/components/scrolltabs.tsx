// v2 scrollable category tabs (canon: Ref - Components §03): a pill track that scrolls sideways (wheel + arrows), fade
// arrows at the ends, the selected tab is --pc, an off plugin shows a power icon.
// Tokens: --lz-scroll-tab-height 32 · --lz-tabs-radius · --lz-tabs-font-size · --lz-tabs-bg.
import { type HTMLAttributes, type ReactNode, type Ref, useLayoutEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok, useControlled } from '../system'

// ── Scrollable category tabs: a pill track that scrolls sideways (wheel + arrows), fade arrows at the ends,
// the selected tab is --pc, an off plugin shows a power icon. ──
const StripWrap = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  border-radius: ${rtok('tabs-radius', 20)};
  background: var(--lz-tabs-bg, var(--s2));
  max-width: 100%;
`
const Strip = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  gap: ${sc(4)};
  padding: ${sc(3)};
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
`
const CatTab = styled.button<{ $sel: boolean }>`
  flex: none;
  height: ${tok('scroll-tab-height', 32)};
  padding: 0 ${sc(12)};
  border: none;
  border-radius: ${rtok('tabs-radius', 16)};
  display: flex;
  align-items: center;
  gap: ${sc(5)};
  font-family: var(--font-ui);
  font-size: ${ftok('tabs-font-size', 13.5)};
  font-weight: ${(p) => (p.$sel ? 700 : 600)};
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--pc)' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on-var)')};
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--pc)' : 'var(--s3)')};
    color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on)')};
  }
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: -2px;
  }
`
const Arrow = styled.button<{ $side: 'left' | 'right' }>`
  position: absolute;
  ${(p) => p.$side}: ${sc(3)};
  top: ${sc(3)};
  z-index: 2;
  width: ${sc(32)};
  height: ${sc(32)};
  border: none;
  border-radius: 50%;
  background: var(--s3);
  color: var(--on);
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: ${(p) => (p.$side === 'left' ? '8px' : '-8px')} 0 10px -2px var(--s2);
`
export interface CatOption {
  value: string
  label: ReactNode
  /** Shows a power glyph (a plugin that's switched off). */
  off?: boolean
}
export interface ScrollableTabsProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: CatOption[]
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** How far an arrow click scrolls (px, default 160). */
  step?: number
  ref?: Ref<HTMLDivElement>
}
export function ScrollableTabs({
  options,
  value: valueProp,
  defaultValue,
  onChange,
  step = 160,
  ...props
}: ScrollableTabsProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const ref = useRef<HTMLDivElement>(null)
  const [ends, setEnds] = useState({ l: false, r: false })
  const sync = () => {
    const el = ref.current
    if (!el) return
    setEnds({ l: el.scrollLeft > 4, r: el.scrollLeft < el.scrollWidth - el.clientWidth - 4 })
  }
  useLayoutEffect(sync, [])
  const nudge = (d: number) => ref.current?.scrollBy({ left: d, behavior: 'smooth' })
  const { className, style, rest } = rootProps('lz-ScrollableTabs', props)
  return (
    <StripWrap {...rest} className={className} style={style}>
      {ends.l && (
        <Arrow type="button" aria-label="Scroll left" $side="left" onClick={() => nudge(-step)}>
          <Icon name="chevron_left" size={sc(20)} color="currentColor" />
        </Arrow>
      )}
      <Strip
        role="tablist"
        ref={ref}
        onScroll={sync}
        onWheel={(e) => {
          if (ref.current) {
            ref.current.scrollLeft += e.deltaY
          }
        }}
      >
        {options.map((o) => (
          <CatTab
            key={o.value}
            type="button"
            role="tab"
            aria-selected={o.value === value}
            $sel={o.value === value}
            onClick={() => setValue(o.value)}
          >
            {o.label}
            {o.off && <Icon name="power_settings_new" size={sc(14)} color="currentColor" />}
          </CatTab>
        ))}
      </Strip>
      {ends.r && (
        <Arrow type="button" aria-label="Scroll right" $side="right" onClick={() => nudge(step)}>
          <Icon name="chevron_right" size={sc(20)} color="currentColor" />
        </Arrow>
      )}
    </StripWrap>
  )
}
