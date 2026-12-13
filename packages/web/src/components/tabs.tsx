'use client'
// v2 Tabs (canon: Ref - Components §03): a pill track; the selected tab lifts to --s1, with an optional count badge.
// A tablist to assistive tech; ←/→ move between tabs. Tokens: --lz-tabs-height 36 · --lz-tabs-font-size 13 ·
// --lz-tabs-bg (--s2) · --lz-tabs-selected (--s1) · --lz-tabs-radius 18 · --lz-badge-font-size 11.
// Parts: .lz-tabs[data-full-width] · __tab[data-selected] · __badge.
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react'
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
  const { className, style, rest } = rootProps('lz-tabs', props)
  return (
    <div
      role="tablist"
      data-full-width={fullWidth || undefined}
      onKeyDown={onKey}
      {...rest}
      className={className}
      style={style}
    >
      {options.map((o) => {
        const sel = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={sel}
            tabIndex={sel ? 0 : -1}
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
