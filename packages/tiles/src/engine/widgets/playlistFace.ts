// A playlist cover's face: artwork, Liked Songs / DJ from tokens, a game's capsule with its markers, or a generated
// gradient with a glyph (and the name on big covers).
import { initials } from '../steamLayout'
import { BX, type Css, type FlowNode, G, IC, X } from '../tileSizing/flow'
import type { TileText } from '../text'
import type { PlaylistItem } from './playlists'
import { genArt } from './spotify'

export const FILL: Css = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }
// A generated cover's glyph, by what the list is (Spotify's own list names).
const glyphOf = (title: string) =>
  /Radio/.test(title)
    ? 'radio'
    : /^This Is/.test(title)
      ? 'person'
      : /Discover/.test(title)
        ? 'explore'
        : /Release Radar/.test(title)
          ? 'new_releases'
          : /Mix/.test(title)
            ? 'auto_awesome'
            : 'queue_music'

const inkText = (fs: number, c: string, ls: number) => ({
  ff: 'uiBold',
  fs,
  fw: 800,
  ls: ls * fs,
  lh: Math.round(fs * 1.05),
  c,
})

/** A game cover: a square crop of its capsule, or its initials on the name gradient (the name over a scrim on covers
 * ≥ 90 px), and the Game markers: not installed (veiled, download corner), running (live pill), downloading (bar). */
function gameFace(it: PlaylistItem, c: number, inside: boolean): FlowNode[] {
  const g = it.game as NonNullable<PlaylistItem['game']>
  const cin = Math.max(7, Math.round(c * 0.08))
  const tfs = Math.max(11, Math.round(c * 0.12))
  const ink = '#f7f6fb'
  const drawn = [
    G({ ...FILL, alignItems: 'center', justifyContent: 'center' }, [
      genArt(it.title, 'tr'),
      X(initials(it.title), { ff: 'uiBold', fs: Math.round(c * 0.38), fw: 800, c: ink }),
    ]),
    ...(inside
      ? [
          BX(FILL, { grad: { c: ['rgba(14, 12, 22, 0)', 'rgba(14, 12, 22, 0.82)'], at: [0.45, 1] } }),
          X(it.title, inkText(tfs, ink, -0.03), {
            lc: 2,
            css: { position: 'absolute', left: cin, right: cin, bottom: cin },
          }),
        ]
      : []),
  ]
  const nodes: (FlowNode | null)[] = [
    it.cover ? BX(FILL, { img: it.cover, imgAlt: drawn }) : G(FILL, drawn),
    ...(g.off
      ? [
          BX({ ...FILL, backgroundColor: 'var(--s1)', opacity: 0.55 }),
          G(
            {
              position: 'absolute',
              right: 6,
              top: 6,
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: 'var(--s1)',
              alignItems: 'center',
              justifyContent: 'center',
            },
            [IC('download', 16, 'var(--on)')],
          ),
        ]
      : []),
    g.running
      ? G(
          {
            position: 'absolute',
            left: 6,
            top: 6,
            height: 22,
            minWidth: 22,
            borderRadius: 11,
            backgroundColor: 'var(--ok)',
            alignItems: 'center',
            justifyContent: 'center',
          },
          [BX({ width: 7, height: 7, borderRadius: 3.5, backgroundColor: 'var(--on-status)' }, { anim: 'skel' })],
        )
      : null,
    g.dl !== undefined
      ? G(
          {
            position: 'absolute',
            left: 6,
            right: 6,
            bottom: 6,
            height: 5,
            borderRadius: 3,
            backgroundColor: 'var(--s1)',
            overflow: 'hidden',
          },
          [BX({ height: 5, width: `${g.dl}%`, borderRadius: 3, backgroundColor: 'var(--primary)' })],
        )
      : null,
  ]
  return nodes.filter((n): n is FlowNode => !!n)
}

/** One cover's face: artwork, or Liked Songs / DJ from tokens, or a gradient with a glyph (and its name once the cover
 * is ≥ 90 px and has no label under it). */
export function face(it: PlaylistItem, c: number, inside: boolean, tx: TileText): FlowNode[] {
  if (it.special === 'liked')
    return [
      G({ ...FILL, backgroundColor: 'var(--primary)', alignItems: 'center', justifyContent: 'center' }, [
        IC('favorite', Math.round(c * 0.44), 'var(--on-primary)'),
      ]),
    ]
  if (it.special === 'dj') {
    const fs = Math.round(c * 0.38)
    return [
      G({ ...FILL, backgroundColor: 'var(--tc)', alignItems: 'center', justifyContent: 'center' }, [
        X(tx.djMark, { ff: 'monoBold', fs, fw: 800, ls: -0.08 * fs, c: 'var(--tertiary)' }),
      ]),
    ]
  }
  if (it.game) return gameFace(it, c, inside)
  if (it.cover) return [BX(FILL, { img: it.cover })]
  const cin = Math.max(7, Math.round(c * 0.08))
  const tfs = Math.max(11, Math.round(c * 0.12))
  const ink = '#fafaff'
  return [
    G(FILL, [
      genArt(it.title, 'tr'),
      IC(glyphOf(it.title), Math.round(c * (inside ? 0.2 : 0.38)), ink, {
        css: { position: 'absolute', left: cin, top: cin },
      }),
      inside
        ? X(it.title, inkText(tfs, ink, -0.035), {
            lc: 3,
            css: { position: 'absolute', left: cin, right: cin, bottom: cin },
          })
        : null,
    ]),
  ]
}
