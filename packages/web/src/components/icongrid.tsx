// v2 IconGrid (canon: Tile Settings isIcons / Ref - Components §10): square cells, rest r12 → selected r14 (--pc +
// 2px --primary ring). Tokens: --lz-icon-grid-columns 6 · --lz-icon-grid-gap 8 · --lz-icon-cell-radius 12.
import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, rtok, sc, type Size, type StyleProps, tok } from '../system'

// ── IconGrid (isIcons §10): 44px cells; rest r12 → selected r14 (--pc + 2px --primary ring). ──
const IconGridWrap = styled.div`
  display: grid;
  grid-template-columns: repeat(var(--lz-icon-grid-columns, 6), minmax(0, 1fr));
  gap: ${tok('icon-grid-gap', 8)};
`
const IconCell = styled.button<{ $sel: boolean }>`
  aspect-ratio: 1;
  border: none;
  border-radius: ${(p) => (p.$sel ? rtok('icon-cell-radius-selected', 14) : rtok('icon-cell-radius', 12))};
  background: ${(p) => (p.$sel ? 'var(--pc)' : 'var(--s2)')};
  box-shadow: ${(p) => (p.$sel ? 'inset 0 0 0 2px var(--primary)' : 'none')};
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on)')};
  display: grid;
  place-items: center;
  cursor: pointer;
  transition:
    border-radius 0.23s var(--sp-fast, ease),
    background-color 0.15s var(--fx, ease);
  &:hover:not(:disabled) {
    filter: brightness(1.1);
  }
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--s1), 0 0 0 4px var(--primary);
  }
  &:disabled {
    opacity: 0.4;
    color: var(--on-var);
    cursor: default;
  }
`
// A dashed trailing cell for adding a custom image/emoji, per canon §10.
const UploadCell = styled.button`
  aspect-ratio: 1;
  border: 1.5px dashed var(--outline);
  border-radius: ${rtok('icon-cell-radius', 12)};
  background: transparent;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    border-color: var(--primary);
    color: var(--on);
  }
`
export interface IconGridImage {
  src: string
  title: string
  selected: boolean
  onPick: () => void
}

export interface IconGridProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  icons: string[]
  value: string
  onPick: (n: string) => void
  /** Adds a dashed trailing "upload" cell. */
  onUpload?: () => void
  disabledIcons?: string[]
  /** A leading image cell (e.g. the app's own icon), selected on its own flag. */
  image?: IconGridImage
  /** Cells per row (default 6). */
  columns?: number
  /** Glyph size (px or CSS). Default 22. */
  glyph?: Size
  /** Accessible name / tooltip of the upload cell. */
  uploadLabel?: string
  ref?: Ref<HTMLDivElement>
}

export function IconGrid({
  icons,
  value,
  onPick,
  onUpload,
  disabledIcons,
  image,
  columns,
  glyph = sc(22),
  uploadLabel = 'Custom image or emoji',
  ...props
}: IconGridProps) {
  const { className, style, rest } = rootProps(
    'lz-IconGrid',
    props,
    columns ? ({ '--lz-icon-grid-columns': columns } as CSSProperties) : undefined,
  )
  return (
    <IconGridWrap role="radiogroup" {...rest} className={className} style={style}>
      {image && (
        <IconCell
          type="button"
          role="radio"
          aria-checked={image.selected}
          aria-label={image.title}
          $sel={image.selected}
          onClick={image.onPick}
          title={image.title}
        >
          <img
            src={image.src}
            alt=""
            style={{ width: sc(26), height: sc(26), objectFit: 'contain', borderRadius: sc(6) }}
          />
        </IconCell>
      )}
      {icons.map((n) => {
        const sel = n === value
        const dis = disabledIcons?.includes(n)
        return (
          <IconCell
            key={n}
            type="button"
            role="radio"
            aria-checked={sel}
            aria-label={n}
            $sel={sel}
            disabled={dis}
            onClick={() => onPick(n)}
            title={n}
          >
            <Icon name={n} size={glyph} color={sel ? 'var(--on-pc)' : dis ? 'var(--on-var)' : 'var(--on)'} />
          </IconCell>
        )
      })}
      {onUpload && (
        <UploadCell type="button" onClick={onUpload} title={uploadLabel} aria-label={uploadLabel}>
          <Icon name="add_photo_alternate" size={glyph} color="currentColor" />
        </UploadCell>
      )}
    </IconGridWrap>
  )
}
