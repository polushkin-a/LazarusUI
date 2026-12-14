// The action tile (canon act / round 16 `actF`): a glyph (or the app's own icon) and a name — stacked on a 1×1, side by
// side on a row (one cell high, two wide; the target from three wide), big on a 2×2.
import { BX, G, IC, root, X } from '../tileSizing/flow'
import type { Paint, TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { widget } from './kit'

/** A state the canon draws on an action: the press flash, an unconfigured slot, a failed run. */
export type ActionTileState = 'pressed' | 'unset' | 'failed'

/** What a launcher tile fires. `kind` picks the default glyph and name (launch, folder, file, url, shortcut,
 * screenshot, text, command, sound, multi); an empty `target` reads "Set up" (screenshot and multi need none). */
export interface LaunchSpec {
  kind?: string
  target?: string
  /** An image face (data: / http URL): the app's icon, a site's favicon. */
  iconData?: string
  /** A glyph from the icon set: wins over `iconData` and the kind's own. */
  icon?: string
  /** The target is set but withheld (the phone never gets the path): still a configured tile. */
  set?: boolean
  /** Just the (larger) icon, no name. */
  iconOnly?: boolean
}

export interface LaunchData {
  action?: LaunchSpec
  /** The user's name for it: the main line. */
  displayName?: string
  /** The name when there is neither a display name nor an action. */
  mark?: string
  /** The glyph's colour (--primary). */
  color?: Paint
  /** Footprint in cells. */
  w?: number
  h?: number
  state?: ActionTileState
}

/** Each kind's glyph. */
export const ACTION_GLYPH: Record<string, string> = {
  launch: 'rocket_launch',
  folder: 'folder_open',
  file: 'description',
  url: 'link',
  shortcut: 'keyboard',
  screenshot: 'screenshot_monitor',
  text: 'text_fields',
  command: 'code',
  sound: 'volume_up',
  multi: 'bolt',
}

type Shape = 'square' | 'wide' | 'big'
const SHAPE: Record<Shape, { glyph: number; art: number; name: number; gap: number; padX: number }> = {
  square: { glyph: 29, art: 40, name: 11.5, gap: 2, padX: 6 },
  wide: { glyph: 30, art: 40, name: 15, gap: 12, padX: 18 },
  big: { glyph: 48, art: 64, name: 17, gap: 10, padX: 14 },
}

/** The action's state on its own: unset without a target (screenshot and multi need none). */
const unsetOf = (d: LaunchData) => {
  const a = d.action
  const kind = a?.kind ?? ''
  return d.state === 'unset' || (!!a && !a.target && !a.set && kind !== 'screenshot' && kind !== 'multi')
}

export function launchNodes(W: number, H: number, d: LaunchData, tx: TileText): TileNode[] {
  const a = d.action
  const kind = a?.kind ?? ''
  const w = d.w ?? 1
  const h = d.h ?? 1
  const unset = unsetOf(d)
  const pressed = d.state === 'pressed'
  const failed = d.state === 'failed'
  const shape: Shape = W >= 100 && H < 100 ? 'wide' : W >= 100 && H >= 100 ? 'big' : 'square'
  const m = SHAPE[shape]
  const bare = !!a?.iconOnly && !unset
  const showTarget = !bare && !unset && !!a?.target && (shape === 'wide' ? w >= 3 : shape === 'big' || H >= 120)
  const grow = bare ? 1.3 : 1
  // The stack drops its text when the glyph and the lines don't fit.
  const textH = m.name * 1.2 + (showTarget ? 2 + 11.5 * 1.25 : 0)
  const showText = !bare && (shape === 'wide' || m.glyph * grow + m.gap + textH <= H - 6)
  // The owner's round-16 picks: the old glyph (--on) for folders, a 1×1 link, a 2×2 / 3×1 file and a 3×1 text.
  const oldIcon =
    kind === 'folder' ||
    (kind === 'url' && w === 1 && h === 1) ||
    (kind === 'file' && ((w === 2 && h === 2) || (w === 3 && h === 1))) ||
    (kind === 'text' && w === 3 && h === 1)
  const fg = pressed ? 'var(--on-primary)' : unset ? 'var(--on-var)' : 'var(--on)'
  const glyphC = pressed
    ? 'var(--on-primary)'
    : failed
      ? 'var(--crit)'
      : unset
        ? 'var(--on-var)'
        : oldIcon
          ? 'var(--on)'
          : (d.color ?? 'var(--primary)')
  const kindName = tx.actionKinds[kind as keyof TileText['actionKinds']] ?? tx.actionKinds.launch
  // A shortcut reads as its key combo; everything else as the user's name, else the kind's own.
  const name = unset
    ? tx.setUp
    : (d.displayName ?? (kind === 'shortcut' ? a?.target || kindName : a ? kindName : (d.mark ?? tx.app)))
  const art =
    a?.iconData && !a.icon && !unset && !failed
      ? BX(
          { width: m.art * grow, height: m.art * grow, borderRadius: 12, overflow: 'hidden' },
          { img: a.iconData, fit: 'contain' },
        )
      : IC(failed ? 'error' : a?.icon || ACTION_GLYPH[kind] || ACTION_GLYPH.launch, m.glyph * grow, glyphC)
  return [
    root(W, H, {}, [
      G(
        {
          flex: 1,
          flexDirection: shape === 'wide' ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: m.gap,
          paddingHorizontal: m.padX,
        },
        [
          art,
          showText
            ? G({ minWidth: 0, maxWidth: '100%', gap: 2, alignItems: shape === 'wide' ? 'flex-start' : 'center' }, [
                X(name, { ff: 'uiBold', fs: m.name, fw: 700, ls: -0.01 * m.name, c: fg }, { lc: 1 }),
                showTarget ? X(String(a?.target), { ff: 'monoReg', fs: 11.5, c: 'var(--on-var)' }, { lc: 1 }) : null,
              ])
            : null,
        ],
      ),
    ]),
  ]
}

export const LAUNCH_TILE = widget<LaunchData>(
  'Action',
  {},
  (W, H, d, c) => launchNodes(W, H, d, c.tx),
  (d) => ({
    tap: 'press',
    tint: d.state === 'pressed' ? 'var(--primary)' : d.state === 'failed' ? 'var(--crit-c)' : 'var(--s1)',
  }),
)
