'use client'
// v2 floating tab bar (canon §03 "Floating tab bar"; colours as ScrollableTabs). A 64·r32 --s2 pill; the selected
// tab grows to fit its label and a --pc indicator slides under it on a spring (canon "live · indicator slides on a
// spring": left/width 430ms --sp-def, colour 230ms --fx); others are 56 icon-only and lift to --s3 on hover.
// A tablist (APG): one tab stop, ←/→ / Home / End move and select; the collapsed tabs are named by their label.
// Parts: .lz-floating-tab-bar · __indicator · __tab[data-selected] · __glyph · __icon · __measure.
import { type HTMLAttributes, type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react'
import { tabStop, useRovingKeys } from '../a11y'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './floatbar.css'

const PAD = 6
const GAP = 4
const REST = 56
// an expanded tab = 18 padding · 23 icon · 6 gap · label · 18 padding
const expanded = (labelW: number) => 18 + 23 + 6 + labelW + 18

export interface FloatingTabBarProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'items' | 'value' | 'onChange'> {
  items: { value: string; label: string; icon: string; disabled?: boolean }[]
  value: string
  onChange: (v: string) => void
}

export function FloatingTabBar({ items, value, onChange, onKeyDown, ...props }: FloatingTabBarProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-floating-tab-bar', props)
  const roving = useRovingKeys({ items: '[role="tab"]', orientation: 'horizontal', select: true })
  const stop = tabStop(
    items,
    (it) => it.value === value,
    (it) => !!it.disabled,
  )
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    roving(e)
  }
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
    <div
      role="tablist"
      aria-orientation="horizontal"
      {...lzRest}
      onKeyDown={onKey}
      className={lzClass}
      style={lzStyle}
      ref={ref}
    >
      {items.map((it) => (
        <span key={it.value} className="lz-floating-tab-bar__measure" data-m aria-hidden="true">
          {it.label}
        </span>
      ))}
      {at >= 0 && (
        <div
          className="lz-floating-tab-bar__indicator"
          style={{ '--_x': `${left}px`, '--_w': `${widths[at]}px` } as CSSVars}
        />
      )}
      {items.map((it, i) => {
        const sel = it.value === value
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={sel}
            aria-label={sel ? undefined : it.label}
            tabIndex={i === stop ? 0 : -1}
            className="lz-floating-tab-bar__tab"
            data-selected={sel || undefined}
            style={{ '--_w': `${widths[i]}px` } as CSSVars}
            disabled={it.disabled}
            onClick={() => onChange(it.value)}
            title={it.label}
          >
            <span className="lz-floating-tab-bar__glyph" aria-hidden="true">
              <Icon className="lz-floating-tab-bar__icon" name={it.icon} />
            </span>
            {sel && it.label}
          </button>
        )
      })}
    </div>
  )
}
