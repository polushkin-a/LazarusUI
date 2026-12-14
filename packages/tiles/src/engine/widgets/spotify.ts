// Shared pieces of the Spotify tiles (canon "Block - Spotify Playlists - Queue"): the generated cover, a song's art, the
// loading placeholder, the centred message, the "playing" state line.
import { oklch } from '@lazarus-ui/core'
import { BX, type Css, type FlowNode, G, IC, PT, X } from '../tileSizing/flow'
import type { TileText } from '../text'

const FILL: Css = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }

/** A stable hue from a name (FNV-1a, as the canon's `hue()`), so a cover without art keeps its colour. */
export function spHue(s: string): number {
  let h = 2166136261
  for (const ch of s) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619) >>> 0
  }
  return Math.round(((h % 997) / 997) * 360 * 7) % 360
}

/** The generated-cover colours: a 150° gradient, a lighter orb, near-white ink. */
export function genColors(seed: string) {
  const h = spHue(seed)
  return {
    from: oklch(0.68, 0.14, h),
    to: oklch(0.4, 0.12, (h + 40) % 360),
    orb: oklch(0.84, 0.11, (h + 160) % 360),
    ink: oklch(0.98, 0.012, h),
  }
}

/** A gradient cover with an orb in one corner (`tr` on the wall, `br` in the queue), filling its parent. */
export function genArt(seed: string, corner: 'tr' | 'br' = 'br', css: Css = FILL): FlowNode {
  const c = genColors(seed)
  const orb: Css =
    corner === 'tr'
      ? { right: '-20%', top: '-20%', width: '72%', height: '72%', opacity: 0.5 }
      : { right: '-22%', bottom: '-22%', width: '66%', height: '66%', opacity: 0.55 }
  return G(css, [BX({ position: 'absolute', borderRadius: 9999, backgroundColor: c.orb, ...orb })], {
    grad: { c: [c.from, c.to], s: [0.25, 0], e: [0.75, 1] },
  })
}

/** A song's / playlist's square art: the image when there is one, else the generated cover. */
export function coverArt(uri: string | undefined, seed: string, size: number, radius: number, opacity = 1): FlowNode {
  const box: Css = { width: size, height: size, borderRadius: radius, overflow: 'hidden', opacity }
  return uri ? BX(box, { img: uri }) : G(box, [genArt(seed)])
}

/** A loading placeholder (canon skeleton: opacity .45 ↔ 1, 1.4 s), staggered by `delay` ms. */
export const skel = (css: Css, delay = 0): FlowNode =>
  BX({ backgroundColor: 'var(--s3)', ...css }, { anim: 'skel', delay })

/** A centred message filling the tile (canon `msg`): an icon in an --s2 circle, a title and a line under it. */
export function tileMsg(cw: number, ch: number, icon: string, title: string, sub?: string): FlowNode {
  const big = cw >= 4 && ch >= 4
  const tiny = cw < 2 || ch < 2
  const circle = big ? 72 : tiny ? 30 : 48
  return G({ ...FILL, padding: 10, alignItems: 'center', justifyContent: 'center', gap: tiny ? 4 : 8 }, [
    G(
      {
        width: circle,
        height: circle,
        borderRadius: circle / 2,
        backgroundColor: 'var(--s2)',
        alignItems: 'center',
        justifyContent: 'center',
      },
      [IC(icon, big ? 34 : tiny ? 18 : 24, 'var(--on-var)')],
    ),
    X(title, { ff: 'uiBold', fs: big ? 19 : tiny ? 12 : 14.5, fw: 700, ls: -0.2, c: 'var(--on)', ta: 'center' }),
    sub && !tiny ? X(sub, { fs: 12.5, lh: 17, c: 'var(--on-var)', ta: 'center' }, { css: { maxWidth: 220 } }) : null,
  ])
}

/** "PLAYING" / "PAUSED" with the moving equaliser or a pause glyph (the queue's now card). */
export function nowState(playing: boolean, tx: TileText): FlowNode {
  const c = playing ? 'var(--primary)' : 'var(--on-var)'
  return G({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 14 }, [
    playing ? PT('eq', c) : IC('pause', 16, c),
    X(playing ? tx.playing : tx.paused, { ff: 'uiBold', fs: 11, fw: 700, ls: 0.77, c }),
  ])
}
