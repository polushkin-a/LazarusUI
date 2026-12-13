'use client'
// v2 scrollable category tabs (canon: Ref - Components §03): a pill track that scrolls sideways (wheel + arrows), fade
// arrows at the ends, the selected tab is --pc, an off plugin shows a power icon.
// Tokens: --lz-scroll-tab-height 32 · --lz-tabs-radius · --lz-tabs-font-size · --lz-tabs-bg.
// Parts: .lz-scrollable-tabs · __strip · __tab[data-selected] · __off · __arrow[data-side] · __arrow-icon.
import { type HTMLAttributes, type ReactNode, type Ref, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './scrolltabs.css'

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
  const { className, style, rest } = rootProps('lz-scrollable-tabs', props)
  return (
    <div {...rest} className={className} style={style}>
      {ends.l && (
        <button
          type="button"
          className="lz-scrollable-tabs__arrow"
          data-side="left"
          aria-label="Scroll left"
          onClick={() => nudge(-step)}
        >
          <Icon className="lz-scrollable-tabs__arrow-icon" name="chevron_left" />
        </button>
      )}
      <div
        className="lz-scrollable-tabs__strip"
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
          <button
            key={o.value}
            type="button"
            role="tab"
            className="lz-scrollable-tabs__tab"
            aria-selected={o.value === value}
            data-selected={o.value === value || undefined}
            onClick={() => setValue(o.value)}
          >
            {o.label}
            {o.off && <Icon className="lz-scrollable-tabs__off" name="power_settings_new" />}
          </button>
        ))}
      </div>
      {ends.r && (
        <button
          type="button"
          className="lz-scrollable-tabs__arrow"
          data-side="right"
          aria-label="Scroll right"
          onClick={() => nudge(step)}
        >
          <Icon className="lz-scrollable-tabs__arrow-icon" name="chevron_right" />
        </button>
      )}
    </div>
  )
}
