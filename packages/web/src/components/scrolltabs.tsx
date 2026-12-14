'use client'
// v2 scrollable category tabs (canon: Ref - Components §03): a pill track that scrolls sideways (wheel + arrows), fade
// arrows at the ends, the selected tab is --pc, an off plugin shows a power icon. A tablist: one tab stop, ←/→
// (mirrored in RTL) / Home / End move focus and selection and scroll the tab into view.
// Tokens: --lz-scroll-tab-height 32 · --lz-tabs-radius · --lz-tabs-font-size · --lz-tabs-bg.
// Parts: .lz-scrollable-tabs · __strip · __tab[data-selected] · __off · __arrow[data-side=start|end] · __arrow-icon.
import { type HTMLAttributes, type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { isRtl, tabStop, useRovingKeys } from '../a11y'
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
  /** Accessible names of the scroll arrows (i18n). */
  labels?: { scrollBack?: string; scrollForward?: string }
  ref?: Ref<HTMLDivElement>
}
export function ScrollableTabs({
  options,
  value: valueProp,
  defaultValue,
  onChange,
  step = 160,
  labels = {},
  ...props
}: ScrollableTabsProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const onKey = useRovingKeys({ items: '[role="tab"]', orientation: 'horizontal', select: true })
  const stop = tabStop(options, (o) => o.value === value)
  const ref = useRef<HTMLDivElement>(null)
  // Which ends have more tabs past them. Logical (start / end), so RTL — where scrollLeft runs 0 → negative — reads
  // the same; re-read on scroll, on resize and when the tabs change.
  const [ends, setEnds] = useState({ start: false, end: false })
  const sync = () => {
    const el = ref.current
    if (!el) return
    const at = Math.abs(el.scrollLeft)
    const start = at > 4
    const end = at < el.scrollWidth - el.clientWidth - 4
    setEnds((p) => (p.start === start && p.end === end ? p : { start, end }))
  }
  useLayoutEffect(sync, [options])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync)
    ro?.observe(el)
    // A vertical wheel scrolls the strip sideways — only while it can still move that way, so the page scrolls on at
    // the ends. Non-passive, to keep the page still while the strip takes the wheel.
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const max = el.scrollWidth - el.clientWidth
      const at = Math.abs(el.scrollLeft)
      const fwd = e.deltaY > 0
      if (max <= 0 || (fwd ? at >= max - 1 : at <= 1)) return
      e.preventDefault()
      el.scrollLeft += isRtl(el) ? -e.deltaY : e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      ro?.disconnect()
      el.removeEventListener('wheel', onWheel)
    }
  }, [])
  const nudge = (towardEnd: boolean) => {
    const el = ref.current
    if (el) el.scrollBy({ left: (towardEnd !== isRtl(el) ? 1 : -1) * step, behavior: 'smooth' })
  }
  const rtl = isRtl(ref.current)
  const { className, style, rest } = rootProps('lz-scrollable-tabs', props)
  return (
    <div {...rest} className={className} style={style}>
      {ends.start && (
        <button
          type="button"
          className="lz-scrollable-tabs__arrow"
          data-side="start"
          aria-label={labels.scrollBack ?? 'Scroll back'}
          tabIndex={-1}
          onClick={() => nudge(false)}
        >
          <Icon className="lz-scrollable-tabs__arrow-icon" name={rtl ? 'chevron_right' : 'chevron_left'} />
        </button>
      )}
      <div
        className="lz-scrollable-tabs__strip"
        role="tablist"
        aria-orientation="horizontal"
        ref={ref}
        onKeyDown={onKey}
        onScroll={sync}
      >
        {options.map((o, i) => (
          <button
            key={o.value}
            type="button"
            role="tab"
            tabIndex={i === stop ? 0 : -1}
            onFocus={(e) => e.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })}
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
      {ends.end && (
        <button
          type="button"
          className="lz-scrollable-tabs__arrow"
          data-side="end"
          aria-label={labels.scrollForward ?? 'Scroll forward'}
          tabIndex={-1}
          onClick={() => nudge(true)}
        >
          <Icon className="lz-scrollable-tabs__arrow-icon" name={rtl ? 'chevron_left' : 'chevron_right'} />
        </button>
      )}
    </div>
  )
}
