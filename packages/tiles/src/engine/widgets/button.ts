// Button tiles (canon isBtn / isRow): an icon, an emoji or an inset picture over a label, the whole tile in its tone
// (1×1 and big); a tinted icon chip beside a main line and a secondary one (one cell high, two or more wide); a
// picture the plugin rendered, full-bleed with a caption; or a centred text tile.
import { BX, G, type GroupNode, IC, root, X } from '../tileSizing/flow'
import type { Paint, TileNode } from '../tileSizing/nodes'
import { COL, widget } from './kit'

/** The token family a button tile is drawn in. A button FILLS with it (crit: an engaged danger toggle such as Muted,
 * critC: a destructive action such as Leave, ok); a row tints its icon chip. `accent`: a --primary glyph on a button,
 * a --pc chip on a row. `critGlyph`: only the glyph turns --crit. `pc`: something that's on — the whole tile on --pc. */
export type ButtonTone = 'crit' | 'critC' | 'critGlyph' | 'ok' | 'accent' | 'tertiary' | 'pc'

/** What a button tile shows. With an `icon` it's a button (1×1) or an icon-chip row (2×1+); a short glyph + label (an
 * emoji) is a button; otherwise a centred text tile. */
export interface ButtonTileData {
  /** Main line (may hold \n for a stacked layout), or a big glyph such as an emoji. */
  primary?: string
  secondary?: string
  fontSize?: number
  /** An icon name from the Lazarus UI set: the tile becomes a button (1×1) or an icon-chip row (2×1). */
  icon?: string
  /** A pushed `image` drawn inset like an app icon (a custom emoji), not full-bleed. */
  imagePad?: boolean
  tone?: ButtonTone
  /** A corner badge — `lock`: the action needs an extra permission. */
  badge?: 'lock'
  /** Unconfigured: the tile reads quiet (--on-var). */
  dim?: boolean
  /** The row's main line in the tone colour (the speaking member's name in --ok). */
  highlight?: boolean
  /** The row's secondary line in mono (a reading such as "General · 32 ms"). */
  secondaryMono?: boolean
  /** A row that cycles through options (audio devices): [current index, count] → a small pager. */
  pager?: [number, number]
}

/** Everything the button kind draws from. */
export interface ButtonKindData {
  d: ButtonTileData
  /** A rendered face: a data URI / URL (`svg`: its markup, drawn as vectors). Full-bleed unless `d.imagePad`. */
  image?: string
  svg?: string | null
  /** The user's name for the tile (a caption) and the fallback main line. */
  displayName?: string
  title?: string
  /** The text tile's colour (default --on). */
  color?: Paint
}

/** Stream Deck plugins commonly `setImage` with an SVG data URI (`data:image/svg+xml,…`), which RN's
 * <Image> can't render — pull the raw SVG markup out so we can draw it with react-native-svg. Handles both
 * raw (possibly percent-encoded) and base64 bodies; returns null for a non-SVG (e.g. PNG) data URI. */
export function svgFromDataUri(uri: string): string | null {
  const m = /^data:image\/svg\+xml(;base64)?,(.*)$/is.exec(uri)
  if (!m) return null
  const [, base64, body] = m
  let svg: string | null
  if (base64) {
    try {
      svg = typeof atob === 'function' ? atob(body) : null
    } catch {
      svg = null
    }
  } else if (/<svg[\s>]/i.test(body)) {
    svg = body // already raw markup
  } else {
    try {
      svg = decodeURIComponent(body)
    } catch {
      svg = body
    }
  }
  if (!svg) return null
  // Some plugins append junk after the closing tag (e.g. a trailing ';'), which breaks strict SVG parsers —
  // trim to the actual root element.
  const end = svg.lastIndexOf('</svg>')
  return end >= 0 ? svg.slice(0, end + 6) : svg
}

const BTN: Record<string, { bg: Paint; fg: Paint; glyph: Paint; sub: Paint }> = {
  crit: { bg: 'var(--crit)', fg: 'var(--on-status)', glyph: 'var(--on-status)', sub: 'var(--on-status)' },
  critC: { bg: 'var(--crit-c)', fg: 'var(--crit)', glyph: 'var(--crit)', sub: 'var(--on-var)' },
  ok: { bg: 'var(--ok-c)', fg: 'var(--ok)', glyph: 'var(--ok)', sub: 'var(--on-var)' },
  pc: { bg: 'var(--pc)', fg: 'var(--on-pc)', glyph: 'var(--on-pc)', sub: 'var(--on-pc)' },
}
/** A button's fill and inks for its tone. */
export function buttonColors(d: ButtonTileData) {
  const own = d.tone && BTN[d.tone]
  if (own) return own
  const fg = d.dim ? 'var(--on-var)' : 'var(--on)'
  const glyph = d.dim ? fg : d.tone === 'accent' ? 'var(--primary)' : d.tone === 'critGlyph' ? 'var(--crit)' : fg
  return { bg: 'var(--s1)', fg, glyph, sub: 'var(--on-var)' }
}
/** A row's icon chip: its fill and glyph for the tone. */
export function chipColors(d: ButtonTileData): { bg: Paint; fg: Paint } {
  if (d.tone === 'crit') return { bg: 'var(--crit)', fg: 'var(--on-status)' }
  if (d.tone === 'critC') return { bg: 'var(--crit-c)', fg: 'var(--crit)' }
  if (d.tone === 'ok') return { bg: 'var(--ok-c)', fg: 'var(--ok)' }
  if (d.tone === 'accent' || d.tone === 'pc') return { bg: 'var(--pc)', fg: 'var(--on-pc)' }
  if (d.tone === 'tertiary') return { bg: 'var(--tc)', fg: 'var(--on-tc)' }
  if (d.tone === 'critGlyph' && !d.dim) return { bg: 'var(--s2)', fg: 'var(--crit)' }
  return { bg: 'var(--s2)', fg: d.dim ? 'var(--on-var)' : 'var(--on)' }
}

const lock = () =>
  G(
    {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: 'var(--warn-c)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    [IC('lock', 12, 'var(--warn)')],
  )

/** The button: a glyph (icon / emoji / inset picture) over a label. */
function button(W: number, H: number, d: ButtonTileData, art?: string): TileNode[] {
  const c = buttonColors(d)
  // With an icon / picture face the label is the main line; with an emoji face the emoji IS the main line.
  const label = d.icon || art ? (d.primary ?? d.secondary) : d.secondary
  const sub = (d.icon || art) && d.primary ? d.secondary : undefined
  // On a big tile the face is a share of the smaller side (48 / 64 px its floor), the label 17 with the second line
  // under it; small, 29 / 40 and 11.5.
  const big = W >= 100 && H >= 100
  const m0 = Math.min(W, H)
  const emoji = !art && !d.icon
  const iz = art ? (big ? Math.max(64, m0 * 0.42) : 40) : big ? Math.max(48, m0 * (emoji ? 0.4 : 0.36)) : 29
  const lf = big ? 17 : 11.5
  const gap = big ? 10 : 2
  const showSub = !!sub && (big || H >= 120)
  const showLabel = !!label && iz + gap + lf * 1.2 + (showSub ? 2 + 11.5 * 1.25 : 0) <= H - 6
  const efs = d.fontSize ?? iz * 0.72
  return [
    root(W, H, {}, [
      G({ flex: 1, alignItems: 'center', justifyContent: 'center', gap, paddingHorizontal: big ? 14 : 6 }, [
        art
          ? BX({ width: iz, height: iz, borderRadius: big ? 20 : 12, overflow: 'hidden' }, { img: art, fit: 'contain' })
          : d.icon
            ? IC(d.icon, iz, c.glyph)
            : X(String(d.primary), { fs: efs, lh: efs * 1.1, c: c.fg }), // an emoji face is its main line
        showLabel
          ? G({ maxWidth: '100%', alignItems: 'center', gap: 2 }, [
              X(
                label,
                { ff: 'uiBold', fs: lf, fw: 700, ls: -0.01 * lf, c: c.fg },
                { lc: 1, css: { maxWidth: '100%' } },
              ),
              showSub ? X(sub, { ff: 'monoReg', fs: 11.5, c: c.sub }, { lc: 1, css: { maxWidth: '100%' } }) : null,
            ])
          : null,
      ]),
      d.badge === 'lock' ? lock() : null,
    ]),
  ]
}

/** The row: a 46-px tinted icon chip, then a 14 / 700 main line over a 12-px secondary (or a pager). */
function row(W: number, H: number, d: ButtonTileData): TileNode[] {
  const chip = chipColors(d)
  const main = d.primary ?? d.secondary
  const sub = d.primary ? d.secondary : undefined
  const mainC = d.dim ? 'var(--on-var)' : d.highlight ? chip.fg : 'var(--on)'
  const pager = d.pager
  return [
    root(W, H, {}, [
      G({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 }, [
        G(
          {
            width: 46,
            height: 46,
            borderRadius: 15,
            backgroundColor: chip.bg,
            alignItems: 'center',
            justifyContent: 'center',
          },
          [IC(String(d.icon), 23, chip.fg)], // a row always has its glyph,
        ),
        G({ flex: 1, minWidth: 0, gap: 3 }, [
          X(main ?? '', { ff: 'uiBold', fs: 14, fw: 700, c: mainC }, { lc: 1 }),
          sub ? X(sub, { ff: d.secondaryMono ? 'monoReg' : 'ui', fs: 12, c: 'var(--on-var)' }, { lc: 1 }) : null,
          pager
            ? G(
                { flexDirection: 'row', gap: 3 },
                Array.from({ length: pager[1] }, (_, i) =>
                  BX({
                    width: i === pager[0] ? 16 : 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: i === pager[0] ? 'var(--primary)' : 'var(--track)',
                  }),
                ),
              )
            : null,
        ]),
      ]),
      d.badge === 'lock' ? lock() : null,
    ]),
  ]
}

/** A picture the plugin rendered, full-bleed, with its caption over the bottom edge. */
function picture(W: number, H: number, k: ButtonKindData, caption?: string): TileNode[] {
  const face: GroupNode = k.svg
    ? BX({ width: W, height: H }, { xml: k.svg })
    : BX(
        { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
        { img: k.image },
      )
  return [
    root(
      W,
      H,
      {
        ...COL,
        paddingTop: 0,
        paddingRight: 0,
        paddingBottom: 0,
        paddingLeft: 0,
        alignItems: 'stretch',
        justifyContent: 'flex-end',
        overflow: 'hidden',
      },
      [
        face,
        caption
          ? X(
              caption,
              { ff: 'uiBold', fs: 11, fw: 700, c: '#fff', ta: 'center' },
              {
                lc: 1,
                css: {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  paddingTop: 3,
                  paddingBottom: 3,
                  paddingLeft: 5,
                  paddingRight: 5,
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                },
              },
            )
          : null,
      ],
    ),
  ]
}

/** Which face a button tile takes. */
export function buttonFace(W: number, H: number, k: ButtonKindData): 'picture' | 'button' | 'row' | 'text' {
  const d = k.d
  if (k.image) return d.imagePad ? 'button' : 'picture'
  // One cell high, two or more wide (the engine's px rule).
  if (d.icon && W >= 100 && H < 100) return 'row'
  if (d.icon || (d.primary && d.secondary && !d.primary.includes('\n') && [...d.primary].length <= 2)) return 'button'
  return 'text'
}

export function buttonNodes(W: number, H: number, k: ButtonKindData): TileNode[] {
  const d = k.d
  const face = buttonFace(W, H, k)
  if (face === 'picture') return picture(W, H, k, d.primary ?? k.displayName)
  if (face === 'button') return button(W, H, d, d.imagePad ? k.image : undefined)
  if (face === 'row') return row(W, H, d)
  // A text tile: a mono main line (may be stacked), the secondary, the user's name.
  const primary = d.primary ?? k.title
  const color = k.color ?? 'var(--on)'
  return [
    root(W, H, { ...COL, alignItems: 'center', justifyContent: 'center', gap: 2 }, [
      primary ? X(primary, { ff: 'mono', fs: d.fontSize ?? 22, fw: 700, c: color, ta: 'center' }, { lc: 4 }) : null,
      d.secondary ? X(d.secondary, { ff: 'ui', fs: 12, c: 'var(--on-var)', ta: 'center' }, { lc: 1 }) : null,
      k.displayName
        ? X(k.displayName, { ff: 'uiBold', fs: 11, fw: 700, c: 'var(--on-var)', ta: 'center' }, { lc: 1 })
        : null,
      !primary && !k.displayName ? IC('extension', 30, color) : null,
    ]),
  ]
}

export const BUTTON_TILE = widget<ButtonKindData>(
  'Button',
  { d: {} },
  (W, H, k) => buttonNodes(W, H, k),
  (k, W, H) => {
    const face = buttonFace(W, H, k)
    const lbl = [k.d.primary ?? k.title ?? k.displayName, k.d.secondary].filter(Boolean).join(', ')
    return {
      tap: 'press',
      lbl,
      ...(face === 'button' ? { tint: buttonColors(k.d).bg, alert: false } : {}),
    }
  },
)
