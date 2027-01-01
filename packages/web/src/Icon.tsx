'use client'
import type { ReactElement, Ref, SVGAttributes } from 'react'
import type { IconName } from '@unspoken/vessel-ui-core'
import { resolveIcon } from '@unspoken/vessel-ui-core/internal'
import { type NativeProps, rootProps, type Size, type StyleProps, toCss } from './system'
import './Icon.css'

/**
 * What every `icon` prop takes: a name, a 24×24 SVG path, or an element of your own (an `<svg>` of another set, an
 * `<img>`), which is drawn in the box of the icon.
 */
export type IconSource = IconName | (string & {}) | ReactElement

export interface IconProps extends StyleProps, NativeProps<SVGAttributes<SVGSVGElement>, 'name'> {
  /**
   * An icon itself (`iconBolt` from `@unspoken/vessel-ui-core/icons`, or any 24×24 SVG path) or the name of a registered one
   * (`'bolt'`; hyphen names like `arrow-back` work too): `registerIcons({ bolt: iconBolt })` registers it,
   * `import '@unspoken/vessel-ui/all-icons'` the whole set. An unregistered name warns once and draws a generic glyph.
   * An element is drawn as it is, in a box of the same size.
   */
  name: IconSource
  /** Box size: a number (px) or any CSS length (`'1em'` follows the surrounding text). Default 24, or the
   * `--vsl-icon-size` token; leave it out to size the icon from CSS. */
  size?: Size
  /** Fill colour — any CSS colour or theme var (`'var(--vsl-primary)'`). Default `currentColor`. */
  color?: string
  /** The filled glyph instead of the outlined one, where the set has it (`<name>_fill`). */
  filled?: boolean
  /** Accessible name. Without it the icon is decorative (`aria-hidden`). */
  title?: string
  ref?: Ref<SVGSVGElement>
}

/** The VesselUI icon as a plain DOM <svg> — same 24×24 paths as the React Native `Icon`. */
export function Icon({ name, size, color = 'currentColor', filled, title, ...props }: IconProps) {
  const box = toCss(size)
  const { className, style, rest } = rootProps('vsl-icon', props, box ? { width: box, height: box } : undefined)
  const spoken = { role: title ? 'img' : undefined, 'aria-hidden': title ? undefined : true, 'aria-label': title }
  if (typeof name !== 'string')
    return (
      <span {...spoken} {...(rest as object)} className={className} style={{ color, ...style }}>
        {name}
      </span>
    )
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: `spoken` names it, or hides it
    <svg viewBox="0 0 24 24" {...spoken} {...rest} className={className} style={style}>
      <path d={resolveIcon(name, filled)} fill={color} />
    </svg>
  )
}
