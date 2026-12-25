// The edit / interaction chrome that wraps any tile, React Native flavour. The DOM
// flavour lives in @vessel-ui/web; both place their parts with the same @vessel-ui/core geometry
// (`padPos`, `arrowPos`, `ARROW_ICON`). Presentational only: the grid owns the gestures. All rings sit
// OUTSIDE the tile, as the DOM draws them with box-shadow.
import { useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ARROW_ICON, type Edge, FONT, type Theme } from '@vessel-ui/core'
import { rad } from '../controls/base'
import { Icon } from '../icons/Icon'

const ABS = { position: 'absolute' } as const

/** A ring around the tile, `gap` px out (the page shows through the gap), `width` px thick. */
export function ChromeRing({
  color,
  width,
  gap = 0,
  radius = 24,
  inset,
}: {
  color: string
  width: number
  gap?: number
  radius?: number
  /** Draw the ring INSIDE the box instead (the edit-mode outline sits 8px out but is a hairline). */
  inset?: boolean
}) {
  const out = inset ? 0 : gap + width
  return (
    <View
      pointerEvents="none"
      style={{
        ...ABS,
        left: -out,
        top: -out,
        right: -out,
        bottom: -out,
        borderRadius: radius + out,
        borderWidth: width,
        borderColor: color,
      }}
    />
  )
}

/** Selected: 3px --vsl-primary ring. */
export const SelectedRing = ({ t }: { t: Theme }) => <ChromeRing color={t.primary} width={3} radius={rad(t, 24)} />
/** Keyboard focus: 3px --vsl-tertiary ring, 3px off the tile. */
export const FocusRing = ({ t }: { t: Theme }) => (
  <ChromeRing color={t.tertiary} width={3} gap={3} radius={rad(t, 24)} />
)
/** Edit mode, idle: a 1.5px --vsl-outline hairline 8px out (r 32). */
export function EditOutline({ t }: { t: Theme }) {
  return (
    <View
      pointerEvents="none"
      style={{
        ...ABS,
        left: -8,
        top: -8,
        right: -8,
        bottom: -8,
        borderRadius: rad(t, 24) + 8,
        borderWidth: 1.5,
        borderColor: t.outline,
      }}
    />
  )
}
/** Pressed: a 6% --vsl-on wash over the tile (with the wrapper scaled to .95). */
export function PressVeil({ t }: { t: Theme }) {
  return (
    <View
      pointerEvents="none"
      style={{
        ...ABS,
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        borderRadius: rad(t, 24),
        backgroundColor: t.on,
        opacity: 0.06,
      }}
    />
  )
}

/** A 2px page-coloured halo, so a badge reads as lifted off the tile (the DOM's `0 0 0 2px var(--vsl-bg)`). */
function halo(t: Theme, size: number, ring = 2) {
  return {
    width: size + ring * 2,
    height: size + ring * 2,
    borderRadius: (size + ring * 2) / 2,
    backgroundColor: t.bg,
    padding: ring,
  }
}

/** Remove ✕: 28px, top-left 8px outside the corner — --vsl-s3 at rest, --vsl-crit on hover (or when `hot`). */
export function RemoveBadge({
  t,
  hot,
  onPress,
  title,
}: {
  t: Theme
  hot?: boolean
  onPress?: () => void
  /** Its accessible name. */
  title?: string
}) {
  const labels = useLabels('grid')
  const [hover, setHover] = useState(false)
  const red = hot || hover
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={title ?? labels.remove}
      style={{ ...ABS, left: -10, top: -10, zIndex: 6, ...halo(t, 28) }}
    >
      <View
        style={{
          flex: 1,
          borderRadius: 14,
          backgroundColor: red ? t.crit : t.s3,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="close" size={16} color={red ? t.onStatus : t.on} />
      </View>
    </Pressable>
  )
}

/** A locked tile's padlock, where its ✕ would be: it can't be moved, resized or removed until unlocked. */
export function LockBadge({
  t,
  title,
}: {
  t: Theme
  /** Its accessible name. */
  title?: string
}) {
  const labels = useLabels('grid')
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={title ?? labels.locked}
      pointerEvents="none"
      style={{ ...ABS, left: -10, top: -10, zIndex: 6, ...halo(t, 28) }}
    >
      <View
        style={{ flex: 1, borderRadius: 14, backgroundColor: t.s3, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="lock" filled size={14} color={t.onVar} />
      </View>
    </View>
  )
}

/** Rotate ↻ (edit mode, selected tile): 28px, 10px outside the bottom-left corner — turns a rotatable tile a
 * quarter (4×3 → 3×4). --vsl-s3, --vsl-primary while pressed; dimmed and inert (`disabled`) when there's no room. */
export function RotateBadge({
  t,
  disabled,
  onPress,
  title,
}: {
  t: Theme
  disabled?: boolean
  onPress?: () => void
  /** Its accessible name. */
  title?: string
}) {
  const labels = useLabels('grid')
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={title ?? labels.rotate}
      style={{ ...ABS, left: -10, bottom: -10, zIndex: 6, opacity: disabled ? 0.45 : 1, ...halo(t, 28) }}
    >
      {({ pressed }) => (
        <View
          style={{
            flex: 1,
            borderRadius: 14,
            backgroundColor: pressed && !disabled ? t.primary : t.s3,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="rotate_right" size={16} color={pressed && !disabled ? t.onPrimary : t.on} />
        </View>
      )}
    </Pressable>
  )
}

/** The footprint chip on a selected tile: top-right, --vsl-primary, mono 12/700 ("2×1"). */
export function SizeChip({ t, label }: { t: Theme; label: string }) {
  return (
    <View style={{ ...ABS, right: -10, top: -10, zIndex: 5, padding: 2, borderRadius: 16, backgroundColor: t.bg }}>
      <View
        style={{
          minHeight: 28,
          paddingHorizontal: 10,
          borderRadius: 14,
          backgroundColor: t.primary,
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontFamily: FONT.monoBold, fontSize: 12, fontWeight: '700', color: t.onPrimary }}>{label}</Text>
      </View>
    </View>
  )
}

/** A resize pad on a selected tile's edge. `live` (--vsl-primary) when the edge has an allowed size, --vsl-s3 when not.
 * Not positioned — place it at `padPos`. */
export function ResizePad({ t, edge, live }: { t: Theme; edge: Edge; live: boolean }) {
  const vertical = edge === 'e' || edge === 'w'
  const dot = { width: 3, height: 3, borderRadius: 2, backgroundColor: live ? t.onPrimary : t.onVar }
  return (
    <View
      style={{
        padding: 3,
        borderRadius: 10,
        backgroundColor: t.bg,
        shadowColor: '#000',
        shadowOpacity: 0.35,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      }}
    >
      <View
        style={{
          width: vertical ? 14 : 36,
          height: vertical ? 36 : 14,
          borderRadius: 7,
          backgroundColor: live ? t.primary : t.s3,
          flexDirection: vertical ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
        }}
      >
        <View style={dot} />
        <View style={dot} />
        <View style={dot} />
      </View>
    </View>
  )
}

/** A resize arrow (shown when a pad is hovered / tapped): grow = --vsl-primary, shrink = --vsl-s3 with a --vsl-primary
 * glyph. */
export function ResizeArrow({ t, edge, grow }: { t: Theme; edge: Edge; grow: boolean }) {
  return (
    <View style={halo(t, 24)}>
      <View
        style={{
          flex: 1,
          borderRadius: 12,
          backgroundColor: grow ? t.primary : t.s3,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={ARROW_ICON[edge][grow ? 'grow' : 'shrink']} size={15} color={grow ? t.onPrimary : t.primary} />
      </View>
    </View>
  )
}

/** The landing ghost while resizing / dragging: --vsl-ok-c + --vsl-ok ring with the new size, or --vsl-crit-c "No
 * room". */
export function DropGhost({
  t,
  width,
  height,
  ok,
  label,
}: {
  t: Theme
  width: number
  height: number
  ok: boolean
  label: string
}) {
  return (
    <View
      pointerEvents="none"
      style={{
        width,
        height,
        borderRadius: rad(t, 24),
        backgroundColor: ok ? t.okC : t.critC,
        borderWidth: 2.5,
        borderColor: ok ? t.ok : t.crit,
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        padding: 7.5, // 10 from the outer edge, inside the 2.5px ring
      }}
    >
      <View
        style={{
          minHeight: 24,
          paddingHorizontal: 9,
          borderRadius: 12,
          backgroundColor: ok ? t.ok : t.crit,
          justifyContent: 'center',
        }}
      >
        <Text
          numberOfLines={1}
          style={{ fontFamily: FONT.monoBold, fontSize: 12, fontWeight: '700', color: t.onStatus }}
        >
          {label}
        </Text>
      </View>
    </View>
  )
}

/** The lifted look of a tile being dragged(scale 1.04, tilted 1°, deep shadow; .92 when it won't land). */
export function liftStyle(ok: boolean) {
  return {
    transform: [{ scale: 1.04 }, { rotate: ok ? '1deg' : '0deg' }],
    opacity: ok ? 1 : 0.92,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 18 },
    elevation: 12,
  }
}

/** "<Tile> removed · Undo" — the bar that stays 5 s after a tile is removed (--vsl-s3, r24, 48 tall). */
export function UndoBar({
  t,
  label,
  onUndo,
  labels: own,
}: {
  t: Theme
  label: string
  onUndo: () => void
  /** `undo`. */
  labels?: LabelsOf<'grid'>
}) {
  const labels = useLabels('grid', own)
  return (
    <View
      style={{
        minHeight: 48,
        borderRadius: rad(t, 24),
        backgroundColor: t.s3,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 14,
        paddingRight: 6,
        alignSelf: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.28,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 10 },
        elevation: 8,
      }}
    >
      <Icon name="delete" size={18} color={t.onVar} />
      <Text numberOfLines={1} style={{ fontFamily: FONT.uiSemi, fontSize: 13, fontWeight: '600', color: t.on }}>
        {label}
      </Text>
      <Pressable
        onPress={onUndo}
        accessibilityRole="button"
        hitSlop={6}
        style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: rad(t, 18), justifyContent: 'center' }}
      >
        <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.primary }}>
          {labels.undo}
        </Text>
      </Pressable>
    </View>
  )
}
