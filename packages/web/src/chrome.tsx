// The edit / interaction chrome that wraps any tile (canon "Tile states"), DOM flavour. The React Native
// flavour lives in @lazarus-ui/native; both place their parts with the same @lazarus-ui/core geometry. Colours
// come from the theme's CSS vars (`themeCssVars` / `<ThemeVars>`), so these work in any DOM app.
import { type CSSProperties, useState } from 'react'
import { ARROW_ICON, type Edge, padSize } from '@lazarus-ui/core'
import { Icon } from './Icon'

const ABS: CSSProperties = { position: 'absolute' }
const ring = (color: string, width: number, gap = 0): CSSProperties => ({
  ...ABS,
  inset: -(gap + width),
  borderRadius: 24 + gap + width,
  border: `${width}px solid ${color}`,
  pointerEvents: 'none',
})

/** Selected: 3px --primary ring outside the tile. */
export const SelectedRing = () => <div style={ring('var(--primary)', 3)} />
/** Hovered (PC): 2px --outline ring outside the tile. */
export const HoverRing = () => <div style={ring('var(--outline)', 2)} />
/** Keyboard focus: 3px --tertiary ring, 3px off the tile. */
export const FocusRing = () => <div style={ring('var(--tertiary)', 3, 3)} />
/** Edit mode, idle: a 1.5px --outline hairline 8px out (r 32). */
export const EditOutline = () => (
  <div style={{ ...ABS, inset: -8, borderRadius: 32, border: '1.5px solid var(--outline)', pointerEvents: 'none' }} />
)
/** Pressed: a 6% --on wash over the tile (with the wrapper scaled to .95). */
export const PressVeil = () => (
  <div style={{ ...ABS, inset: 0, borderRadius: 24, background: 'var(--on)', opacity: 0.06, pointerEvents: 'none' }} />
)

const halo = (size: number): CSSProperties => ({
  width: size,
  height: size,
  borderRadius: size / 2,
  boxShadow: '0 0 0 2px var(--bg)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
})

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
  const [hover, setHover] = useState(false)
  const red = hot || hover
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        onPress?.()
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...ABS,
        ...halo(28),
        left: -8,
        top: -8,
        zIndex: 6,
        border: 'none',
        padding: 0,
        cursor: 'pointer',
        background: red ? 'var(--crit)' : 'var(--s3)',
        transition: 'background .12s',
      }}
    >
      <Icon name="close" size={16} color={red ? 'var(--on-status)' : 'var(--on)'} />
    </button>
  )
}

/** A locked tile's padlock, where its ✕ would be: it can't be moved, resized or removed until unlocked. */
export function LockBadge() {
  return (
    <div
      title="Locked"
      style={{ ...ABS, ...halo(28), left: -8, top: -8, zIndex: 6, background: 'var(--s3)', pointerEvents: 'none' }}
    >
      <Icon name="lock" size={14} color="var(--on-var)" />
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
  const [hover, setHover] = useState(false)
  const hot = hover && !disabled
  return (
    <button
      type="button"
      title={disabled ? 'No room to rotate' : 'Rotate'}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        if (!disabled) onPress?.()
      }}
      onMouseEnter={() => {
        setHover(true)
        if (!disabled) onHover?.(true)
      }}
      onMouseLeave={() => {
        setHover(false)
        onHover?.(false)
      }}
      style={{
        ...ABS,
        ...halo(28),
        left: -8,
        bottom: -8,
        zIndex: 6,
        border: 'none',
        padding: 0,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        background: hot ? 'var(--primary)' : 'var(--s3)',
        transition: 'background .12s',
      }}
    >
      <Icon name="rotate_right" size={16} color={hot ? 'var(--on-primary)' : 'var(--on)'} />
    </button>
  )
}

/** The footprint chip on a selected tile: top-right, --primary, mono 12/700 ("2×1"). */
export function SizeChip({ label }: { label: string }) {
  return (
    <div
      style={{
        ...ABS,
        right: -8,
        top: -8,
        zIndex: 5,
        height: 28,
        padding: '0 10px',
        borderRadius: 14,
        background: 'var(--primary)',
        color: 'var(--on-primary)',
        boxShadow: '0 0 0 2px var(--bg)',
        font: '700 12px var(--font-mono)',
        display: 'flex',
        alignItems: 'center',
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </div>
  )
}

/** A resize pad: --primary when the edge has an allowed size (`live`), --s3 when not. Place it at `padPos`. */
export function ResizePad({ edge, live, scale = 1 }: { edge: Edge; live: boolean; scale?: number }) {
  const vertical = edge === 'e' || edge === 'w'
  const { short, long } = padSize(scale)
  const dot: CSSProperties = {
    width: 3,
    height: 3,
    borderRadius: 2,
    background: live ? 'var(--on-primary)' : 'var(--on-var)',
  }
  return (
    <div style={{ padding: 3, borderRadius: 10, background: 'var(--bg)', boxShadow: '0 2px 8px rgba(0,0,0,.35)' }}>
      <div
        style={{
          width: vertical ? short : long,
          height: vertical ? long : short,
          borderRadius: short / 2,
          background: live ? 'var(--primary)' : 'var(--s3)',
          display: 'flex',
          flexDirection: vertical ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
        }}
      >
        <span style={dot} />
        <span style={dot} />
        <span style={dot} />
      </div>
    </div>
  )
}

/** A resize arrow: grow = --primary, shrink = --s3 with a --primary glyph. Place it at `arrowPos`. */
export function ResizeArrow({ edge, grow }: { edge: Edge; grow: boolean }) {
  return (
    <div style={{ ...halo(24), background: grow ? 'var(--primary)' : 'var(--s3)' }}>
      <Icon
        name={ARROW_ICON[edge][grow ? 'grow' : 'shrink']}
        size={15}
        color={grow ? 'var(--on-primary)' : 'var(--primary)'}
      />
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
  const [hot, setHot] = useState<boolean | null>(null)
  const half = (grow: boolean) => {
    const on = grow ? canGrow : canShrink
    // The pill's two ends are round; the halves meet on a straight seam.
    const lead = grow === outsideFirst
    const r = vertical ? (lead ? '12px 12px 0 0' : '0 0 12px 12px') : lead ? '12px 0 0 12px' : '0 12px 12px 0'
    return (
      <div
        key={String(grow)}
        title={on ? (grow ? 'Grow one cell' : 'Shrink one cell') : undefined}
        onMouseEnter={() => {
          if (!on) return
          setHot(grow)
          onHover(grow)
        }}
        onMouseLeave={() => {
          setHot(null)
          onHover(null)
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          if (on) onPick(grow)
        }}
        style={{
          width: 24,
          height: 24,
          borderRadius: r,
          background: grow ? 'var(--primary)' : 'var(--s3)',
          opacity: on ? 1 : 0.35,
          cursor: on ? 'pointer' : 'default',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          filter: hot === grow ? 'brightness(1.12)' : undefined,
          transition: 'filter 120ms',
        }}
      >
        <Icon
          name={ARROW_ICON[edge][grow ? 'grow' : 'shrink']}
          size={15}
          color={grow ? 'var(--on-primary)' : 'var(--primary)'}
        />
      </div>
    )
  }
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: vertical ? 'column' : 'row',
        padding: 2,
        borderRadius: 14,
        background: 'var(--bg)',
        boxShadow: '0 2px 8px rgba(0,0,0,.35)',
        animation: 'lzArrowIn .3s var(--sp-fast, ease) both',
      }}
    >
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
  style,
}: {
  width?: number
  height?: number
  ok: boolean
  label?: string
  style?: CSSProperties
}) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 24,
        background: ok ? 'var(--ok-c)' : 'var(--crit-c)',
        boxShadow: `inset 0 0 0 2.5px ${ok ? 'var(--ok)' : 'var(--crit)'}`,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        padding: 10,
        boxSizing: 'border-box',
        pointerEvents: 'none',
        ...style,
      }}
    >
      {label ? <GhostChip ok={ok} label={label} /> : null}
    </div>
  )
}

export function GhostChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      style={{
        height: 24,
        padding: '0 9px',
        borderRadius: 12,
        background: ok ? 'var(--ok)' : 'var(--crit)',
        color: 'var(--on-status)',
        font: '700 12px var(--font-mono)',
        display: 'flex',
        alignItems: 'center',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}

/** "<Tile> removed · Undo" — the bar that stays `UNDO_MS` after a tile is removed (canon: --s3, r24, 48 tall). */
export function UndoBar({ label, onUndo }: { label: string; onUndo: () => void }) {
  return (
    <div
      style={{
        height: 48,
        borderRadius: 24,
        background: 'var(--s3)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '0 6px 0 14px',
        boxShadow: '0 10px 24px rgba(0,0,0,.28)',
        font: '600 13px var(--font-ui)',
        color: 'var(--on)',
        whiteSpace: 'nowrap',
      }}
    >
      <Icon name="delete" size={18} color="var(--on-var)" />
      {label}
      <button
        type="button"
        onClick={onUndo}
        style={{
          height: 36,
          padding: '0 12px',
          borderRadius: 18,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          font: '800 13.5px var(--font-ui)',
          color: 'var(--primary)',
        }}
      >
        Undo
      </button>
    </div>
  )
}
