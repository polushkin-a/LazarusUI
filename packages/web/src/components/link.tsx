'use client'
// Link: an underlined text link that takes its size and weight from the text around it. `external` opens a new tab
// and says so. Parts: .vsl-link[data-tone][data-underline] · __icon. Tokens: --vsl-link-color.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import { Slot } from '../render'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import type { AnchorHTMLAttributes, ReactElement, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './link.css'

export interface LinkProps extends StyleProps, NativeProps<AnchorHTMLAttributes<HTMLAnchorElement>> {
  href?: string
  /** Your own link in place of the `<a>`: a router's `<Link to="/x" />`. */
  render?: ReactElement
  children: ReactNode
  /** primary — the accent colour · inherit — the colour of the text around it. */
  tone?: 'primary' | 'inherit'
  /** `always` (default): a link in running text needs more than its colour. `hover`: for links that stand apart, as
   * in a menu or a footer. */
  underline?: 'always' | 'hover'
  /** Open in a new tab (`target="_blank"`, `rel="noreferrer"`), with an icon. */
  external?: boolean
  /** `newTab` is read after an `external` link's text. */
  labels?: LabelsOf<'link'>
  ref?: Ref<HTMLAnchorElement>
}
export function Link({
  children,
  tone = 'primary',
  underline = 'always',
  external,
  labels: own,
  render,
  ...props
}: LinkProps) {
  const labels = useLabels('link', own)
  const { className, style, rest } = rootProps('vsl-link', props)
  return (
    <Slot
      as="a"
      render={render}
      data-tone={tone}
      data-underline={underline}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      {...(rest as object)}
      className={className}
      style={style}
    >
      {children}
      {external && (
        <>
          <Icon className="vsl-link__icon" name="open_in_new" />
          <span className="vsl-visually-hidden"> {labels.newTab}</span>
        </>
      )}
    </Slot>
  )
}
