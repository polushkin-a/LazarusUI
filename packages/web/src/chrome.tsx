'use client'
// The edit / interaction chrome that wraps any tile (canon "Tile states"), DOM flavour. The React Native
// flavour lives in @lazarus-ui/native; both place their parts with the same @lazarus-ui/core geometry. Colours
// come from the theme's CSS vars (`themeCssVars` / `<ThemeVars>`), so these work in any DOM app.
// Parts: .lz-tile-ring[data-kind] · .lz-tile-edit-outline · .lz-tile-press-veil · .lz-tile-badge[data-kind][data-hot]
// · __icon · .lz-size-chip · .lz-resize-pad[data-live][data-vertical] · __bar · __dot · .lz-resize-arrow[data-grow] ·
// __icon · .lz-resize-arrows[data-vertical] · __half[data-grow][data-lead][data-off] · __icon ·
// .lz-drop-ghost[data-invalid] · .lz-ghost-chip[data-invalid] · .lz-undo-bar · __icon · __button.
import type { CSSProperties } from 'react'
import { ARROW_ICON, type Edge, padSize } from '@lazarus-ui/core'
import { Icon } from './Icon'
import { cx } from './system'
import './chrome.css'

/** Selected: 3px --primary ring outside the tile. */
export const SelectedRing = () => <div className="lz-tile-ring" data-kind="selected" />
/** Hovered (PC): 2px --outline ring outside the tile. */
export const HoverRing = () => <div className="lz-tile-ring" data-kind="hover" />
/** Keyboard focus: 3px --tertiary ring, 3px off the tile. */
export const FocusRing = () => <div className="lz-tile-ring" data-kind="focus" />
/** Edit mode, idle: a 1.5px --outline hairline 8px out (r 32). */
export const EditOutline = () => <div className="lz-tile-edit-outline" />
/** Pressed: a 6% --on wash over the tile (with the wrapper scaled to .95). */
export const PressVeil = () => <div className="lz-tile-press-veil" />

/** Remove ✕: 28px, 8px outside the top-left corner — --s3 at rest, --crit on hover (or when `hot`). */
export function RemoveBadge({
  hot,
  onPress,
  title = 'Remove',
}: {
  hot?: boolean
  onPress?: () => void
  title?: string
}) {
  return (
    <button
      type="button"
      className="lz-tile-badge"
      data-kind="remove"
      data-hot={hot || undefined}
      title={title}
      aria-label={title}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        onPress?.()
      }}
    >
      <Icon className="lz-tile-badge__icon" name="close" />
    </button>
  )
}

/** A locked tile's padlock, where its ✕ would be: it can't be moved, resized or removed until unlocked. */
export function LockBadge() {
  return (
    <div className="lz-tile-badge" data-kind="lock" title="Locked">
      <Icon className="lz-tile-badge__icon" name="lock" />
    </div>
  )
}

/** Rotate ↻: 28px, 8px outside the bottom-left corner — turns a rotatable tile a quarter (4×3 → 3×4). --s3 at
 * rest, --primary on hover; dimmed and inert (`disabled`) when the turned tile has no room. Hovering reports
 * (`onHover`) so the landing ghost can show where it ends up. */
export function RotateBadge({
  disabled,
  onPress,
  onHover,
}: {
  disabled?: boolean
  onPress?: () => void
  onHover?: (on: boolean) => void
}) {
  const title = disabled ? 'No room to rotate' : 'Rotate'
  return (
    <button
      type="button"
      className="lz-tile-badge"
      data-kind="rotate"
      aria-disabled={disabled || undefined}
      title={title}
      aria-label={title}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        if (!disabled) onPress?.()
      }}
      onMouseEnter={() => !disabled && onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
    >
      <Icon className="lz-tile-badge__icon" name="rotate_right" />
    </button>
  )
}

/** The footprint chip on a selected tile: top-right, --primary, mono 12/700 ("2×1"). */
export function SizeChip({ label }: { label: string }) {
  return <div className="lz-size-chip">{label}</div>
}

/** A resize pad: --primary when the edge has an allowed size (`live`), --s3 when not. Place it at `padPos`. */
export function ResizePad({ edge, live, scale = 1 }: { edge: Edge; live: boolean; scale?: number }) {
  const { short, long } = padSize(scale)
  const vars = { '--_short': `${short}px`, '--_long': `${long}px` } as CSSProperties
  return (
    <div
      className="lz-resize-pad"
      data-live={live || undefined}
      data-vertical={edge === 'e' || edge === 'w' || undefined}
      style={vars}
    >
      <div className="lz-resize-pad__bar">
        <span className="lz-resize-pad__dot" />
        <span className="lz-resize-pad__dot" />
        <span className="lz-resize-pad__dot" />
      </div>
    </div>
  )
}

/** A resize arrow: grow = --primary, shrink = --s3 with a --primary glyph. Place it at `arrowPos`. */
export function ResizeArrow({ edge, grow }: { edge: Edge; grow: boolean }) {
  return (
    <div className="lz-resize-arrow" data-grow={grow || undefined}>
      <Icon className="lz-resize-arrow__icon" name={ARROW_ICON[edge][grow ? 'grow' : 'shrink']} />
    </div>
  )
}

/**
 * The PC's arrows for one edge as ONE pill straddling it (place at core `arrowPairPos`): the shrink half inside
 * the tile (--s3, --primary glyph), the grow half outside (--primary), touching — so the pointer crosses from one
 * to the other without ever leaving the tile. A half that can't step (`null`) stays, dimmed and inert, keeping the
 * pill whole. Each half reports hover (the landing ghost) and click.
 */
export function ResizeArrowPair({
  edge,
  vertical,
  outsideFirst,
  canGrow,
  canShrink,
  onHover,
  onPick,
}: {
  edge: Edge
  vertical: boolean
  outsideFirst: boolean
  canGrow: boolean
  canShrink: boolean
  onHover: (grow: boolean | null) => void
  onPick: (grow: boolean) => void
}) {
  const half = (grow: boolean) => {
    const on = grow ? canGrow : canShrink
    return (
      <div
        key={String(grow)}
        className="lz-resize-arrows__half"
        data-grow={grow || undefined}
        // The pill's two ends are round; the halves meet on a straight seam.
        data-lead={grow === outsideFirst || undefined}
        data-off={on ? undefined : ''}
        title={on ? (grow ? 'Grow one cell' : 'Shrink one cell') : undefined}
        onMouseEnter={() => on && onHover(grow)}
        onMouseLeave={() => onHover(null)}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          if (on) onPick(grow)
        }}
      >
        <Icon className="lz-resize-arrows__icon" name={ARROW_ICON[edge][grow ? 'grow' : 'shrink']} />
      </div>
    )
  }
  return (
    <div className="lz-resize-arrows" data-vertical={vertical || undefined}>
      {outsideFirst ? [half(true), half(false)] : [half(false), half(true)]}
    </div>
  )
}

/** The landing ghost: --ok-c + --ok ring with the size chip bottom-right, or --crit-c "No room". */
export function DropGhost({
  width,
  height,
  ok,
  label,
  className,
  style,
}: {
  width?: number
  height?: number
  ok: boolean
  label?: string
  className?: string
  style?: CSSProperties
}) {
  const vars = {
    '--_w': width == null ? undefined : `${width}px`,
    '--_h': height == null ? undefined : `${height}px`,
    ...style,
  } as CSSProperties
  return (
    <div className={cx('lz-drop-ghost', className)} data-invalid={ok ? undefined : ''} style={vars}>
      {label ? <GhostChip ok={ok} label={label} /> : null}
    </div>
  )
}

export function GhostChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="lz-ghost-chip" data-invalid={ok ? undefined : ''}>
      {label}
    </span>
  )
}

/** "<Tile> removed · Undo" — the bar that stays `UNDO_MS` after a tile is removed (canon: --s3, r24, 48 tall). */
export function UndoBar({ label, onUndo }: { label: string; onUndo: () => void }) {
  return (
    <div className="lz-undo-bar">
      <Icon className="lz-undo-bar__icon" name="delete" />
      {label}
      <button type="button" className="lz-undo-bar__button" onClick={onUndo}>
        Undo
      </button>
    </div>
  )
}
