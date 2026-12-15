'use client'
// v2 IconGrid (canon: Tile Settings isIcons / Ref - Components §10): square cells, rest r12 → selected r14 (--pc +
// 2px --primary ring). Tokens: --lz-icon-grid-columns 6 · --lz-icon-grid-gap 8 · --lz-icon-grid-glyph 22 ·
// --lz-icon-cell-radius 12 · --lz-icon-cell-radius-selected 14. Parts: .lz-icon-grid · __cell[data-selected] · __icon ·
// __image · __upload. A radio group: one tab stop; ←/→ (mirrored in RTL) step a cell, ↑/↓ a row, Home / End.
import type { HTMLAttributes, Ref } from 'react'
import { FormValue, useRovingKeys } from '../a11y'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, toCss, useControlled } from '../system'
import './icongrid.css'

export interface IconGridImage {
  src: string
  title: string
  selected: boolean
  onSelect: () => void
}

export interface IconGridProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  icons: string[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled grid. */
  value?: string
  defaultValue?: string
  /** Fires with the picked icon's name. */
  onChange?: (n: string) => void
  /** Submits the picked icon with a `<form>` under this name. */
  name?: string
  /** Adds a dashed trailing "upload" cell. */
  onUpload?: () => void
  disabledIcons?: string[]
  /** A leading image cell (e.g. the app's own icon), selected on its own flag. */
  image?: IconGridImage
  /** Cells per row (default 6). */
  columns?: number
  /** Glyph size (px or CSS). Default 22 (scaled), or the `--lz-icon-grid-glyph` token. */
  glyph?: Size
  /** Accessible name / tooltip of the upload cell. */
  uploadLabel?: string
  ref?: Ref<HTMLDivElement>
}

export function IconGrid({
  icons,
  value: valueProp,
  defaultValue = '',
  onChange,
  name,
  onUpload,
  disabledIcons,
  image,
  columns,
  glyph,
  uploadLabel = 'Custom image or emoji',
  ...props
}: IconGridProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const onKey = useRovingKeys({ items: '[role="radio"]', select: true, grid: true })
  const off = (n: string) => !!disabledIcons?.includes(n)
  // One choice in the group: a selected image cell outranks the value, so no glyph shows as checked beside it.
  const picked = image?.selected ? undefined : value
  // The tab stop: the selected cell (the image's own flag, or the value), else the first enabled one.
  const stop = image?.selected
    ? 'image'
    : (icons.find((n) => n === value && !off(n)) ?? (image ? 'image' : icons.find((n) => !off(n))))
  const vars: CSSVars = { '--lz-icon-grid-columns': columns, '--lz-icon-grid-glyph': toCss(glyph) }
  const { className, style, rest } = rootProps('lz-icon-grid', props, vars)
  return (
    <div
      role="radiogroup"
      {...rest}
      className={className}
      style={style}
      // The caller's keys run too (preventDefault keeps the arrows from moving).
      onKeyDown={(e) => {
        rest.onKeyDown?.(e)
        if (!e.defaultPrevented) onKey(e)
      }}
    >
      {image && (
        // biome-ignore lint/a11y/useSemanticElements: the ARIA radio-group pattern — styled buttons, not native radios
        <button
          type="button"
          role="radio"
          className="lz-icon-grid__cell"
          aria-checked={image.selected}
          aria-label={image.title}
          tabIndex={stop === 'image' ? 0 : -1}
          data-selected={image.selected || undefined}
          onClick={image.onSelect}
          title={image.title}
        >
          <img className="lz-icon-grid__image" src={image.src} alt="" />
        </button>
      )}
      {icons.map((n) => {
        const sel = n === picked
        return (
          // biome-ignore lint/a11y/useSemanticElements: the ARIA radio-group pattern — styled buttons, not native radios
          <button
            key={n}
            type="button"
            role="radio"
            className="lz-icon-grid__cell"
            aria-checked={sel}
            aria-label={n}
            tabIndex={stop === n ? 0 : -1}
            data-selected={sel || undefined}
            disabled={off(n)}
            onClick={() => setValue(n)}
            title={n}
          >
            <Icon className="lz-icon-grid__icon" name={n} />
          </button>
        )
      })}
      {onUpload && (
        <button
          type="button"
          className="lz-icon-grid__upload"
          onClick={onUpload}
          title={uploadLabel}
          aria-label={uploadLabel}
        >
          <Icon className="lz-icon-grid__icon" name="add_photo_alternate" />
        </button>
      )}
      <FormValue name={name} value={picked || undefined} />
    </div>
  )
}
