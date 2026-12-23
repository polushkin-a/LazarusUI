'use client'
// Link: an underlined text link that takes its size and weight from the text around it. `external` opens a new tab
// and says so. Parts: .vsl-link[data-tone][data-underline] · __icon. Tokens: --vsl-link-color.
import type { AnchorHTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './link.css'

export interface LinkProps extends StyleProps, NativeProps<AnchorHTMLAttributes<HTMLAnchorElement>> {
  href: string
  children: ReactNode
  /** primary — the accent colour · inherit — the colour of the text around it. */
  tone?: 'primary' | 'inherit'
  /** `always` (default): a link in running text needs more than its colour. `hover`: for links that stand apart, as
   * in a menu or a footer. */
  underline?: 'always' | 'hover'
  /** Open in a new tab (`target="_blank"`, `rel="noreferrer"`), with an icon. */
  external?: boolean
  /** Read after an `external` link's text (i18n). Default `(opens in a new tab)`. */
  externalLabel?: string
  ref?: Ref<HTMLAnchorElement>
}
export function Link({
  children,
  tone = 'primary',
  underline = 'always',
  external,
  externalLabel = '(opens in a new tab)',
  ...props
}: LinkProps) {
  const { className, style, rest } = rootProps('vsl-link', props)
  return (
    <a
      data-tone={tone}
      data-underline={underline}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      {...rest}
      className={className}
      style={style}
    >
      {children}
      {external && (
        <>
          <Icon className="vsl-link__icon" name="open_in_new" />
          <span className="vsl-visually-hidden"> {externalLabel}</span>
        </>
      )}
    </a>
  )
}
