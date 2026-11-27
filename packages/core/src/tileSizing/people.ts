// Single-item kinds (canon «Tile sizing» §03, `tile-sizing.js` round 11): a Steam friend, a Steam game and an action.
// The art scales with the box; text never sits on the art and drops before it clips.
import { type Kind, L } from './kind'
import { EF, fits, fitName, fitT, I, nLines, R, T, type TileNode, tw } from './nodes'
import { avatar, GR, ON_ART, statusDot } from './parts'

export interface FriendData {
  ini: string
  hue: number
  name: string
  st: string
  game: string
}
const face = (x: number, y: number, a: number, d: FriendData) => [
  ...avatar(x, y, a, [d.ini, d.hue]),
  statusDot(x, y, a),
]
const ok = { c: 'var(--ok)' } as const

export const FRIEND: Kind<FriendData> = {
  name: 'Steam Friend',
  d: { ini: 'K', hue: 265, name: 'Kestrel', st: 'In game', game: 'Hollow Reach' },
  layouts: [
    L('avatar', 'square', 52, 52, (W, H, d) => {
      const a = Math.min(W, H) - 12
      return face((W - a) / 2, (H - a) / 2, a, d)
    }),
    L('row', 'wide', 114, 52, (W, H, d) => {
      const a = 32
      const x1 = 6 + a + 8
      const w1 = W - x1 - 6
      const g2 = fits(d.game, w1, 18, 14) ? d.game : fits(d.st, w1, 18, 14) ? d.st : ''
      return [
        ...face(6, (H - a) / 2, a, d),
        T(x1, 6, w1, 20, fitName(d.name, w1, 1, 14, false), { fw: 800 }),
        T(x1, 26, w1, 20, g2, ok),
      ]
    }),
    L('square', 'square', 114, 114, (W, H, d) => {
      const a = Math.min(W - 40, H - 58)
      const y0 = (H - (a + 46)) / 2
      const g2 = fits(d.game, W - 16, 18, 14) ? d.game : d.st
      return [
        ...face((W - a) / 2, y0, a, d),
        T(8, y0 + a + 6, W - 16, 20, d.name, { fw: 800, ta: 'center' }),
        T(8, y0 + a + 26, W - 16, 18, g2, { ...ok, ta: 'center' }),
      ]
    }),
    L('wide', 'wide', 176, 114, (W, H, d) => {
      const a = Math.min(H - 20, W * 0.38)
      const x1 = 10 + a + 12
      const w1 = W - x1 - 10
      const gt = fitT(d.game, w1, 36, 14, 2)
      const y0 = (H - (40 + (gt ? gt.lc * 16.1 + 2 : 0))) / 2
      return [
        ...face(10, (H - a) / 2, a, d),
        T(x1, y0, w1, 22, d.name, { fs: fits(d.name, w1, 22, 16) ? 16 : 14, fw: 800 }),
        T(x1, y0 + 22, w1, 18, d.st, ok),
        ...(gt ? [T(x1, y0 + 40, w1, gt.lc * 16.1 + 2, d.game, { c: 'var(--on-var)', lc: gt.lc })] : []),
      ]
    }),
    L('tall', 'tall', 114, 176, (W, H, d) => {
      const gt = fitT(d.game, W - 16, 36, 14, 2)
      const th = 40 + (gt ? gt.lc * 16.1 + 4 : 0)
      const a = Math.min(W - 28, H - 24 - th)
      const y0 = (H - (a + 8 + th)) / 2
      const ty = y0 + a + 8
      return [
        ...face((W - a) / 2, y0, a, d),
        T(8, ty, W - 16, 22, d.name, { fs: 16, fw: 800, ta: 'center' }),
        T(8, ty + 22, W - 16, 18, d.st, { ...ok, ta: 'center' }),
        ...(gt
          ? [T(8, ty + 40, W - 16, gt.lc * 16.1 + 4, d.game, { c: 'var(--on-var)', ta: 'center', lc: gt.lc })]
          : []),
      ]
    }),
  ],
}

export interface GameData {
  name: string
  hrs: string
}
/** Placeholder art: the initials on the hue; the title is printed once, below or beside it, never on it. */
const gArt = (x: number, y: number, w: number, h: number, d: GameData, r: number): TileNode[] => [
  R(x, y, w, h, GR(280), r),
  ...(Math.min(w, h) >= 30
    ? [
        T(
          x,
          y,
          w,
          h,
          d.name
            .split(' ')
            .map((s) => s[0])
            .join('')
            .slice(0, 2),
          { mono: true, fs: Math.max(14, Math.min(28, Math.min(w, h) * 0.3)), fw: 800, ta: 'center', c: ON_ART },
        ),
      ]
    : []),
]
/** The title: one line → two when the height allows (h2 = what it may take) → one line with an ellipsis. */
function gTitle(name: string, w: number, h2: number) {
  const f = EF(14)
  const n = nLines(name, w * 0.85, f)
  const x2 = f * 1.2 + 4
  return n === 2 && h2 >= x2 ? { lc: 2, h: x2 } : { lc: 1, h: 0 }
}
const artL = (W: number, H: number, d: GameData, r: number) => gArt(5, 5, W - 10, H - 10, d, r - 5)
const hrs = { mono: true, c: 'var(--on-var)' } as const

export const GAME: Kind<GameData> = {
  name: 'Steam Game',
  d: { name: 'Hollow Reach', hrs: '214 h' },
  layouts: [
    L('art', 'square', 52, 52, (W, H, d, c) => artL(W, H, d, c.R)),
    L('art', 'tall', 52, 114, (W, H, d, c) => artL(W, H, d, c.R)),
    L('art', 'column', 52, 176, (W, H, d, c) => artL(W, H, d, c.R)),
    L('row', 'wide', 114, 52, (W, H, d, c) => {
      const a = H - 12
      const x1 = 6 + a + 8
      const w1 = W - x1 - 6
      const t1 = fitT(d.name, w1, H - 8, 14, 2)
      return [
        ...gArt(6, 6, a, a, d, Math.min(12, c.R - 6)),
        ...(t1 ? [T(x1, 4, w1, H - 8, d.name, { fs: t1.fs, fw: 700, lc: t1.lc })] : []),
      ]
    }),
    L('row', 'strip', 176, 52, (W, H, d, c) => {
      const a = H - 12
      const x1 = 6 + a + 10
      const w1 = W - x1 - 8
      return [
        ...gArt(6, 6, a, a, d, Math.min(12, c.R - 6)),
        T(x1, 6, w1, 20, d.name, { fw: 700 }),
        T(x1, 26, w1, 20, d.hrs, hrs),
      ]
    }),
    L('square', 'square', 114, 114, (W, H, d, c) => {
      const gt = gTitle(d.name, W - 20, H - 12 - 46 - 34)
      const ah = H - 12 - 46 - gt.h
      const th = 20 + gt.h
      return [
        ...gArt(6, 6, W - 12, ah, d, c.R - 6),
        T(10, ah + 10, W - 20, th, d.name, { fw: 700, lc: gt.lc, lh: 1.2 }),
        T(10, ah + 10 + th, W - 20, 18, d.hrs, hrs),
      ]
    }),
    L('wide', 'wide', 176, 114, (W, H, d, c) => {
      const ah = H - 12 - 30
      const hw = tw(d.hrs, 14, true) + 6
      return [
        ...gArt(6, 6, W - 12, ah, d, c.R - 6),
        T(10, ah + 10, W - 30 - hw, 22, d.name, { fw: 700 }),
        T(W - 10 - hw, ah + 10, hw, 22, d.hrs, { ...hrs, ta: 'right' }),
      ]
    }),
    L('tall', 'tall', 114, 176, (W, H, d, c) => {
      const ah = H - 12 - 48
      const lbl = fits(`${d.hrs} played`, W - 20, 18, 14) ? `${d.hrs} played` : d.hrs
      return [
        ...gArt(6, 6, W - 12, ah, d, c.R - 6),
        T(10, ah + 10, W - 20, 20, d.name, { fw: 700, ta: 'center' }),
        T(10, ah + 30, W - 20, 18, lbl, { c: 'var(--on-var)', ta: 'center' }),
      ]
    }),
  ],
}

/** An action tile: what it does, its target, its glyph. */
export type ActionData = [string, string, string]
export const ACTION: Kind<ActionData> = {
  name: 'Action',
  d: ['Launch application', 'OBS Studio', 'rocket_launch'],
  layouts: [
    L('compact', 'square', 52, 52, (W, H, d) => [I((W - 26) / 2, (H - 26) / 2, 26, d[2], 'var(--primary)')]),
    L('full', 'square', 114, 114, (W, H, d) => {
      const t1 = fitT(d[1], W - 16, 38, 14, 2)
      return [
        R((W - 48) / 2, H / 2 - 38, 48, 48, 'var(--pc)', 16),
        I((W - 28) / 2, H / 2 - 28, 28, d[2], 'var(--on-pc)'),
        ...(t1
          ? [T(8, H / 2 + 16, W - 16, 38, d[1], { fs: t1.fs, fw: 700, ta: 'center', lc: t1.lc, ai: 'flex-start' })]
          : []),
      ]
    }),
    L('wide', 'wide', 114, 52, (W, H, d) => {
      const t1 = fitT(d[1], W - 50, H - 4, 14, 2)
      return [
        I(10, (H - 24) / 2, 24, d[2], 'var(--primary)'),
        ...(t1 ? [T(42, 2, W - 50, H - 4, d[1], { fs: t1.fs, fw: 700, lc: t1.lc })] : []),
      ]
    }),
    L('strip', 'strip', 176, 52, (W, H, d) => {
      const x1 = 56
      const w1 = W - x1 - 10
      const two = fits(d[1], w1, 20, 14) && fits(d[0], w1, 20, 14)
      const t1 = two ? null : fitT(d[1], w1, H - 8, 14, 2)
      return [
        R(6, 6, 40, 40, 'var(--pc)', 14),
        I(15, 15, 22, d[2], 'var(--on-pc)'),
        ...(two
          ? [T(x1, 6, w1, 20, d[1], { fw: 700 }), T(x1, 26, w1, 20, d[0], { c: 'var(--on-var)' })]
          : t1
            ? [T(x1, 4, w1, H - 8, d[1], { fs: t1.fs, fw: 700, lc: t1.lc })]
            : []),
      ]
    }),
  ],
}
