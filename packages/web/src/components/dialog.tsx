// v2 Dialog (canon: Ref - Components §27): a confirm modal — scrim + r28 card, icon chip, title, body, Cancel / confirm.
// Tokens: --lz-dialog-width 320 · --lz-dialog-radius 28 · --lz-dialog-bg · --lz-dialog-shadow · --lz-z-dialog 1200 ·
// --lz-dialog-title-font-size 18 · --lz-dialog-font-size 13.
import { type HTMLAttributes, type ReactNode, type Ref, useEffect, useId } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'
import { Button } from './buttons'

// ── Dialog (§27): a confirm modal — scrim + r28 card, icon chip, title, body, Cancel / confirm. ──
const Scrim = styled.div<{ $inline?: boolean }>`
  ${(p) =>
    p.$inline
      ? `position: relative; border-radius: ${sc(24)};`
      : 'position: fixed; inset: 0; z-index: var(--lz-z-dialog, 1200); border-radius: 0;'}
  background: var(--scrim);
  display: grid;
  place-items: center;
  padding: ${sc(24)};
`
const DialogCard = styled.div`
  width: ${tok('dialog-width', 320)};
  max-width: 100%;
  max-height: 100%;
  overflow: auto;
  box-sizing: border-box;
  border-radius: ${rtok('dialog-radius', 28)};
  background: var(--lz-dialog-bg, var(--s1));
  box-shadow: var(--lz-dialog-shadow, 0 18px 44px rgba(0, 0, 0, 0.3));
  padding: ${sc(22)} ${sc(22)} ${sc(18)};
  display: flex;
  flex-direction: column;
  gap: ${sc(10)};
  font-family: var(--font-ui);
  outline: none;
`
const DlgChip = styled.span<{ $tone: 'crit' | 'primary' }>`
  width: ${sc(40)};
  height: ${sc(40)};
  border-radius: ${rtok('field-radius', 14)};
  display: grid;
  place-items: center;
  background: ${(p) => (p.$tone === 'crit' ? 'var(--crit-c)' : 'var(--pc)')};
`
const DlgTitle = styled.h2`
  margin: 0;
  font-size: ${ftok('dialog-title-font-size', 18)};
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--on);
`
const DlgBody = styled.div`
  font-size: ${ftok('dialog-font-size', 13)};
  color: var(--on-var);
  line-height: 1.45;
`
const DlgActions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: ${sc(8)};
  margin-top: ${sc(6)};
`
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
  const { className, style, rest } = rootProps('lz-Dialog', props)
  return (
    <Scrim className="lz-Dialog-scrim" $inline={inline} onClick={inline || !dismissible ? undefined : onCancel}>
      <DialogCard
        role="dialog"
        aria-modal={inline ? undefined : true}
        aria-labelledby={`${id}-t`}
        onClick={(e) => e.stopPropagation()}
        {...rest}
        className={className}
        style={style}
      >
        {icon !== null && (
          <DlgChip $tone={tone}>
            <Icon name={icon} size={sc(21)} color={tone === 'crit' ? 'var(--crit)' : 'var(--on-pc)'} />
          </DlgChip>
        )}
        <DlgTitle id={`${id}-t`}>{title}</DlgTitle>
        {body && <DlgBody>{body}</DlgBody>}
        {children}
        <DlgActions>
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
        </DlgActions>
      </DialogCard>
    </Scrim>
  )
}
