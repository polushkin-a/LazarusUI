'use client'
// Dialog: a confirm modal — scrim + r28 card, icon chip, title, body, Cancel / confirm.
// Tokens: --vsl-dialog-width 320 · --vsl-dialog-radius 28 · --vsl-dialog-bg · --vsl-dialog-shadow · --vsl-z-dialog
// 1200 · --vsl-dialog-title-font-size 18 · --vsl-dialog-font-size 13. Parts: .vsl-dialog-scrim[data-inline] ·
// .vsl-dialog[data-tone] · __chip · __icon · __title · __text · __actions.
// A native <dialog> opened with showModal(): the browser puts it in the top layer, makes the page behind it inert
// (focus can't leave it), and turns Esc into a `cancel`. Focus starts on `[autofocus]` / `[data-autofocus]` inside, or
// else on Cancel for a destructive (crit) dialog and on the confirm button otherwise (APG alert dialog); it returns to
// where it was when the dialog unmounts. Page scrolling is locked while it's open.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import { type HTMLAttributes, type ReactNode, type Ref, useId, useRef } from 'react'
import { Icon, type IconSource } from '../Icon'
import { useModal, useScrim } from '../overlay'
import { type NativeProps, rootProps, type StyleProps, shows } from '../system'
import { Button } from './buttons'
import './dialog.css'

export interface DialogProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  open: boolean
  /** Cancel, Esc and a press on the scrim ask for this; set `open` to false in it. */
  onClose?: () => void
  /** The confirm button. With only one of `onClose` and `onConfirm` the dialog has one button, and that calls it. */
  onConfirm?: () => void
  /** Icon in a chip above the title. */
  icon?: IconSource
  /** `crit`: it destroys something (a red confirm button, the focus on Cancel, an `alertdialog`). Default `primary`. */
  tone?: 'crit' | 'primary'
  title: ReactNode
  text?: ReactNode
  /** Free content between the text and the actions (a form, a list). */
  children?: ReactNode
  /** Default: `labels.dialog` of the VesselProvider, "Cancel" and "OK". Say what happens: "Delete", "Send". */
  cancelLabel?: ReactNode
  confirmLabel?: ReactNode
  /** Replace the Cancel / Confirm pair with your own buttons. */
  actions?: ReactNode
  /** Render in the page flow (a preview) instead of a fixed full-screen overlay. */
  inline?: boolean
  /** Close on a scrim click (default true when not inline). */
  dismissible?: boolean
  ref?: Ref<HTMLDivElement>
}
/** A modal dialog with a question (native `<dialog>`): focus is trapped inside, Esc asks to close it, focus returns to
 * the trigger when it closes. */
export function Dialog({ open, ...props }: DialogProps) {
  return open ? <Panel {...props} /> : null
}

function Panel({
  icon,
  tone = 'primary',
  title,
  text,
  children,
  cancelLabel,
  confirmLabel,
  actions,
  inline,
  dismissible = true,
  onClose,
  onConfirm,
  ...props
}: Omit<DialogProps, 'open'>) {
  const labels = useLabels('dialog')
  // Something to say, or a step that can't be refused: no second button that would do nothing.
  const two = !onClose === !onConfirm
  const onCancel = two && tone === 'crit'
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  useModal(ref, !inline, onClose)
  const scrim = useScrim(!inline && dismissible ? onClose : undefined)
  const {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...cardProps
  } = props
  const { className, style, rest } = rootProps('vsl-dialog', cardProps)
  const textId = shows(text) ? `${id}-b` : undefined
  return (
    <dialog
      ref={ref}
      className="vsl-dialog-scrim"
      open={inline || undefined}
      role={tone === 'crit' ? 'alertdialog' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? ariaLabelledby : (ariaLabelledby ?? `${id}-t`)}
      aria-describedby={ariaDescribedby ?? textId}
      data-inline={inline || undefined}
      {...scrim}
    >
      <div data-tone={tone} {...rest} className={className} style={style}>
        {icon && (
          <span className="vsl-dialog__chip">
            <Icon className="vsl-dialog__icon" name={icon} filled />
          </span>
        )}
        <h2 className="vsl-dialog__title" id={`${id}-t`}>
          {title}
        </h2>
        {shows(text) && (
          <div className="vsl-dialog__text" id={textId}>
            {text}
          </div>
        )}
        {children}
        <div className="vsl-dialog__actions">
          {actions ?? (
            <>
              {two && (
                <Button variant="text" data-autofocus={!inline && onCancel ? '' : undefined} onClick={onClose}>
                  {cancelLabel ?? labels.cancel}
                </Button>
              )}
              <Button
                variant={tone === 'crit' ? 'danger' : 'filled'}
                data-autofocus={!inline && !onCancel ? '' : undefined}
                onClick={onConfirm ?? onClose}
              >
                {confirmLabel ?? labels.confirm}
              </Button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
