'use client'
// Popover: a card that opens next to its trigger, for a small form, a filter, details. A non-modal dialog (APG): focus
// moves into it and comes back to the trigger; Esc, a press outside and tabbing out close it. It is shown in the top
// layer, flips when there is no room, and scrolls when it is taller than the room there is.
// Parts: .vsl-popover-anchor · .vsl-popover[data-side] · __title. Tokens: --vsl-popover-padding 16 ·
// --vsl-popover-radius 20 · --vsl-popover-bg · --vsl-popover-shadow · --vsl-popover-max-width 360 · --vsl-z-popover.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { type PopupProps, usePopup } from '../overlay'
import { type NativeProps, rootProps, type StyleProps, useMergedRef, shows } from '../system'
import './popover.css'

export interface PopoverProps
  extends PopupProps,
    StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'children' | 'popover' | 'id' | 'role'> {
  /** What is in it; a function gets `close`, for a button that closes the popover. */
  children: ReactNode | ((close: () => void) => ReactNode)
  /** A heading, which also names the popover. Without it the trigger's name does, or `aria-label`. */
  title?: ReactNode
  ref?: Ref<HTMLDivElement>
}
/** A card next to its trigger. `className`, `style`, the layout props and native attributes go on the card. */
export function Popover({
  trigger,
  open: openProp,
  defaultOpen,
  onOpenChange,
  side,
  align,
  offset,
  children,
  title,
  ref,
  ...props
}: PopoverProps) {
  const p = usePopup({ trigger, open: openProp, defaultOpen, onOpenChange, side, align, offset }, 'dialog')
  const { className, style, rest } = rootProps('vsl-popover', props)
  const layer = useMergedRef(p.layerProps.ref, ref)
  const titleId = `${p.triggerId}-title`
  return (
    <span className="vsl-popover-anchor" {...p.root}>
      {p.trigger}
      {p.open && (
        <div
          aria-labelledby={rest['aria-label'] ? undefined : shows(title) ? titleId : p.triggerId}
          {...rest}
          {...p.layerProps}
          ref={layer}
          role="dialog"
          className={className}
          style={style}
        >
          {shows(title) && (
            <div className="vsl-popover__title" id={titleId}>
              {title}
            </div>
          )}
          {typeof children === 'function' ? children(p.close) : children}
        </div>
      )}
    </span>
  )
}
