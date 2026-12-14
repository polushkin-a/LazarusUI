import { Image, Text, View } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { Tile } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'

/** A tile-level state the canon draws on an action: the press flash, an unconfigured slot, a failed run. */
export type ActionTileState = 'pressed' | 'unset' | 'failed'

/** What a launcher tile fires. `kind` picks the default glyph + name (launch, folder, file, url, shortcut,
 * screenshot, text, command); an empty `target` reads "Set up" (except screenshot, which needs none). */
export interface LaunchSpec {
  kind?: string
  target?: string
  /** An image face (data: URL / http URL) — e.g. the app's icon or a site favicon. */
  iconData?: string
  /** A glyph from the icon set; a picked glyph wins over an auto `iconData` and the per-kind default. */
  icon?: string
  /** The target is set but withheld (the phone never gets the path) — still a configured tile. */
  set?: boolean
  /** Draw just the (larger) icon, no name. */
  iconOnly?: boolean
}

export interface LaunchWidgetProps {
  t: Theme
  box: WidgetBox
  /** Fallback label when there's no display name and no per-kind default (e.g. a bare action). */
  mark?: string
  /** Glyph colour (the canon draws it in --primary). */
  color?: string
  action?: LaunchSpec
  /** User-set name; the tile's main line. */
  displayName?: string
  /** Footprint in cells — drives the layout. */
  w?: number
  h?: number
  /** Static state override (the gallery shows each); an action with no target reads as `unset` on its own. */
  state?: ActionTileState
  onPress?: () => void
}

// Per-kind glyph (shown when there's no image icon) + the default name when the user hasn't set one.
// Names are from the shared Lazarus UI icon set (see `ICON_PATHS`).
const GLYPH: Record<string, { name: string; label: string }> = {
  launch: { name: 'rocket_launch', label: 'Launch' },
  folder: { name: 'folder_open', label: 'Folder' },
  file: { name: 'description', label: 'File' },
  url: { name: 'link', label: 'Link' },
  shortcut: { name: 'keyboard', label: 'Shortcut' },
  screenshot: { name: 'screenshot_monitor', label: 'Screenshot' },
  text: { name: 'text_fields', label: 'Text' },
  command: { name: 'code', label: 'Command' },
  sound: { name: 'volume_up', label: 'Sound' },
  multi: { name: 'bolt', label: 'Multi action' },
}

// Canon act() geometry per footprint: 1×1 stacks glyph over name; N×1 lays glyph beside a name (+ the target
// from 3 wide); 2×2 stacks a big glyph over name + target.
type Shape = 'square' | 'wide' | 'big'
const SHAPE: Record<Shape, { glyph: number; art: number; name: number; gap: number; padX: number }> = {
  square: { glyph: 29, art: 40, name: 11.5, gap: 2, padX: 6 },
  wide: { glyph: 30, art: 40, name: 15, gap: 12, padX: 18 },
  big: { glyph: 48, art: 64, name: 17, gap: 10, padX: 14 },
}

export function LaunchWidget({
  t,
  box,
  mark = 'App',
  color = t.primary,
  action,
  displayName,
  w = 1,
  h = 1,
  state,
  onPress,
}: LaunchWidgetProps) {
  const kind = action?.kind ?? ''
  const g = GLYPH[kind] ?? GLYPH.launch
  // Screenshot needs no target; every other kind is unconfigured until it has one.
  // screenshot needs no target; a multi action's steps are its target
  const unset =
    state === 'unset' || (!!action && !action.target && !action.set && kind !== 'screenshot' && kind !== 'multi')
  const pressed = state === 'pressed'
  const failed = state === 'failed'

  // The engine's act tile (canon round 16 `actF`), by real size: one cell high and two wide → a row; 100 px both
  // ways → big; else the small stack. The target shows from 3 wide in a row, on a big or 120 px tall stack.
  const W = box.width
  const H = box.height
  const shape: Shape = W >= 100 && H < 100 ? 'wide' : W >= 100 && H >= 100 ? 'big' : 'square'
  const m = SHAPE[shape]
  const bare = !!action?.iconOnly && !unset
  const showTarget = !bare && !unset && !!action?.target && (shape === 'wide' ? w >= 3 : shape === 'big' || H >= 120)
  const grow = bare ? 1.3 : 1
  // The stack drops its text when the glyph and the lines don't fit.
  const textH = m.name * 1.2 + (showTarget ? 2 + 11.5 * 1.25 : 0)
  const showText = !bare && (shape === 'wide' || m.glyph * grow + m.gap + textH <= H - 6)
  // The owner's round-16 picks: the old glyph (--on; launch --primary) for folders, a 1×1 link, a 2×2 / 3×1 file and
  // a 3×1 text; --primary elsewhere.
  const oldIcon =
    kind === 'folder' ||
    (kind === 'url' && w === 1 && h === 1) ||
    (kind === 'file' && ((w === 2 && h === 2) || (w === 3 && h === 1))) ||
    (kind === 'text' && w === 3 && h === 1)

  // Colours by state: pressed fills --primary; failed sits on --crit-c with an error glyph; unset goes quiet.
  const bg = pressed ? t.primary : failed ? t.critC : t.s1
  const fg = pressed ? t.onPrimary : unset ? t.onVar : t.on
  const glyphColor = pressed ? t.onPrimary : failed ? t.crit : unset ? t.onVar : oldIcon ? t.on : color

  // A shortcut reads as its key combo; everything else as the user's name, else the kind's default.
  const name = unset
    ? 'Set up'
    : (displayName ?? (kind === 'shortcut' ? action?.target || 'Shortcut' : action ? g.label : mark))

  const art =
    action?.iconData && !action.icon && !unset && !failed ? (
      <Image
        source={{ uri: action.iconData }}
        resizeMode="contain"
        style={{ width: m.art * grow, height: m.art * grow, borderRadius: 12 }}
      />
    ) : (
      <Icon name={failed ? 'error' : action?.icon || g.name} size={m.glyph * grow} color={glyphColor} />
    )

  const text = (
    <View style={{ minWidth: 0, maxWidth: '100%', gap: 2, alignItems: shape === 'wide' ? 'flex-start' : 'center' }}>
      <Text
        numberOfLines={1}
        style={{
          fontFamily: FONT.uiBold,
          fontSize: m.name,
          fontWeight: '700',
          letterSpacing: -0.01 * m.name,
          color: fg,
        }}
      >
        {name}
      </Text>
      {showTarget ? (
        <Text numberOfLines={1} style={{ fontFamily: FONT.monoReg, fontSize: 11.5, color: t.onVar }}>
          {action?.target}
        </Text>
      ) : null}
    </View>
  )

  return (
    <Tile t={t} tint={bg} onPress={onPress} style={box}>
      <View
        style={{
          flex: 1,
          flexDirection: shape === 'wide' ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: m.gap,
          paddingHorizontal: m.padX,
        }}
      >
        {art}
        {showText ? text : null}
      </View>
    </Tile>
  )
}
