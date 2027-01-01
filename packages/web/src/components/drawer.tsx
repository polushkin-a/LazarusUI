'use client'
// Drawer: a modal panel that slides in from an edge — a menu, filters, details; `side="bottom"` is a sheet.
// A native <dialog> (see useModal): the page behind is inert, Esc and a press on the scrim call `onClose`, focus comes
// back when it has gone. It stays mounted until it has slid out.
// Parts: .vsl-drawer-scrim[data-closing] · .vsl-drawer[data-side] · __head · __title · __close · __body · __footer.
// Tokens: --vsl-drawer-size 360 (width, or height of a sheet: auto) · --vsl-drawer-radius 28 · --vsl-drawer-bg ·
// --vsl-drawer-padding 20 · --vsl-drawer-shadow · --vsl-z-dialog.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { type HTMLAttributes, type ReactNode, type Ref, useId, useRef } from 'react'
import { useExit, useModal, useScrim } from '../overlay'
import { type NativeProps, rootProps, type StyleProps, shows } from '../system'
import { IconButton } from './buttons'
import './drawer.css'

export interface DrawerProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  open: boolean
  /** Esc, ✕ and a press on the scrim ask for this; set `open` to false in it. */
  onClose: () => void
  /** The edge it comes from; `start` and `end` follow the writing direction. Default `end`. */
  side?: 'start' | 'end' | 'bottom'
  /** The heading, which also names the drawer; without it give an `aria-label`. */
  title?: ReactNode
  /** The part that scrolls. */
  children?: ReactNode
  /** A row under the content that stays in sight, for buttons. */
  footer?: ReactNode
  /** Close on a press on the scrim. Default true. */
  dismissible?: boolean
  /** Hide ✕, when the content closes the drawer itself. */
  hideClose?: boolean
  /** `close` names ✕. */
  labels?: LabelsOf<'drawer'>
  ref?: Ref<HTMLDivElement>
}
export function Drawer({ open, ...props }: DrawerProps) {
  const { mounted, closing } = useExit(open, 240)
  return mounted ? <Panel {...props} closing={closing} /> : null
}

function Panel({
  closing,
  onClose,
  side = 'end',
  title,
  children,
  footer,
  dismissible = true,
  hideClose,
  labels: own,
  'aria-label': label,
  'aria-labelledby': labelledby,
  ...props
}: Omit<DrawerProps, 'open'> & { closing: boolean }) {
  const labels = useLabels('drawer', own)
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const close = closing ? undefined : onClose
  useModal(ref, true, close)
  const scrim = useScrim(dismissible ? close : undefined)
  const { className, style, rest } = rootProps('vsl-drawer', props)
  return (
    <dialog
      ref={ref}
      className="vsl-drawer-scrim"
      data-closing={closing || undefined}
      aria-label={label}
      aria-labelledby={labelledby ?? (shows(title) && !label ? id : undefined)}
      {...scrim}
    >
      <div data-side={side} {...rest} className={className} style={style}>
        {(shows(title) || !hideClose) && (
          <div className="vsl-drawer__head">
            {shows(title) && (
              <h2 className="vsl-drawer__title" id={id}>
                {title}
              </h2>
            )}
            {!hideClose && (
              <IconButton className="vsl-drawer__close" icon="close" size={40} title={labels.close} onClick={close} />
            )}
          </div>
        )}
        <div className="vsl-drawer__body">{children}</div>
        {shows(footer) && <div className="vsl-drawer__footer">{footer}</div>}
      </div>
    </dialog>
  )
}
