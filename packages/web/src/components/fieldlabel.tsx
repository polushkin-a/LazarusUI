'use client'
// Settings-form primitives: a section label with a kind tag, and the bare
// 44px text pill. Parts: .vsl-field-label · __text · __kind; .vsl-field-text. Tokens: the field family (./field) +
// --vsl-section-label-font-size 12.5 · --vsl-tag-font-size 11.
import type { HTMLAttributes, InputHTMLAttributes, ReactNode, Ref } from 'react'
import { cx, type NativeProps, rootProps, type StyleProps, shows } from '../system'
import './fieldlabel.css'

export interface FieldLabelProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  label: ReactNode
  /** Right-aligned tag (a type, a unit). */
  kind?: ReactNode
  ref?: Ref<HTMLDivElement>
}
export function FieldLabel({ label, kind, ...props }: FieldLabelProps) {
  const { className, style, rest } = rootProps('vsl-field-label', props)
  return (
    <div {...rest} className={className} style={style}>
      <span className="vsl-field-label__text">{label}</span>
      {shows(kind) && <span className="vsl-field-label__kind">{kind}</span>}
    </div>
  )
}

/** A bare 44px text pill: every `<input>` attribute, `className`, `style` and `ref`. */
export function FieldText({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return <input {...props} className={cx('vsl-field-text', className)} />
}
