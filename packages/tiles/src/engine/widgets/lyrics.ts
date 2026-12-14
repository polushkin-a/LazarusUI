// Lyrics (read-only, synced), drawn like Spotify's own: every line the same bold size, sung lines dimmed, the current
// one bright, the rest still readable — as many lines as fit, wrapping. The column follows the current line (it sits a
// third of the way down); with `art` the card takes the song's colours (the cover, washed out, behind the text).
import { G, IC, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { cellsOf, widget } from './kit'

export interface LyricsWidgetData {
  track: string
  artist: string
  /** All lyric lines; none → the "no lyrics" state. */
  lines: string[]
  /** The current line. */
  idx: number
  /** The text is still being fetched: "Loading lyrics…" instead of "No lyrics". */
  loading?: boolean
  /** Album art: washed out behind the text as the song's colours. */
  art?: string
  /** Text size against the footprint's own: small / medium (default) / large. */
  size?: 's' | 'm' | 'l'
  /** Line alignment (default left, like Spotify). */
  align?: 'left' | 'center'
  /** Focus: only this many lines either side of the current one stay readable; the rest fade. Unset = all. */
  around?: number
}

const SIZE_SCALE = { s: 0.82, m: 1, l: 1.2 } as const
/** Where the current line sits: a third of the way down, so most of what shows is what comes next. */
export const LYRIC_ANCHOR = 0.3
const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const

export function lyricsNodes(W: number, H: number, d: LyricsWidgetData, tx: TileText): TileNode[] {
  const cw = cellsOf(W)
  const ch = cellsOf(H)
  // Narrow columns (2×3, 2×4, 3×4) read best a size down: more words per line.
  const fs = Math.round((cw >= 4 && ch >= 3 ? 23 : cw >= 3 ? 20 : 17) * SIZE_SCALE[d.size ?? 'm'])
  const pad = cw >= 3 ? 18 : 14
  const onArt = !!d.art
  const now = onArt ? '#fff' : 'var(--on)'
  const sung = onArt ? 'rgba(255,255,255,0.5)' : 'var(--on-var)'
  const next = onArt ? 'rgba(255,255,255,0.78)' : 'var(--on-var)'
  const back = onArt
    ? G(FILL, [G({ ...FILL, backgroundColor: 'rgba(0,0,0,0.38)' }, [])], { img: d.art, wash: true })
    : null
  if (!d.lines.length)
    return [
      root(W, H, {}, [
        back,
        G({ ...FILL, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12 }, [
          IC('lyrics', 28, onArt ? '#fff' : 'var(--on-var)'),
          X(d.loading ? tx.lyricsLoading : tx.lyricsNone, {
            fs: 13,
            fw: 600,
            c: onArt ? '#fff' : 'var(--on-var)',
            ta: 'center',
          }),
          X(
            `${d.track}${d.artist ? ` · ${d.artist}` : ''}`,
            { fs: 12, c: onArt ? 'rgba(255,255,255,0.7)' : 'var(--on-var)' },
            { lc: 1 },
          ),
        ]),
      ]),
    ]
  return [
    root(W, H, {}, [
      back,
      G(
        { paddingHorizontal: pad, paddingTop: pad, gap: fs * 0.45 },
        d.lines.map((line, i) =>
          X(line, {
            ff: 'lyric',
            fs,
            fw: 800,
            lh: Math.round(fs * 1.18),
            ls: -0.02 * fs,
            c: i === d.idx ? now : i < d.idx ? sung : next,
            op: d.around !== undefined && Math.abs(i - d.idx) > d.around ? 0.22 : i < d.idx ? 0.85 : 1,
            ta: d.align === 'center' ? 'center' : 'left',
          }),
        ),
        { follow: { i: d.idx, anchor: LYRIC_ANCHOR, key: d.track, pad } },
      ),
    ]),
  ]
}

export const LYRICS_TILE = widget<LyricsWidgetData>(
  'Lyrics',
  { track: '', artist: '', lines: [], idx: 0 },
  (W, H, d, c) => lyricsNodes(W, H, d, c.tx),
)
