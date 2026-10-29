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
