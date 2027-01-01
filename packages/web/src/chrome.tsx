'use client'
// The edit / interaction chrome that wraps any tile, DOM flavour. The React Native
// flavour lives in @unspoken/vessel-ui-native; both place their parts with the same @unspoken/vessel-ui-core geometry. Colours
// come from the theme's CSS vars (`themeCssVars` / `<ThemeVars>`), so these work in any DOM app.
// Parts: .vsl-tile-ring[data-kind] · .vsl-tile-edit-outline · .vsl-tile-press-veil ·
// .vsl-tile-badge[data-kind][data-hot] · __icon · .vsl-size-chip · .vsl-resize-pad[data-live][data-vertical] · __bar ·
// __dot · .vsl-resize-arrow[data-grow] · __icon · .vsl-resize-arrows[data-vertical] ·
// __half[data-grow][data-lead][data-off] · __icon · .vsl-drop-ghost[data-invalid] · .vsl-ghost-chip[data-invalid] ·
// .vsl-undo-bar · __icon · __button.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import type { CSSProperties, ReactNode } from 'react'
import { ARROW_ICON, type Edge, padSize } from '@unspoken/vessel-ui-core'
import { Icon } from './Icon'
import { type CSSVars, cx } from './system'
import './chrome.css'

/** Selected: 3px --vsl-primary ring outside the tile. */
export const SelectedRing = () => <div className="vsl-tile-ring" data-kind="selected" />
/** Hovered (mouse): 2px --vsl-outline ring outside the tile. */
export const HoverRing = () => <div className="vsl-tile-ring" data-kind="hover" />
/** Keyboard focus: 3px --vsl-tertiary ring, 3px off the tile. */
export const FocusRing = () => <div className="vsl-tile-ring" data-kind="focus" />
/** Edit mode, idle: a 1.5px --vsl-outline hairline 8px out (r 32). */
export const EditOutline = () => <div className="vsl-tile-edit-outline" />
/** Pressed: a 6% --vsl-on wash over the tile (with the wrapper scaled to .95). */
export const PressVeil = () => <div className="vsl-tile-press-veil" />

/** The 28px round button the corner badges share. It keeps its press from starting a tile drag; hovering or focusing
 * it reports (`onHover`) so the landing ghost can preview the result. */
function TileBadge({
  kind,
  icon,
  label,
  hot,
  disabled,
  onPress,
  onHover,
}: {
  kind: string
  icon: string
  label: string
  hot?: boolean
  disabled?: boolean
  onPress?: () => void
  onHover?: (on: boolean) => void
}) {
  const hover = (on: boolean) => () => !disabled && onHover?.(on)
  return (
    <button
      type="button"
      className="vsl-tile-badge"
      data-kind={kind}
      data-hot={hot || undefined}
      // aria-disabled, not disabled: the badge keeps its tooltip and stays reachable to explain why it's off.
      aria-disabled={disabled || undefined}
      title={label}
      aria-label={label}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        if (!disabled) onPress?.()
      }}
      onPointerOver={hover(true)} // not enter: see ResizeArrowPair
      onPointerLeave={hover(false)}
      onFocus={hover(true)}
      onBlur={hover(false)}
    >
      <Icon className="vsl-tile-badge__icon" name={icon} filled />
    </button>
  )
}

/** Remove ✕: 28px, 8px outside the top-left corner — --vsl-s3 at rest, --vsl-crit on hover (or when `hot`). */
export function RemoveBadge({ hot, onPress, title }: { hot?: boolean; onPress?: () => void; title?: string }) {
  const labels = useLabels('grid')
  return <TileBadge kind="remove" icon="close" label={title ?? labels.remove} hot={hot} onPress={onPress} />
}

/** A locked tile's padlock, where its ✕ would be: it can't be moved, resized or removed until unlocked. */
export function LockBadge({ title: own }: { title?: string }) {
  const labels = useLabels('grid')
  const title = own ?? labels.locked
  return (
    <div className="vsl-tile-badge" data-kind="lock" title={title} role="img" aria-label={title}>
      <Icon className="vsl-tile-badge__icon" name="lock" filled />
    </div>
  )
}

/** Rotate ↻: 28px, 8px outside the bottom-left corner — turns a rotatable tile a quarter (4×3 → 3×4). --vsl-s3 at
 * rest, --vsl-primary on hover; dimmed and inert (`disabled`) when the turned tile has no room. Hovering or focusing
 * reports (`onHover`) so the landing ghost can show where it ends up. */
export function RotateBadge({
  disabled,
  onPress,
  onHover,
  labels: own,
}: {
  disabled?: boolean
  onPress?: () => void
  onHover?: (on: boolean) => void
  /** `rotate`, and `noRoomToRotate` when `disabled`. */
  labels?: LabelsOf<'grid'>
}) {
  const labels = useLabels('grid', own)
  const label = disabled ? labels.noRoomToRotate : labels.rotate
  return (
    <TileBadge
      kind="rotate"
      icon="rotate_right"
      label={label}
      disabled={disabled}
      onPress={onPress}
      onHover={onHover}
    />
  )
}

/** The footprint chip on a selected tile: top-right, --vsl-primary, mono 12/700 ("2×1"). */
export function SizeChip({ label }: { label: string }) {
  return <div className="vsl-size-chip">{label}</div>
}

/** A resize pad: --vsl-primary when the edge has an allowed size (`live`), --vsl-s3 when not. Place it at `padPos`. */
export function ResizePad({ edge, live, scale = 1 }: { edge: Edge; live: boolean; scale?: number }) {
  const { short, long } = padSize(scale)
  const vars: CSSVars = { '--_short': `${short}px`, '--_long': `${long}px` }
  return (
    <div
      className="vsl-resize-pad"
      data-live={live || undefined}
      data-vertical={edge === 'e' || edge === 'w' || undefined}
      style={vars}
    >
      <div className="vsl-resize-pad__bar">
        <span className="vsl-resize-pad__dot" />
        <span className="vsl-resize-pad__dot" />
        <span className="vsl-resize-pad__dot" />
      </div>
    </div>
  )
}

/** A resize arrow: grow = --vsl-primary, shrink = --vsl-s3 with a --vsl-primary glyph. Place it at `arrowPos`. */
export function ResizeArrow({ edge, grow }: { edge: Edge; grow: boolean }) {
  return (
    <div className="vsl-resize-arrow" data-grow={grow || undefined}>
      <Icon className="vsl-resize-arrow__icon" name={ARROW_ICON[edge][grow ? 'grow' : 'shrink']} />
    </div>
  )
}

/**
 * The mouse arrows for one edge as ONE pill straddling it (place at core `arrowPairPos`): the shrink half inside
 * the tile (--vsl-s3, --vsl-primary glyph), the grow half outside (--vsl-primary), touching — so the pointer crosses
 * from one to the other without ever leaving the tile. A half that can't step stays, dimmed and inert, keeping the pill
 * whole. Each half is a button that reports hover / focus (the landing ghost) and press.
 */
export function ResizeArrowPair({
  edge,
  vertical,
  outsideFirst,
  canGrow,
  canShrink,
  onHover,
  onPick,
  labels: own,
}: {
  edge: Edge
  vertical: boolean
  outsideFirst: boolean
  canGrow: boolean
  canShrink: boolean
  onHover: (grow: boolean | null) => void
  onPick: (grow: boolean) => void
  /** `grow` and `shrink`. */
  labels?: LabelsOf<'grid'>
}) {
  const labels = useLabels('grid', own)
  const half = (grow: boolean) => {
    const on = grow ? canGrow : canShrink
    const label = grow ? labels.grow : labels.shrink
    return (
      <button
        type="button"
        key={String(grow)}
        className="vsl-resize-arrows__half"
        data-grow={grow || undefined}
        // The pill's two ends are round; the halves meet on a straight seam.
        data-lead={grow === outsideFirst || undefined}
        data-off={on ? undefined : ''}
        disabled={!on}
        title={label}
        aria-label={label}
        // Not enter: the pill opens under the mouse in place of the pad, and React misses the enter that comes with an
        // element taken out.
        onPointerOver={() => on && onHover(grow)}
        onPointerLeave={() => onHover(null)}
        onFocus={() => on && onHover(grow)}
        onBlur={() => onHover(null)}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          onPick(grow)
        }}
      >
        <Icon className="vsl-resize-arrows__icon" name={ARROW_ICON[edge][grow ? 'grow' : 'shrink']} />
      </button>
    )
  }
  return (
    <div className="vsl-resize-arrows" data-vertical={vertical || undefined}>
      {outsideFirst ? [half(true), half(false)] : [half(false), half(true)]}
    </div>
  )
}

/** The landing ghost: --vsl-ok-c + --vsl-ok ring with the size chip bottom-right, or --vsl-crit-c "No room". */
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
  const vars: CSSVars = {
    '--_w': width == null ? undefined : `${width}px`,
    '--_h': height == null ? undefined : `${height}px`,
    ...style,
  }
  return (
    <div className={cx('vsl-drop-ghost', className)} data-invalid={ok ? undefined : ''} style={vars}>
      {label ? <GhostChip ok={ok} label={label} /> : null}
    </div>
  )
}

export function GhostChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="vsl-ghost-chip" data-invalid={ok ? undefined : ''}>
      {label}
    </span>
  )
}

/** "<Tile> removed · Undo" — the bar that stays `UNDO_MS` after a tile is removed (--vsl-s3, r24, 48 tall).
 * A status region, so a screen reader hears what was removed and that it can be undone. */
export function UndoBar({
  label,
  onUndo,
  labels: own,
}: {
  label: ReactNode
  onUndo: () => void
  /** `undo`. */
  labels?: LabelsOf<'grid'>
}) {
  const labels = useLabels('grid', own)
  return (
    <div className="vsl-undo-bar" role="status">
      <Icon className="vsl-undo-bar__icon" name="delete" />
      {label}
      <button type="button" className="vsl-undo-bar__button" onClick={onUndo}>
        {labels.undo}
      </button>
    </div>
  )
}
