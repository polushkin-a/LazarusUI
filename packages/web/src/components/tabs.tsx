'use client'
// v2 Tabs (canon: Ref - Components §03): a pill track; the selected tab lifts to --s1, with an optional count badge.
// A tablist to assistive tech: one tab stop, ←/→ (mirrored in RTL) / Home / End move focus and selection; give the
// Tabs an `id` and render a `TabPanel` for the current value to link the panel. Tokens: --lz-tabs-height 36 · --lz-tabs-font-size 13 ·
// --lz-tabs-bg (--s2) · --lz-tabs-selected (--s1) · --lz-tabs-radius 18 · --lz-badge-font-size 11.
// Parts: .lz-tabs[data-full-width] · __tab[data-selected] · __badge; .lz-tab-panel.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { tabStop, useRovingKeys } from '../a11y'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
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

// Option values become id parts: anything but letters, digits, `-` and `_` is escaped (` ` → `_20`), so a value with
// spaces still makes one id that aria-controls / aria-labelledby can name.
const idPart = (v: string) => v.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(16)}`)
const tabId = (base: string, v: string) => `${base}-tab-${idPart(v)}`
const panelId = (base: string, v: string) => `${base}-panel-${idPart(v)}`

export function Tabs({ options, value: valueProp, defaultValue, onChange, fullWidth, ...props }: TabsProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const onKey = useRovingKeys({ items: '[role="tab"]', orientation: 'horizontal', select: true })
  const stop = tabStop(
    options,
    (o) => o.value === value,
    (o) => !!o.disabled,
  )
  const base = props.id
  const { className, style, rest } = rootProps('lz-tabs', props)
  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      data-full-width={fullWidth || undefined}
      onKeyDown={onKey}
      {...rest}
      className={className}
      style={style}
    >
      {options.map((o, i) => {
        const sel = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            id={base ? tabId(base, o.value) : undefined}
            aria-controls={base && sel ? panelId(base, o.value) : undefined}
            aria-selected={sel}
            tabIndex={i === stop ? 0 : -1}
            className="lz-tabs__tab"
            data-selected={sel || undefined}
            disabled={o.disabled}
            onClick={() => setValue(o.value)}
          >
            {o.label}
            {o.badge ? <span className="lz-tabs__badge">{o.badge}</span> : null}
          </button>
        )
      })}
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
  const { className, style, rest } = rootProps('lz-tab-panel', props)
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
