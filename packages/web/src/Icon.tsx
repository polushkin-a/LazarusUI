'use client'
import type { Ref, SVGAttributes } from 'react'
import { resolveIcon } from '@vessel-ui/core'
import { type NativeProps, rootProps, type Size, type StyleProps, toCss } from './system'
import './Icon.css'

export interface IconProps extends StyleProps, NativeProps<SVGAttributes<SVGSVGElement>> {
  /**
   * Icon name (`'bolt'`; hyphen names like `arrow-back` work too). The root entry `@vessel-ui/web` registers the
   * whole set; with per-component imports, register what you use — `registerIcons({ bolt: iconBolt })` — or import
   * `@vessel-ui/web/all-icons`. An unregistered name warns once and draws a generic glyph.
   */
  name?: string
  /** A 24×24 SVG path to draw instead of a name: `<Icon path={iconBolt} />` bundles exactly that one icon. */
  path?: string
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
export function Icon({ name = '', path, size, color = 'currentColor', filled, title, ...props }: IconProps) {
  const d = path ?? resolveIcon(name, filled)
  const box = toCss(size)
  const { className, style, rest } = rootProps('vsl-icon', props, box ? { width: box, height: box } : undefined)
  return (
    <svg
      viewBox="0 0 24 24"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      {...rest}
      className={className}
      style={style}
    >
      <path d={d} fill={color} />
    </svg>
  )
}
