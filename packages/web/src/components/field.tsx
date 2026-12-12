// The frame every text-like field shares: a label above, the control, then an error / counter / helper below.
// Field tokens (one family for TextField, TextArea, SecretField, SearchBar, Select, Stepper, PathField):
//   --lz-field-height 44 · --lz-field-radius 14 · --lz-field-padding-x 14 · --lz-field-font-size 14
//   --lz-field-bg (--s2) · --lz-field-bg-hover (--s3) · --lz-field-ring (--primary)
//   --lz-label-font-size 13.5 · --lz-helper-font-size 12 · --lz-field-gap 7
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'

/** Size presets shared by the fields: default h44 · medium h40 · small h36. */
export type FieldSize = 'default' | 'medium' | 'small'
const FIELD_H: Record<FieldSize, number> = { default: 44, medium: 40, small: 36 }
/** A local `--lz-field-height` for a size preset (nothing for the default, so a global token still wins). */
export const fieldSizeVars = (size: FieldSize | undefined) =>
  size && size !== 'default' ? { '--lz-field-height': sc(FIELD_H[size]) } : undefined

export const fieldH = tok('field-height', 44)
export const fieldR = rtok('field-radius', 14)
export const fieldPx = tok('field-padding-x', 14)
export const fieldFs = ftok('field-font-size', 14)
export const fieldBg = 'var(--lz-field-bg, var(--s2))'
export const fieldBgHover = 'var(--lz-field-bg-hover, var(--s3))'
export const fieldRing = 'var(--lz-field-ring, var(--primary))'

export const FieldWrap = styled.label`
  display: flex;
  flex-direction: column;
  gap: ${tok('field-gap', 7)};
  min-width: 0;
`
export const Caption = styled.span`
  font-family: var(--font-ui);
  font-size: ${ftok('label-font-size', 13.5)};
  font-weight: 600;
  color: var(--lz-label-color, var(--on));
`
const Req = styled.span`
  color: var(--crit);
`
export const Helper = styled.span<{ $err?: boolean }>`
  font-family: var(--font-ui);
  font-size: ${ftok('helper-font-size', 12)};
  color: ${(p) => (p.$err ? 'var(--crit)' : 'var(--on-var)')};
  display: flex;
  align-items: center;
  gap: ${sc(5)};
`

export interface FieldFrameProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>, 'children'> {
  /** Text above the control. */
  label?: ReactNode
  /** Adds a red `*` after the label. */
  required?: boolean
  /** Grey hint below the control. */
  helper?: ReactNode
  /** Red message below the control — replaces the helper. */
  error?: ReactNode
  /** Shown below when there's no error (a counter, say) — wins over `helper`. */
  meta?: ReactNode
  /** `label` (default) makes a click anywhere focus the control; `div` when the frame holds several controls. */
  as?: 'label' | 'div'
  children: ReactNode
  ref?: Ref<HTMLElement>
}

/** Label + control + helper/error. Use it to give your own control the same frame as the built-in fields. */
export function FieldFrame({
  label,
  required,
  helper,
  error,
  meta,
  as = 'label',
  children,
  ...props
}: FieldFrameProps) {
  const { className, style, rest } = rootProps('lz-Field', props)
  return (
    <FieldWrap as={as} {...(rest as object)} className={className} style={style}>
      {label != null && (
        <Caption className="lz-Field-label">
          {label}
          {required && <Req> *</Req>}
        </Caption>
      )}
      {children}
      {error ? (
        <Helper $err className="lz-Field-error" role="alert">
          <Icon name="error" size={sc(15)} color="var(--crit)" />
          {error}
        </Helper>
      ) : meta != null && meta !== false ? (
        <Helper className="lz-Field-meta">{meta}</Helper>
      ) : helper ? (
        <Helper className="lz-Field-helper">{helper}</Helper>
      ) : null}
    </FieldWrap>
  )
}
