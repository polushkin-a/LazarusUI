'use client'
// v2 Tooltip (canon: Ref - Components §23): a hint bubble with an optional shortcut keycap, on hover and focus.
// Parts: .lz-tooltip · __bubble · __shortcut. Tokens: --lz-tooltip-bg (--s3) · --lz-tooltip-radius 10 ·
// --lz-tooltip-font-size 12.5 · --lz-tooltip-max-width · --lz-tooltip-white-space (nowrap) · --lz-z-tooltip 1100.
import { type HTMLAttributes, type ReactNode, type Ref, useId } from 'react'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './tooltip.css'

export interface TooltipProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  label: ReactNode
  /** A keycap after the label (`Ctrl+K`). */
  shortcut?: string
  children: ReactNode
  ref?: Ref<HTMLSpanElement>
}
/** Shows on hover and on keyboard focus of anything inside. */
export function Tooltip({ label, shortcut, children, ...props }: TooltipProps) {
  const id = useId()
  const { className, style, rest } = rootProps('lz-tooltip', props)
  return (
    <span aria-describedby={id} {...rest} className={className} style={style}>
      <span className="lz-tooltip__bubble" id={id} role="tooltip">
        {label}
        {shortcut && <span className="lz-tooltip__shortcut">{shortcut}</span>}
      </span>
      {children}
    </span>
  )
}
