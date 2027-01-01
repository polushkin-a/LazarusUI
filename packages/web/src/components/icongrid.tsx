'use client'
// IconGrid: square cells, rest r12 → selected r14 (--vsl-pc +
// 2px --vsl-primary ring). Tokens: --vsl-icon-grid-columns 6 · --vsl-icon-grid-gap 8 · --vsl-icon-grid-glyph 22 ·
// --vsl-icon-cell-radius 12 · --vsl-icon-cell-radius-selected 14. Parts: .vsl-icon-grid · __cell[data-selected] ·
// __icon · __image · __upload. A radio group: one tab stop; ←/→ (mirrored in RTL) step a cell, ↑/↓ a row, Home / End.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import type { HTMLAttributes, Ref } from 'react'
import { useRovingKeys } from '../a11y'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, type Size, type StyleProps, toCss } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './icongrid.css'

export interface IconGridImage {
  src: string
  title: string
  selected: boolean
  onSelect: () => void
}

/** An icon to pick: a registered name, with words for it in the language of the app. */
export interface IconGridOption {
  name: string
  /** The cell's tooltip and accessible name. */
  label: string
}

export interface IconGridProps
  extends StyleProps,
    ControlFrameProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  /** Registered icons. The name is the cell's value; its tooltip and accessible name too, unless a `label` is given. */
  icons: (string | IconGridOption)[]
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
  disabled?: boolean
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
  icons: given,
  value: valueProp,
  defaultValue = '',
  onChange,
  name,
  onUpload,
  disabledIcons,
  disabled,
  image,
  columns,
  iconSize,
  labels: own,
  ...props
}: IconGridProps) {
  const labels = useLabels('iconGrid', own)
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  const icons = given.map((i) => (typeof i === 'string' ? i : i.name))
  const labelOf = new Map(given.map((i) => (typeof i === 'string' ? [i, i] : [i.name, i.label])))
  const [allOff, probe] = useDisabled(disabled)
  const onKey = useRovingKeys({ items: '[role="radio"]', select: true, grid: true })
  const off = (n: string) => allOff || !!disabledIcons?.includes(n)
  // One choice in the group: a selected image cell outranks the value, so no glyph shows as checked beside it.
  const picked = image?.selected ? undefined : value
  // The tab stop: the selected cell (the image's own flag, or the value), else the first enabled one.
  const stop = image?.selected
    ? 'image'
    : (icons.find((n) => n === value && !off(n)) ?? (image ? 'image' : icons.find((n) => !off(n))))
  const vars: CSSVars = { '--vsl-icon-grid-columns': columns, '--vsl-icon-grid-glyph': toCss(iconSize) }
  return (
    <ControlFrame name="vsl-icon-grid" vars={vars} props={props}>
      {({ className, style, rest, a11y }) => (
        <div
          role="radiogroup"
          aria-disabled={allOff || undefined}
          aria-required={props.required || undefined}
          aria-invalid={props.error ? true : undefined}
          {...a11y}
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
              disabled={allOff}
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
                aria-label={labelOf.get(n)}
                tabIndex={stop === n ? 0 : -1}
                data-selected={sel || undefined}
                disabled={off(n)}
                onClick={() => sel || setValue(n)}
                title={labelOf.get(n)}
              >
                <Icon className="vsl-icon-grid__icon" name={n} filled={sel} />
              </button>
            )
          })}
          {onUpload && (
            <button
              type="button"
              className="vsl-icon-grid__upload"
              disabled={allOff}
              onClick={onUpload}
              title={labels.upload}
              aria-label={labels.upload}
            >
              <Icon className="vsl-icon-grid__icon" name="add_photo_alternate" />
            </button>
          )}
          <FormValue name={name} value={picked || undefined} disabled={allOff} probe={probe} onReset={reset} />
          {props.required && <RequiredCheck on={!!picked || !!image?.selected} disabled={allOff} />}
        </div>
      )}
    </ControlFrame>
  )
}
