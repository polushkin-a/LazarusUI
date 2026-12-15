// The user's playlists as a tap-to-play wall of covers (canon "Block - Spotify Playlists - Queue"; geometry in
// `wallLayout`, or `wallMosaic` for the mosaic view). Pages slide under a finger with dots under the grid (a "3/38"
// counter on a 1-cell-thick tile) that are tap zones, as is each cover (`tap:pick:<i>`, a hold reports the same).
// Pressed, a cover sinks to .92 under a scrim with a play button; the one starting spins until it plays.
import { clamp } from '@lazarus-ui/core'
import { coverWall, type WallMosaic, wallDots, wallLayout, wallMosaic } from '../spotifyLayout'
import { BX, type FlowNode, G, IC, PT, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { cellsOf, widget } from './kit'
import { skel, tileMsg } from './spotify'

export interface PlaylistItem {
  title: string
  /** Cover image uri; without one the cover is drawn (Liked Songs / DJ from tokens, the rest a gradient). */
  cover?: string
  /** Stable id: matched against `playingId` for the equaliser badge. */
  id?: string
  /** Liked Songs and DJ never have artwork: drawn from tokens. */
  special?: 'liked' | 'dj'
  /** A Steam game (the Library wall): its cover carries the Game markers: running, downloading, not installed. */
  game?: { running?: boolean; dl?: number; off?: boolean }
}

export interface PlaylistData {
  items: PlaylistItem[]
  /** `auth`: the list needs the user's permission first: the whole tile is the "Show my playlists" button. */
  state?: 'ok' | 'auth' | 'loading' | 'empty'
  /** Mosaic view: covers of mixed size packed edge to edge instead of the even grid (tiles one cell thick stay a
   * grid). */
  mosaic?: boolean
  /** The playlist playing now (an item `id`): it wears the equaliser badge. */
  playingId?: string
  /** What the wall shows, bottom-left on the dots' row (Steam Library: "Favorites"); the label from 4 cells wide. */
  source?: { icon: string; label: string }
  /** Cover height / width when covers aren't square: Steam capsules 1.5 (600×900), headers 0.467 (460×215). */
  aspect?: number
  /** The empty state's message, when the wall isn't a Spotify one. */
  empty?: { icon: string; title: string; short: string; sub: string }
  /** The page showing. */
  page?: number
  /** How long a page turn waits for the host to draw the page asked for, in ms (default 500): a host that answers
   * turns over a slow link (a phone asking the PC) raises it, so the strip doesn't slide back before the page lands. */
  pageWait?: number
  /** The cover just pressed (its id, else its index): it spins until it plays. */
  starting?: string | null
}

import { face, FILL } from './playlistFace'
/** A cover you can press (see the header). */
function coverButton(
  it: PlaylistItem,
  i: number,
  w: number,
  hh: number,
  cr: number,
  labH: number,
  playing: boolean,
  starting: boolean,
  tx: TileText,
): FlowNode {
  // Sizes inside the cover (initials, play button) follow its short side.
  const c = Math.min(w, hh)
  const pbs = clamp(Math.round(c * 0.36), 30, 52)
  const veil = (spin: boolean) =>
    G({ ...FILL, backgroundColor: 'var(--scrim)', alignItems: 'center', justifyContent: 'center' }, [
      G(
        {
          width: pbs,
          height: pbs,
          borderRadius: pbs / 2,
          backgroundColor: 'var(--s1)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        [
          spin
            ? PT('spinner', 'var(--primary)', Math.round(pbs * 0.45))
            : IC('play_arrow', clamp(Math.round(c * 0.22), 18, 30), 'var(--primary)'),
        ],
      ),
    ])
  return G(
    { width: w, gap: 8 },
    [
      G(
        { width: w, height: hh, borderRadius: cr, overflow: 'hidden', backgroundColor: 'var(--s2)' },
        [
          ...face(it, c, c >= 90 && labH === 0, tx),
          playing && !starting
            ? G(
                {
                  position: 'absolute',
                  right: 6,
                  top: 6,
                  height: 22,
                  paddingHorizontal: 7,
                  borderRadius: 11,
                  backgroundColor: 'var(--s1)',
                  justifyContent: 'center',
                },
                [PT('eq', 'var(--primary)')],
              )
            : null,
          starting ? veil(true) : null,
        ],
        { sink: 0.92, pv: starting ? undefined : veil(false) },
      ),
      labH > 0 ? X(it.title, { ff: 'uiBold', fs: 13.5, fw: 700, c: 'var(--on)' }, { lc: 1 }) : null,
    ],
    { hit: `tap:pick:${i}`, lbl: it.title, pd: 130 },
  )
}

/** "Show my playlists · Tap to allow": the whole tile on --pc is one button (it scales to .95 when pressed and its
 * icon squares off). */
function allow(W: number, H: number, tx: TileText): TileNode[] {
  const cw = cellsOf(W)
  const ch = cellsOf(H)
  const big = cw >= 4 && ch >= 4
  const tiny = cw < 2 || ch < 2
  const column = !tiny || cw === ch
  const aic = big ? 76 : tiny ? 34 : 52
  const one = tiny && cw === 1
  return [
    root(W, H, {}, [
      G(
        FILL,
        [
          G(
            {
              ...FILL,
              padding: 12,
              flexDirection: column ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: big ? 14 : 8,
            },
            [
              G(
                {
                  width: aic,
                  height: aic,
                  borderRadius: aic / 2,
                  backgroundColor: 'var(--primary)',
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                [IC('library_music', big ? 38 : tiny ? 19 : 27, 'var(--on-primary)')],
                { prIn: { borderRadius: aic * 0.3 } },
              ),
              G({ gap: 2, alignItems: column ? 'center' : 'flex-start', minWidth: 0 }, [
                X(one ? tx.allowShort : tx.showPlaylists, {
                  ff: 'uiBold',
                  fs: big ? 22 : tiny ? 12.5 : 15,
                  fw: 800,
                  ls: -0.4,
                  c: 'var(--on-pc)',
                  ta: column ? 'center' : 'left',
                }),
                one ? null : X(tx.tapToAllow, { fs: 12.5, fw: 600, c: 'var(--on-pc)', op: 0.72 }),
              ]),
            ],
            { sink: 0.95 },
          ),
        ],
        { hit: 'tap:allow', lbl: tx.showPlaylists },
      ),
    ]),
  ]
}

// The mosaic tries ~80 unit grids and packs every cover: once per size + list, never per page turn or press.
let lastMosaic: { key: string; m: WallMosaic } | null = null
function mosaicOf(W: number, H: number, ids: string[], ar: number): WallMosaic {
  const key = `${W}x${H}:${ar}:${ids.join('\n')}`
  if (lastMosaic?.key !== key) lastMosaic = { key, m: wallMosaic(W, H, ids, ar) }
  return lastMosaic.m
}

export function playlistNodes(W: number, H: number, d: PlaylistData, tx: TileText): TileNode[] {
  const { items, state = 'ok', aspect = 1, empty } = d
  const cw = cellsOf(W)
  const ch = cellsOf(H)
  if (state === 'auth') return allow(W, H, tx)
  if (state === 'empty' || (state === 'ok' && !items.length))
    return [
      root(W, H, {}, [
        tileMsg(
          cw,
          ch,
          empty?.icon ?? 'library_add',
          cw < 2 || ch < 2 ? (empty?.short ?? tx.noPlaylists) : (empty?.title ?? tx.noPlaylistsYet),
          empty?.sub ?? tx.noPlaylistsSub,
        ),
      ]),
    ]
  const n = state === 'loading' ? 0 : items.length
  const L = aspect === 1 ? wallLayout(cw, ch, W, H, n) : coverWall(cw, ch, W, H, n, aspect)
  const per = L.cols * L.rows
  const grid = (kids: FlowNode[]) =>
    G(
      {
        position: 'absolute',
        left: L.gx,
        top: L.gy,
        width: L.cols * L.c + (L.cols - 1) * L.gap,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: L.gap,
      },
      kids,
    )
  if (state === 'loading')
    return [
      root(W, H, {}, [
        grid(
          Array.from({ length: per }, (_, i) =>
            G({ width: L.c, gap: 8 }, [
              skel({ width: L.c, height: L.h, borderRadius: L.cr }, i * 100),
              L.labH > 0 ? skel({ width: '62%', height: 12, borderRadius: 6 }, i * 100) : null,
            ]),
          ),
        ),
      ]),
    ]
  // Mosaic needs ≥ 2 cells both ways; a thinner tile stays a grid.
  const M =
    d.mosaic && state === 'ok' && n > 0 && Math.min(cw, ch) > 1
      ? mosaicOf(
          W,
          H,
          items.map((it, i) => it.id ?? String(i)),
          aspect,
        )
      : null
  const pages = M ? M.pages.length : L.pages
  const pg = Math.max(0, Math.min(d.page ?? 0, pages - 1))
  const idOf = (i: number) => items[i].id ?? String(i)
  const cover = (i: number, w: number, hh: number, cr: number, labH: number) =>
    coverButton(items[i], i, w, hh, cr, labH, !!d.playingId && idOf(i) === d.playingId, d.starting === idOf(i), tx)
  const page = (p: number): FlowNode[] =>
    M
      ? M.pages[p].map((m) =>
          G({ position: 'absolute', left: M.gx + m.c * (M.u + M.gap), top: M.gy + m.r * (M.uh + M.gap) }, [
            cover(m.i, m.cc, m.ch, Math.min(m.cc, m.ch) >= 120 ? 16 : 12, 0),
          ]),
        )
      : [grid(items.slice(p * per, (p + 1) * per).map((_, k) => cover(p * per + k, L.c, L.h, L.cr, L.labH)))]
  const dots = M ? M.dots : L.dots
  const dotT = M ? M.dotT : L.dotT
  return [
    root(W, H, {}, [
      G(
        FILL,
        Array.from({ length: pages }, (_, p) => G({ width: W, height: H }, Math.abs(p - pg) <= 1 ? page(p) : [])),
        { pager: { page: pg, count: pages, wait: d.pageWait } },
      ),
      dots
        ? G(
            {
              position: 'absolute',
              left: 0,
              right: 0,
              top: dotT,
              height: 20,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
            },
            wallDots(pages, pg).map((dt) =>
              G(
                { width: dt.on ? 26 : 16, height: 20, alignItems: 'center', justifyContent: 'center' },
                [
                  BX({
                    width: dt.on ? 16 : dt.edge ? 4 : 6,
                    height: dt.edge ? 4 : 6,
                    borderRadius: 3,
                    backgroundColor: dt.on ? 'var(--primary)' : 'var(--on-var)',
                    opacity: dt.on ? 1 : 0.45,
                  }),
                ],
                { hit: `tap:page:${dt.i}`, lbl: tx.pageN(dt.i + 1) },
              ),
            ),
          )
        : null,
      // The source shares the dots' row; a one-page wall has no row to put it on.
      d.source && dots
        ? G(
            {
              position: 'absolute',
              left: 12,
              top: dotT,
              height: 20,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            },
            [
              IC(d.source.icon, 15, 'var(--on-var)'),
              cw >= 4 ? X(d.source.label, { ff: 'uiBold', fs: 11.5, fw: 700, c: 'var(--on-var)' }) : null,
            ],
          )
        : null,
      L.counter
        ? G(
            {
              position: 'absolute',
              right: L.cntR,
              top: L.cntT,
              height: 22,
              paddingHorizontal: 8,
              borderRadius: 11,
              backgroundColor: 'var(--s1)',
              justifyContent: 'center',
            },
            [X(`${pg + 1}/${L.pages}`, { ff: 'monoBold', fs: 11, fw: 700, c: 'var(--on)' })],
            { hit: `tap:page:${(pg + 1) % L.pages}`, lbl: tx.pageN(((pg + 1) % L.pages) + 1) },
          )
        : null,
    ]),
  ]
}

export const PLAYLIST_TILE = widget<PlaylistData>(
  'Playlists',
  { items: [] },
  (W, H, d, c) => playlistNodes(W, H, d, c.tx),
  (d) => (d.state === 'auth' ? { tint: 'var(--pc)', alert: false } : {}),
)
