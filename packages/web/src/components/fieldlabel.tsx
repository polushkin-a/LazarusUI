'use client'
// v2 Tile Settings primitives (canon: v2/Tile Settings.dc.html): a section label with a kind tag, and the bare
// 44px text pill. Parts: .lz-field-label · __text · __kind; .lz-field-text. Tokens: the field family (./field) +
// --lz-section-label-font-size 12.5 · --lz-tag-font-size 10.5.
import type { HTMLAttributes, InputHTMLAttributes, ReactNode, Ref } from 'react'
import { cx, type NativeProps, rootProps, type StyleProps } from '../system'
import './fieldlabel.css'

export interface FieldLabelProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  label: ReactNode
  /** Right-aligned tag (a type, a unit). */
  kind?: ReactNode
  ref?: Ref<HTMLDivElement>
}
export function FieldLabel({ label, kind, ...props }: FieldLabelProps) {
  const { className, style, rest } = rootProps('lz-field-label', props)
  return (
    <div {...rest} className={className} style={style}>
      <span className="lz-field-label__text">{label}</span>
      {kind && <span className="lz-field-label__kind">{kind}</span>}
    </div>
  )
}

/** A bare 44px text pill: every `<input>` attribute, `className`, `style` and `ref`. */
export function FieldText({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return <input {...props} className={cx('lz-field-text', className)} />
}
