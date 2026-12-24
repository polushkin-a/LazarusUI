'use client'
// floating tab bar (canon §03 "Floating tab bar"). A 64·r32 --vsl-s3 pill; the selected tab grows to fit its label and
// a --vsl-pc indicator slides under it on a spring (canon "live · indicator slides on a spring": left/width 430ms
// --vsl-sp-def, colour 230ms --vsl-fx); others are 56 icon-only and turn --vsl-s2 on hover. A tablist (APG): one tab
// stop, ←/→ / Home / End move and select; the collapsed tabs are named by their label.
// Parts: .vsl-floating-tab-bar · __indicator · __tab[data-selected] · __glyph · __icon · __measure.
import { type HTMLAttributes, useLayoutEffect, useRef, useState } from 'react'
import { useTabList } from '../a11y'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './floatbar.css'

const PAD = 6
const GAP = 4
const REST = 56
// an expanded tab = 18 padding · 23 icon · 6 gap · label · 18 padding
const expanded = (labelW: number) => 18 + 23 + 6 + labelW + 18

export interface FloatingTabBarProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'value' | 'onChange'> {
  options: { value: string; label: string; icon: IconSource; disabled?: boolean }[]
  value: string
  onChange: (v: string) => void
}

export function FloatingTabBar({ options, value, onChange, onKeyDown, ...props }: FloatingTabBarProps) {
  const { className: vslClass, style: vslStyle, rest: vslRest } = rootProps('vsl-floating-tab-bar', props)
  const { group, item } = useTabList({ options, value, onChange, onKeyDown })
  // label widths, measured off-screen (and again once the web font lands) so the widths can animate in px
  const ref = useRef<HTMLDivElement>(null)
  const [labelW, setLabelW] = useState<number[]>([])
  useLayoutEffect(() => {
    const measure = () =>
      setLabelW([...(ref.current?.querySelectorAll('[data-m]') ?? [])].map((m) => m.getBoundingClientRect().width))
    measure()
    document.fonts?.ready.then(measure)
  }, [options])
  const widths = options.map((it, i) => (it.value === value ? expanded(labelW[i] ?? 0) : REST))
  const at = options.findIndex((it) => it.value === value)
  const left = PAD + widths.slice(0, Math.max(0, at)).reduce((s, w) => s + w + GAP, 0)
  return (
    <div {...vslRest} {...group} className={vslClass} style={vslStyle} ref={ref}>
      {options.map((it) => (
        <span key={it.value} className="vsl-floating-tab-bar__measure" data-m aria-hidden="true">
          {it.label}
        </span>
      ))}
      {at >= 0 && (
        <div
          className="vsl-floating-tab-bar__indicator"
          style={{ '--_x': `${left}px`, '--_w': `${widths[at]}px` } as CSSVars}
        />
      )}
      {options.map((it, i) => {
        const sel = it.value === value
        return (
          <button
            key={it.value}
            className="vsl-floating-tab-bar__tab"
            aria-label={sel ? undefined : it.label}
            style={{ '--_w': `${widths[i]}px` } as CSSVars}
            title={it.label}
            {...item(it, i)}
          >
            <span className="vsl-floating-tab-bar__glyph" aria-hidden="true">
              <Icon className="vsl-floating-tab-bar__icon" name={it.icon} filled={sel} />
            </span>
            {sel && it.label}
          </button>
        )
      })}
    </div>
  )
}
