'use client'
// Tabs: a pill track; the selected tab lifts to --vsl-s1, with an optional count badge.
// A tablist to assistive tech: one tab stop, ←/→ (mirrored in RTL) / Home / End move focus and selection; give the
// Tabs an `id` and render a `TabPanel` for the current value to link the panel. Tokens: --vsl-tabs-height 36 ·
// --vsl-tabs-font-size 13 · --vsl-tabs-bg (--vsl-s2) · --vsl-tabs-selected (--vsl-s1) · --vsl-tabs-radius 18 ·
// --vsl-badge-font-size 11. Parts: .vsl-tabs[data-full-width] · __tab[data-selected] · __badge; .vsl-tab-panel.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { panelId, tabId, useInView, useTabList } from '../a11y'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './tabs.css'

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

export function Tabs({ options, value, defaultValue, onChange, fullWidth, onKeyDown, ...props }: TabsProps) {
  const { value: current, group, item } = useTabList({ options, value, defaultValue, onChange, onKeyDown }, props.id)
  const { className, style, rest } = rootProps('vsl-tabs', props)
  const chosen = useInView(current)
  return (
    <div data-full-width={fullWidth || undefined} {...rest} {...group} className={className} style={style}>
      {options.map((o, i) => (
        <button key={o.value} ref={o.value === current ? chosen : undefined} className="vsl-tabs__tab" {...item(o, i)}>
          {o.label}
          {o.badge ? <span className="vsl-tabs__badge">{o.badge}</span> : null}
        </button>
      ))}
    </div>
  )
}

export interface TabPanelProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** The `id` given to the `Tabs` this panel belongs to. */
  tabs: string
  /** The tab value this panel shows — render the panel for the selected value. */
  value: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

/** The content of the selected tab, linked to its tab (`role="tabpanel"`, `aria-labelledby`). Focusable, so a
 * keyboard user can Tab from the tab list straight into it. */
export function TabPanel({ tabs, value, children, ...props }: TabPanelProps) {
  const { className, style, rest } = rootProps('vsl-tab-panel', props)
  return (
    <div
      role="tabpanel"
      id={panelId(tabs, value)}
      aria-labelledby={tabId(tabs, value)}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: APG tabs — the panel is a tab stop so Tab reaches its content
      tabIndex={0}
      {...rest}
      className={className}
      style={style}
    >
      {children}
    </div>
  )
}
