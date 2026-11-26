// Now playing and lyrics (canon «Tile sizing» §04): no cover → a palette placeholder, never an empty half; text ends
// with an ellipsis; lyrics sit on the tile surface and grow with it.
import { type Kind, L } from './kind'
import { T, type TileNode } from './nodes'
import { art, btn, pbar } from './parts'

export interface NowPlayingData {
  title: string
  artist: string
  /** Position 0–1. */
  pos: number
  cover: boolean
  playing?: boolean
}
const primary = { bg: 'var(--primary)', c: 'var(--on-primary)', r: 14 } as const
const playG = (d: NowPlayingData) => (d.playing ? 'pause' : 'play_arrow')

export const NOW_PLAYING: Kind<NowPlayingData> = {
  name: 'Now playing',
  d: { title: 'Track 1', artist: 'The Testers', pos: 0.38, cover: false, playing: true },
  layouts: [
    L('strip', 'strip', 238, 52, (W, _H, d, c) => [
      ...art(6, 6, 40, d.cover, Math.min(10, c.R - 6)),
      T(54, 4, W - 152, 24, d.title, { fw: 700 }),
      T(54, 24, W - 152, 22, d.artist, { c: 'var(--on-var)' }),
      ...btn(W - 92, 6, 40, playG(d), { ...primary, hit: 'play' }),
      ...btn(W - 46, 6, 40, 'skip_next', { hit: 'next' }),
    ]),
    L('square', 'square', 163, 163, (W, H, d) => [
      ...art(10, 10, 56, d.cover, 12),
      T(76, 10, W - 86, 36, d.title, { fs: 16, fw: 800, lc: 2, ai: 'flex-start' }),
      T(76, 48, W - 86, 18, d.artist, { c: 'var(--on-var)' }),
      ...pbar(10, H - 62, W - 20, 4, d.pos),
      ...btn(10, H - 50, 40, 'skip_previous', { hit: 'prev' }),
      ...btn((W - 48) / 2, H - 52, 44, playG(d), { ...primary, hit: 'play' }),
      ...btn(W - 50, H - 50, 40, 'skip_next', { hit: 'next' }),
    ]),
    L('tall', 'tall', 114, 238, (W, H, d, c) => {
      const a = W - 16
      return [
        ...art(8, 8, a, d.cover, c.R - 8),
        T(10, a + 14, W - 20, 36, d.title, { fs: 16, fw: 800, lc: 2, ai: 'flex-start' }),
        T(10, a + 50, W - 20, 18, d.artist, { c: 'var(--on-var)' }),
        ...pbar(10, H - 60, W - 20, 4, d.pos),
        ...btn(4, H - 48, 40, 'skip_previous', { bg: 'transparent', hit: 'prev' }),
        ...btn((W - 44) / 2, H - 50, 44, playG(d), { ...primary, hit: 'play' }),
        ...btn(W - 44, H - 48, 40, 'skip_next', { bg: 'transparent', hit: 'next' }),
      ]
    }),
  ],
}

export interface LyricsData {
  lines: string[]
  /** The line being sung. */
  at: number
}
/** `n` lines around the current one; the current one bigger, up to 3 lines; far ones dimmed. */
function lyr(W: number, H: number, d: LyricsData, n: number): TileNode[] {
  const p = 12
  const mid = Math.floor(n / 2)
  const cfs = Math.max(15, Math.min(18, (W - 2 * p) / 13))
  const cur3 = 3 * cfs * 1.15 + 6
  const oh = Math.max(17, (H - 2 * p - cur3) / Math.max(1, n - 1))
  const out: TileNode[] = []
  let y = p
  for (let k = 0; k < n; k++) {
    const j = d.at + k - mid
    const cur = k === mid
    const hh = cur ? cur3 : oh
    if (j >= 0 && j < d.lines.length && y + hh <= H - p + 1)
      out.push(
        T(p, y, W - 2 * p, hh, d.lines[j], {
          fs: cur ? cfs : 14,
          fw: cur ? 800 : 600,
          c: cur ? 'var(--on)' : 'var(--on-var)',
          lc: cur ? 3 : Math.max(1, Math.floor(oh / 17)),
          op: Math.abs(k - mid) > 1 ? 0.55 : 1,
        }),
      )
    y += hh
  }
  return out
}
export const LYRICS: Kind<LyricsData> = {
  name: 'Spotify Lyrics',
  d: {
    lines: [
      'City lights in the rear view',
      'Engine humming low and slow',
      'Every signal turning green now',
      'Nowhere else we need to go',
      'Hold the wheel and hold the moment',
      'Midnight drive, the road is ours',
    ],
    at: 2,
  },
  layouts: [
    L('square', 'square', 163, 163, (W, H, d) => lyr(W, H, d, 3)),
    L('wide', 'wide', 238, 114, (W, H, d) => lyr(W, H, d, 3)),
    L('tall', 'tall', 163, 341, (W, H, d) => lyr(W, H, d, 6)),
  ],
}
