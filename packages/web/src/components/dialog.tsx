'use client'
// Dialog: a confirm modal — scrim + r28 card, icon chip, title, body, Cancel / confirm.
// Tokens: --vsl-dialog-width 320 · --vsl-dialog-radius 28 · --vsl-dialog-bg · --vsl-dialog-shadow · --vsl-z-dialog
// 1200 · --vsl-dialog-title-font-size 18 · --vsl-dialog-font-size 13. Parts: .vsl-dialog-scrim[data-inline] ·
// .vsl-dialog[data-tone] · __chip · __icon · __title · __body · __actions.
// A native <dialog> opened with showModal(): the browser puts it in the top layer, makes the page behind it inert
// (focus can't leave it), and turns Esc into a `cancel`. Focus starts on `[autofocus]` / `[data-autofocus]` inside, or
// else on Cancel for a destructive (crit) dialog and on the confirm button otherwise (APG alert dialog); it returns to
// where it was when the dialog unmounts. Page scrolling is locked while it's open.
import { type HTMLAttributes, type MouseEvent, type PointerEvent, type ReactNode, type Ref, useId, useRef } from 'react'
import { lockScroll, useIsoLayoutEffect } from '../a11y'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import { Button } from './buttons'
import './dialog.css'

export interface DialogProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  /** Icon in the chip; `null` hides the chip. */
  icon?: string | null
  /** crit = destructive (red confirm), primary = neutral. */
  tone?: 'crit' | 'primary'
  title: ReactNode
  body?: ReactNode
  /** Free content between the body and the actions (a form, a list). */
  children?: ReactNode
  cancelLabel?: string
  confirmLabel?: string
  /** Replace the Cancel / Confirm pair with your own buttons. */
  actions?: ReactNode
  /** Render in the page flow (a preview) instead of a fixed full-screen overlay. */
  inline?: boolean
  /** Close on a scrim click (default true when not inline). */
  dismissible?: boolean
  onCancel?: () => void
  onConfirm?: () => void
  ref?: Ref<HTMLDivElement>
}
/** A modal confirm dialog (native `<dialog>`, `alertdialog` when destructive): focus is trapped inside, Esc cancels,
 * focus returns to the trigger when it unmounts. */
export function Dialog({
  icon = 'delete',
  tone = 'crit',
  title,
  body,
  children,
  cancelLabel = 'Cancel',
  confirmLabel = 'Remove',
  actions,
  inline,
  dismissible = true,
  onCancel,
  onConfirm,
  ...props
}: DialogProps) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const cancel = useRef(onCancel)
  cancel.current = onCancel
  useIsoLayoutEffect(() => {
    const d = ref.current
    if (inline || !d) return
    const before = document.activeElement as HTMLElement | null
    if (typeof d.showModal === 'function') {
      if (!d.open) d.showModal()
    } else d.setAttribute('open', '')
    // showModal() only honours the `autofocus` attribute; React's autoFocus doesn't set it, so pick explicitly.
    d.querySelector<HTMLElement>('[autofocus], [data-autofocus]')?.focus()
    const unlock = lockScroll()
    const onCancelEvent = (e: Event) => {
      e.preventDefault() // the parent closes it by unmounting — the dialog never closes itself
      cancel.current?.()
    }
    // A browser may close it anyway (Chrome does when a second close request follows a refused one with no press in
    // between: Esc again, Android's back). Only the parent closes it, so it opens again where it was.
    let focused: Element | null = null
    const onFocus = () => {
      focused = document.activeElement
    }
    const onClosed = () => {
      if (d.open) return
      d.showModal()
      if (focused instanceof HTMLElement && d.contains(focused)) focused.focus()
    }
    d.addEventListener('cancel', onCancelEvent)
    d.addEventListener('focusin', onFocus)
    d.addEventListener('close', onClosed)
    onFocus()
    return () => {
      d.removeEventListener('cancel', onCancelEvent)
      d.removeEventListener('focusin', onFocus)
      d.removeEventListener('close', onClosed)
      if (d.open && typeof d.close === 'function') d.close()
      unlock()
      if (before?.isConnected) before.focus()
    }
  }, [inline])
  // A press on the scrim (the <dialog> box around the card) cancels — only when it also began there: a drag
  // that selects text in the card and is let go over the scrim clicks the <dialog> too, and must not close it.
  const pressedScrim = useRef(false)
  const onPress = (e: PointerEvent<HTMLDialogElement>) => {
    pressedScrim.current = e.target === e.currentTarget
  }
  const onScrim = (e: MouseEvent<HTMLDialogElement>) => {
    const began = pressedScrim.current
    pressedScrim.current = false
    if (!inline && dismissible && began && e.target === e.currentTarget) onCancel?.()
  }
  const {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...cardProps
  } = props
  const { className, style, rest } = rootProps('vsl-dialog', cardProps)
  const bodyId = body ? `${id}-b` : undefined
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop dismisses; Escape is the <dialog>'s own cancel
    <dialog
      ref={ref}
      className="vsl-dialog-scrim"
      open={inline || undefined}
      role={tone === 'crit' ? 'alertdialog' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? ariaLabelledby : (ariaLabelledby ?? `${id}-t`)}
      aria-describedby={ariaDescribedby ?? bodyId}
      data-inline={inline || undefined}
      onPointerDown={onPress}
      onClick={onScrim}
    >
      <div data-tone={tone} {...rest} className={className} style={style}>
        {icon !== null && (
          <span className="vsl-dialog__chip">
            <Icon className="vsl-dialog__icon" name={icon} />
          </span>
        )}
        <h2 className="vsl-dialog__title" id={`${id}-t`}>
          {title}
        </h2>
        {body && (
          <div className="vsl-dialog__body" id={bodyId}>
            {body}
          </div>
        )}
        {children}
        <div className="vsl-dialog__actions">
          {actions ?? (
            <>
              <Button variant="text" data-autofocus={!inline && tone === 'crit' ? '' : undefined} onClick={onCancel}>
                {cancelLabel}
              </Button>
              <Button
                variant={tone === 'crit' ? 'danger' : 'filled'}
                data-autofocus={!inline && tone !== 'crit' ? '' : undefined}
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
