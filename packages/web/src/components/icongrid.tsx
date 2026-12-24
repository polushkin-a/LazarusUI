'use client'
// IconGrid: square cells, rest r12 → selected r14 (--vsl-pc +
// 2px --vsl-primary ring). Tokens: --vsl-icon-grid-columns 6 · --vsl-icon-grid-gap 8 · --vsl-icon-grid-glyph 22 ·
// --vsl-icon-cell-radius 12 · --vsl-icon-cell-radius-selected 14. Parts: .vsl-icon-grid · __cell[data-selected] ·
// __icon · __image · __upload. A radio group: one tab stop; ←/→ (mirrored in RTL) step a cell, ↑/↓ a row, Home / End.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import type { HTMLAttributes, Ref } from 'react'
import { useRovingKeys } from '../a11y'
import { FormValue } from '../form'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, toCss } from '../system'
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
  /** Names of registered icons: a name is also the cell's value, tooltip and accessible name. */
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
  /** Glyph size (px or CSS). Default 22 (scaled), or the `--vsl-icon-grid-glyph` token. */
  iconSize?: Size
  /** `upload` names the upload cell. */
  labels?: LabelsOf<'iconGrid'>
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
  iconSize,
  labels: own,
  ...props
}: IconGridProps) {
  const labels = useLabels('iconGrid', own)
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const onKey = useRovingKeys({ items: '[role="radio"]', select: true, grid: true })
  const off = (n: string) => !!disabledIcons?.includes(n)
  // One choice in the group: a selected image cell outranks the value, so no glyph shows as checked beside it.
  const picked = image?.selected ? undefined : value
  // The tab stop: the selected cell (the image's own flag, or the value), else the first enabled one.
  const stop = image?.selected
    ? 'image'
    : (icons.find((n) => n === value && !off(n)) ?? (image ? 'image' : icons.find((n) => !off(n))))
  const vars: CSSVars = { '--vsl-icon-grid-columns': columns, '--vsl-icon-grid-glyph': toCss(iconSize) }
  const { className, style, rest } = rootProps('vsl-icon-grid', props, vars)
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
          className="vsl-icon-grid__cell"
          aria-checked={image.selected}
          aria-label={image.title}
          tabIndex={stop === 'image' ? 0 : -1}
          data-selected={image.selected || undefined}
          onClick={image.onSelect}
          title={image.title}
        >
          <img className="vsl-icon-grid__image" src={image.src} alt="" />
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
            className="vsl-icon-grid__cell"
            aria-checked={sel}
            aria-label={n}
            tabIndex={stop === n ? 0 : -1}
            data-selected={sel || undefined}
            disabled={off(n)}
            onClick={() => setValue(n)}
            title={n}
          >
            <Icon className="vsl-icon-grid__icon" name={n} filled={sel} />
          </button>
        )
      })}
      {onUpload && (
        <button
          type="button"
          className="vsl-icon-grid__upload"
          onClick={onUpload}
          title={labels.upload}
          aria-label={labels.upload}
        >
          <Icon className="vsl-icon-grid__icon" name="add_photo_alternate" />
        </button>
      )}
      <FormValue name={name} value={picked || undefined} onReset={reset} />
    </div>
  )
}
