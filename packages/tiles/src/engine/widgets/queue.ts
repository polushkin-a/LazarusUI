// Spotify "Queue" (canon "Block - Spotify Playlists - Queue"): the song playing now on a tonal --s2 card, then "Up next"
// with its count and the next songs. Standing it's a list (numbered from 3 cells wide); lying down (w ≥ 2h) a strip of
// covers; below 2×2 just the next song. The list scrolls under a finger (or the PC wheel), the edge it can still scroll
// towards fading. A queued song is a tap zone `tap:pick:<index>`; the one in `pending` spins until the song changes.
import { type Css, type FlowNode, G, IC, PT, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { cellsOf, widget } from './kit'
import { coverArt, nowState, skel, tileMsg } from './spotify'

export interface QueueItem {
  title: string
  artist?: string
  /** Cover image uri; a gradient from the name without one. */
  cover?: string
}

export interface QueueData {
  /** What plays next, in order (up to 20 are drawn). */
  items: QueueItem[]
  /** The song playing now: first, on its own card. None → "Nothing playing". */
  now?: QueueItem
  /** `now` is playing (equaliser) or paused (pause glyph, cover at 50%). */
  playing?: boolean
  /** Still fetching: placeholders. */
  loading?: boolean
  /** How many queued songs to show (1–20, default 20). */
  max?: number
  /** The standing list without the small covers (the strip lying down is covers by nature). */
  noCovers?: boolean
  /** The queued song just tapped: it spins until `now` changes. */
  pending?: number | null
  /** Queued songs can be tapped. */
  pickable?: boolean
}

const ROW = 48
const P = 12
const seed = (s: QueueItem) => s.artist + s.title
const FILL: Css = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }
const quiet = (fs: number): { fs: number; c: string } => ({ fs, c: 'var(--on-var)' })

function emptyNote(tx: TileText): FlowNode[] {
  return [
    IC('queue_music', 26, 'var(--on-var)'),
    X(tx.queueEmpty, { ff: 'uiBold', fs: 13.5, fw: 700, c: 'var(--on)' }),
    X(tx.queueEmptySub, { ...quiet(12), ta: 'center' }, { css: { maxWidth: 200 } }),
  ]
}

const pick = (d: QueueData, i: number) => (d.pickable && !d.loading ? { hit: `tap:pick:${i}` } : {})

/** Below 2×2: the next song only (the whole tile jumps to it). */
function compact(d: QueueData, next: QueueItem[], cw: number, ch: number, tx: TileText): FlowNode {
  const n0 = next[0]
  const wide = cw >= 2
  const ready = !d.loading
  return G(
    {
      ...FILL,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: wide ? 'flex-start' : 'center',
      gap: 10,
      ...(wide ? { paddingLeft: 10, paddingRight: 12 } : { paddingHorizontal: 11, paddingVertical: 10 }),
    },
    [
      n0 && wide ? coverArt(n0.cover, seed(n0), 48, 10) : null,
      G({ flex: 1, minWidth: 0, gap: 2 }, [
        X(cw === 1 ? tx.next : tx.upNextCaps, { ff: 'uiBold', fs: 11, fw: 700, ls: 0.77, c: 'var(--on-var)' }),
        d.loading
          ? skel({ width: '80%', height: 12, borderRadius: 6, marginTop: 3 })
          : X(
              n0 ? n0.title : tx.nothingQueued,
              { ff: 'uiBold', fs: wide ? 15 : 13, fw: 700, lh: wide ? 18 : 16, c: 'var(--on)' },
              { lc: wide ? 1 : ch > 1 ? 4 : 2 },
            ),
        n0 && ready && (wide || ch > 1) ? X(n0.artist ?? '', quiet(12), { lc: 1 }) : null,
      ]),
      wide && d.pending === 0 ? PT('spinner', 'var(--primary)', 16) : null,
    ],
    n0 ? { ...pick(d, 0), pr: { backgroundColor: 'var(--s2)' } } : {},
  )
}

function list(d: QueueData, next: QueueItem[], roomy: boolean, tx: TileText): FlowNode {
  const ready = !d.loading
  const now = d.now
  const nc = roomy ? 56 : 44
  const card = G(
    { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 16, backgroundColor: 'var(--s2)' },
    ready && now
      ? [
          coverArt(now.cover, seed(now), nc, 10, d.playing ? 1 : 0.5),
          G({ flex: 1, minWidth: 0, gap: 1 }, [
            nowState(!!d.playing, tx),
            X(
              now.title,
              { ff: 'uiBold', fs: roomy ? 16 : 14, fw: 700, ls: -0.3, c: 'var(--on)' },
              { lc: 1, css: { marginTop: 2 } },
            ),
            X(now.artist ?? '', quiet(12.5), { lc: 1 }),
          ]),
        ]
      : [
          skel({ width: nc, height: nc, borderRadius: 10 }),
          G({ flex: 1, gap: 7 }, [
            skel({ width: '40%', height: 10, borderRadius: 5 }, 100),
            skel({ width: '78%', height: 12, borderRadius: 6 }, 200),
          ]),
        ],
  )
  const head = G(
    {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 12,
      height: 18,
      paddingHorizontal: 4,
    },
    [
      X(tx.upNext, { ff: 'uiBold', fs: 12.5, fw: 700, c: 'var(--on-var)' }),
      ready ? X(next.length, { ff: 'monoBold', fs: 12, fw: 700, c: 'var(--on-var)' }) : null,
    ],
  )
  const rowCss: Css = { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }
  const lit: Css = { backgroundColor: 'var(--s2)', borderRadius: 12 }
  const rows = d.loading
    ? [0, 1, 2, 3, 4].map((i) =>
        G(rowCss, [
          skel({ width: 36, height: 36, borderRadius: 8 }, i * 120),
          G({ flex: 1, gap: 6 }, [
            skel({ width: '70%', height: 11, borderRadius: 6 }, i * 120),
            skel({ width: '42%', height: 9, borderRadius: 5 }, i * 120),
          ]),
        ]),
      )
    : next.map((s, i) =>
        G(
          d.pending === i ? { ...rowCss, ...lit } : rowCss,
          [
            roomy
              ? X(
                  String(i + 1).padStart(2, '0'),
                  { ff: 'monoBold', fs: 11.5, fw: 600, c: 'var(--on-var)', ta: 'right' },
                  { css: { width: 18 } },
                )
              : null,
            d.noCovers ? null : coverArt(s.cover, seed(s), 36, 8),
            G({ flex: 1, minWidth: 0 }, [
              X(s.title, { ff: 'uiBold', fs: 13.5, fw: 600, c: 'var(--on)' }, { lc: 1 }),
              X(s.artist ?? '', quiet(12), { lc: 1 }),
            ]),
            d.pending === i ? PT('spinner', 'var(--primary)', 16) : null,
          ],
          { ...pick(d, i), lbl: s.title, pr: lit },
        ),
      )
  const body =
    ready && !next.length
      ? G({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: 12 }, emptyNote(tx))
      : G({ marginTop: 6 }, rows, { drag: { axis: 'y', reset: now?.title, end: 10, fade: [22, 30] } })
  return G({ ...FILL, paddingTop: P, paddingHorizontal: P }, [card, head, body])
}

function strip(d: QueueData, next: QueueItem[], H: number, tx: TileText): FlowNode[] {
  const ready = !d.loading
  const now = d.now
  const sc = Math.max(24, H - 2 * P - 22 - (H >= 300 ? 44 : 34))
  const sg = H >= 300 ? 16 : 12
  const stfs = H >= 300 ? 16 : 13
  const safs = H >= 300 ? 13.5 : 11.5
  const scr = sc >= 150 ? 18 : 12
  const card = (s: QueueItem, op = 1) => [
    coverArt(s.cover, seed(s), sc, scr, op),
    X(s.title, { ff: 'uiBold', fs: stfs, fw: 600, c: 'var(--on)' }, { lc: 1, css: { marginTop: 7 } }),
    X(s.artist ?? '', quiet(safs), { lc: 1 }),
  ]
  const rows = d.loading
    ? [0, 1, 2, 3, 4].map((i) => skel({ width: sc, height: sc, borderRadius: scr }, i * 120))
    : next.map((s, i) =>
        G(
          { width: sc },
          [
            ...card(s),
            d.pending === i
              ? G(
                  {
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: sc,
                    height: sc,
                    borderRadius: scr,
                    backgroundColor: 'var(--scrim)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                  [PT('spinner', 'var(--primary)', Math.round(sc * 0.2))],
                )
              : null,
          ],
          { ...pick(d, i), lbl: s.title, pr: { opacity: 0.7 } },
        ),
      )
  return [
    G(
      {
        position: 'absolute',
        left: 6,
        top: 6,
        bottom: 6,
        width: sc + 14,
        borderRadius: 18,
        backgroundColor: 'var(--s2)',
      },
      [],
    ),
    G({ position: 'absolute', left: P, top: P, width: sc }, [
      G({ height: 22 }, [ready ? nowState(!!d.playing, tx) : null]),
      ...(ready && now ? card(now, d.playing ? 1 : 0.5) : [skel({ width: sc, height: sc, borderRadius: scr })]),
    ]),
    G({ position: 'absolute', left: P + sc + 26, right: 0, top: P, bottom: 0 }, [
      G({ height: 22, flexDirection: 'row', alignItems: 'flex-start', gap: 8 }, [
        X(tx.upNext, { ff: 'uiBold', fs: 12.5, fw: 700, c: 'var(--on-var)' }),
        ready ? X(next.length, { ff: 'monoBold', fs: 12, fw: 700, c: 'var(--on-var)' }) : null,
      ]),
      ready && !next.length
        ? G(
            {
              flex: 1,
              marginRight: 12,
              marginBottom: 12,
              borderRadius: 16,
              borderWidth: 1.5,
              borderColor: 'var(--outline)',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            },
            emptyNote(tx),
          )
        : G({}, rows, { drag: { axis: 'x', reset: now?.title, end: P, fade: [22, 30] }, scrollCss: { gap: sg } }),
    ]),
  ]
}

/** `cells`: the footprint read back at the grid's cell (default: at the 74-px one). */
export function queueNodes(
  W: number,
  H: number,
  d: QueueData,
  tx: TileText,
  [cw, ch] = [cellsOf(W), cellsOf(H)],
): TileNode[] {
  const next = d.items.slice(0, Math.max(1, Math.min(20, d.max ?? 20)))
  if (!d.now && !d.loading) return [root(W, H, {}, [tileMsg(cw, ch, 'music_off', tx.nothingPlaying, tx.startSpotify)])]
  if (cw < 2 || ch < 2) return [root(W, H, {}, [compact(d, next, cw, ch, tx)])]
  if (cw >= 2 * ch) return [root(W, H, {}, strip(d, next, H, tx))]
  return [root(W, H, {}, [list(d, next, W >= 250, tx)])]
}

export const QUEUE_TILE = widget<QueueData>('Queue', { items: [] }, (W, H, d, c) =>
  queueNodes(W, H, d, c.tx, [c.fw, c.fh]),
)
