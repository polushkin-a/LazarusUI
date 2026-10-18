import type { CSSProperties } from 'react'
import { ICON_FALLBACK, ICON_PATHS } from '@lazarus-ui/core'

export interface IconProps {
  /** Icon name from the Lazarus set (`ICON_PATHS`); hyphen names (arrow-back) work too. Unknown → a generic glyph. */
  name: string
  size?: number
  color?: string
  style?: CSSProperties
  className?: string
}

/** The Lazarus icon as a plain DOM <svg> — same 24×24 paths as the React Native `Icon`. */
export function Icon({ name, size = 24, color = 'currentColor', style, className }: IconProps) {
  const d = ICON_PATHS[name.replace(/-/g, '_')] ?? ICON_PATHS[ICON_FALLBACK]
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{ flexShrink: 0, display: 'block', ...style }}
      className={className}
      aria-hidden="true"
    >
      <path d={d} fill={color} />
    </svg>
  )
}
