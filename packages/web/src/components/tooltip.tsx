// v2 Tooltip (canon: Ref - Components §23): a hint bubble with an optional shortcut keycap, on hover and focus.
// Tokens: --lz-tooltip-bg (--s3) · --lz-tooltip-radius 10 · --lz-tooltip-font-size 12.5 · --lz-tooltip-max-width ·
// --lz-tooltip-white-space (nowrap) · --lz-z-tooltip 1100.
import { type HTMLAttributes, type ReactNode, type Ref, useId } from 'react'
import styled from 'styled-components'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps } from '../system'

// ── Tooltip: a hovered hint bubble with an optional shortcut keycap. ──
const TipWrap = styled.span`
  position: relative;
  display: inline-flex;
  &:hover > span[data-tip],
  &:focus-within > span[data-tip] {
    opacity: 1;
    transform: translate(-50%, -6px);
  }
`
const Bubble = styled.span`
  position: absolute;
  left: 50%;
  bottom: 100%;
  transform: translate(-50%, 0);
  opacity: 0;
  pointer-events: none;
  min-height: ${sc(30)};
  box-sizing: border-box;
  padding: ${sc(6)} ${sc(10)};
  border-radius: ${rtok('tooltip-radius', 10)};
  background: var(--lz-tooltip-bg, var(--s3));
  box-shadow: 0 0 0 1px var(--outline), 0 8px 20px rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  font-family: var(--font-ui);
  font-size: ${ftok('tooltip-font-size', 12.5)};
  font-weight: 600;
  white-space: var(--lz-tooltip-white-space, nowrap);
  max-width: var(--lz-tooltip-max-width, none);
  color: var(--on);
  transition: opacity 0.12s var(--fx), transform 0.12s var(--sp-fast);
  z-index: var(--lz-z-tooltip, 1100);
`
const TipKey = styled.span`
  font-family: var(--font-mono);
  font-size: ${ftok('hint-font-size', 11)};
  color: var(--on-var);
  margin-left: ${sc(8)};
`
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
  const { className, style, rest } = rootProps('lz-Tooltip', props)
  return (
    <TipWrap aria-describedby={id} {...rest} className={className} style={style}>
      <Bubble data-tip id={id} role="tooltip">
        {label}
        {shortcut && <TipKey>{shortcut}</TipKey>}
      </Bubble>
      {children}
    </TipWrap>
  )
}
