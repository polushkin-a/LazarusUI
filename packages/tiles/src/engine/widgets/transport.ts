// Transport tiles: one button (previous / play / pause / next) as a whole tile, and the three in one row. The play
// button morphs: a circle while paused, a rounded square playing.
import { G, IC, root } from '../tileSizing/flow'
import type { Paint, TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { widget } from './kit'

export interface TransportData {
  /** skip_previous / play_arrow / pause / skip_next. */
  icon: string
  /** The play button: a --primary fill with an --on-primary glyph (else the --s1 surface). */
  accent?: boolean
  /** A full circle (canon: the paused play button) instead of the tile's rounded square. */
  round?: boolean
}
export interface TransportRowData {
  playing: boolean
  /** The player can't go back / forward now (a live stream): that button dims and does nothing. */
  canPrev?: boolean
  canNext?: boolean
}

/** What a screen reader calls a transport button, by its glyph. */
export const ctrlLabel = (tx: TileText, icon: string) => tx.ctrl[icon as keyof TileText['ctrl']] ?? icon

/** A round / squircle transport button: it springs down when pressed, its corners squaring off (a bare one dims). */
export const ctrlBtn = (
  icon: string,
  size: number,
  diameter: number,
  radius: number,
  bg: Paint,
  c: Paint,
  hit: string,
  lbl: string,
) =>
  G(
    {
      width: diameter,
      height: diameter,
      borderRadius: radius,
      backgroundColor: bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    [IC(icon, size, c)],
    { hit: `tap:${hit}`, lbl, pr: 'spring' },
  )

export function transportNodes(W: number, H: number, d: TransportData): TileNode[] {
  const side = Math.min(W, H)
  return [
    root(W, H, { alignItems: 'center', justifyContent: 'center' }, [
      IC(d.icon, Math.round(side * (d.accent ? 0.51 : 0.46)), d.accent ? 'var(--on-primary)' : 'var(--on)'),
    ]),
  ]
}

export function transportRowNodes(W: number, H: number, d: TransportRowData, tx: TileText): TileNode[] {
  const big = Math.max(40, Math.min(64, Math.round(H * 0.62)))
  const side = Math.round(big * 0.8)
  const play = d.playing ? 'pause' : 'play_arrow'
  // A button the player can't use dims (the tile ignores its tap).
  const skip = (icon: string, on: boolean, hit: string) =>
    G({ opacity: on ? 1 : 0.35 }, [
      ctrlBtn(icon, Math.round(side * 0.62), side, side / 2, 'transparent', 'var(--on)', hit, ctrlLabel(tx, icon)),
    ])
  return [
    root(W, H, {}, [
      G({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }, [
        skip('skip_previous', d.canPrev !== false, 'prev'),
        ctrlBtn(
          play,
          Math.round(big * 0.55),
          big,
          d.playing ? Math.round(big * 0.28) : big / 2,
          'var(--primary)',
          'var(--on-primary)',
          'play',
          ctrlLabel(tx, play),
        ),
        skip('skip_next', d.canNext !== false, 'next'),
      ]),
    ]),
  ]
}

export const TRANSPORT_TILE = widget<TransportData>(
  'Transport',
  { icon: 'play_arrow' },
  (W, H, d) => transportNodes(W, H, d),
  (d, W, H, tx) => ({
    tap: 'press',
    lbl: ctrlLabel(tx, d.icon),
    morph: true,
    ...(d.accent ? { tint: 'var(--primary)' } : {}),
    ...(d.round ? { rad: Math.min(W, H) / 2 } : d.accent ? { rad: 22 } : {}),
  }),
)
export const TRANSPORT_ROW_TILE = widget<TransportRowData>('Transport', { playing: false }, (W, H, d, c) =>
  transportRowNodes(W, H, d, c.tx),
)
