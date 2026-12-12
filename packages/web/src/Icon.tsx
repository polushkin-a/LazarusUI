import type { Ref, SVGAttributes } from 'react'
import { ICON_FALLBACK, ICON_PATHS } from '@lazarus-ui/core'
import { type NativeProps, rootProps, type Size, type StyleProps, toCss } from './system'

export interface IconProps extends StyleProps, NativeProps<SVGAttributes<SVGSVGElement>> {
  /** Icon name from the Lazarus UI set (`ICON_PATHS`); hyphen names (arrow-back) work too. Unknown → a generic glyph. */
  name: string
  /** Box size: a number (px) or any CSS length (`'1em'` follows the surrounding text). Default 24. */
  size?: Size
  /** Fill colour — any CSS colour or theme var (`'var(--primary)'`). Default `currentColor`. */
  color?: string
  /** Accessible name. Without it the icon is decorative (`aria-hidden`). */
  title?: string
  ref?: Ref<SVGSVGElement>
}

/** The Lazarus UI icon as a plain DOM <svg> — same 24×24 paths as the React Native `Icon`. */
export function Icon({ name, size = 24, color = 'currentColor', title, ...props }: IconProps) {
  const d = ICON_PATHS[name.replace(/-/g, '_')] ?? ICON_PATHS[ICON_FALLBACK]
  const box = toCss(size)
  const { className, style, rest } = rootProps('lz-Icon', props, {
    flexShrink: 0,
    display: 'block',
    width: box,
    height: box,
  })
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
