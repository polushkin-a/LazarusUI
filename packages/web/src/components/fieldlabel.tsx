// v2 Tile Settings primitives (canon: v2/Tile Settings.dc.html): a section label with a kind tag, and the bare
// 44px text pill. Tokens: the field family (./field) + --lz-section-label-font-size 12.5 · --lz-tag-font-size 10.5.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { ftok, type NativeProps, rootProps, sc, type StyleProps } from '../system'
import { fieldBg, fieldFs, fieldH, fieldPx, fieldR, fieldRing } from './field'

// ── Section label (12.5/700 on-var) + optional right-aligned kind tag (Geist 10.5 on-var). ──
const LabelRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${sc(6)};
`
const LabelText = styled.span`
  font-family: var(--font-ui);
  font-size: ${ftok('section-label-font-size', 12.5)};
  font-weight: 700;
  color: var(--on-var);
`
const KindTag = styled.span`
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: ${ftok('tag-font-size', 10.5)};
  color: var(--on-var);
`
export interface FieldLabelProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  label: ReactNode
  /** Right-aligned tag (a type, a unit). */
  kind?: ReactNode
  ref?: Ref<HTMLDivElement>
}
export function FieldLabel({ label, kind, ...props }: FieldLabelProps) {
  const { className, style, rest } = rootProps('lz-FieldLabel', props)
  return (
    <LabelRow {...rest} className={className} style={style}>
      <LabelText>{label}</LabelText>
      {kind && <KindTag>{kind}</KindTag>}
    </LabelRow>
  )
}

// ── Text (isText): 44px s2 pill, Onest 500 14px. ──
// A bare styled <input>: takes every input attribute, `className`, `style` and `ref`.
export const FieldText = styled.input.attrs({ className: 'lz-FieldText' })`
  height: ${fieldH};
  box-sizing: border-box;
  border-radius: ${fieldR};
  background: ${fieldBg};
  border: none;
  outline: none;
  padding: 0 ${fieldPx};
  color: var(--on);
  font-family: var(--font-ui);
  font-size: ${fieldFs};
  font-weight: 500;
  width: 100%;
  &:focus {
    box-shadow: inset 0 0 0 2px ${fieldRing};
  }
  &::placeholder {
    color: var(--on-var);
  }
`
