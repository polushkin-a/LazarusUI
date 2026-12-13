'use client'
// v2 Dialog (canon: Ref - Components §27): a confirm modal — scrim + r28 card, icon chip, title, body, Cancel / confirm.
// Tokens: --lz-dialog-width 320 · --lz-dialog-radius 28 · --lz-dialog-bg · --lz-dialog-shadow · --lz-z-dialog 1200 ·
// --lz-dialog-title-font-size 18 · --lz-dialog-font-size 13. Parts: .lz-dialog-scrim[data-inline] ·
// .lz-dialog[data-tone] · __chip · __icon · __title · __body · __actions.
import { type HTMLAttributes, type ReactNode, type Ref, useEffect, useId } from 'react'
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
/** A modal confirm dialog: role="dialog", Esc cancels, the confirm button takes focus on open. */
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
  useEffect(() => {
    if (inline) return
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onCancel?.()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [inline, onCancel])
  const { className, style, rest } = rootProps('lz-dialog', props)
  return (
    <div
      className="lz-dialog-scrim"
      data-inline={inline || undefined}
      onClick={inline || !dismissible ? undefined : onCancel}
    >
      <div
        role="dialog"
        aria-modal={inline ? undefined : true}
        aria-labelledby={`${id}-t`}
        data-tone={tone}
        onClick={(e) => e.stopPropagation()}
        {...rest}
        className={className}
        style={style}
      >
        {icon !== null && (
          <span className="lz-dialog__chip">
            <Icon className="lz-dialog__icon" name={icon} />
          </span>
        )}
        <h2 className="lz-dialog__title" id={`${id}-t`}>
          {title}
        </h2>
        {body && <div className="lz-dialog__body">{body}</div>}
        {children}
        <div className="lz-dialog__actions">
          {actions ?? (
            <>
              <Button variant="text" onClick={onCancel}>
                {cancelLabel}
              </Button>
              <Button variant={tone === 'crit' ? 'danger' : 'filled'} autoFocus={!inline} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
