// Geometry of the Spotify Playlists wall and Queue — canon "Block - Spotify Playlists - Queue" (tiles.js
// `LZT.playlists` / `LZT.queue`), shared by every renderer so a 4×4 wall is the same on the phone and the PC.

export interface WallLayout {
  /** Covers per row / column on one page. */
  cols: number
  rows: number
  /** Cover side, px. */
  c: number
  gap: number
  /** The page grid's top-left inside the tile — the grid is centred. */
  gx: number
  gy: number
  /** Cover corner radius. */
  cr: number
  /** Height reserved under each cover for its name (0 = no names). */
  labH: number
  pages: number
  /** Page dots (more than one page and the tile is ≥ 2 cells both ways) and their row's top. */
  dots: boolean
  dotT: number
  /** "3/38" pill instead of dots on a 1-cell-thick tile; its right / top. */
  counter: boolean
  cntR: number
  cntT: number
}

/** The wall at `cw`×`ch` cells, `W`×`H` px, for `n` playlists. 1×1 is one full-bleed cover per page; from 4×4
 * (both sides ≥ 4) each cover spans 2×2 cells; names go under the covers once a cover reaches 120 px. */
export function wallLayout(cw: number, ch: number, W: number, H: number, n: number): WallLayout {
  if (cw === 1 && ch === 1)
    return {
      cols: 1,
      rows: 1,
      c: Math.min(W, H),
      gap: 0,
      gx: 0,
      gy: 0,
      cr: 0,
      labH: 0,
      pages: Math.max(1, n),
      dots: false,
      dotT: 0,
      counter: n > 1,
      cntR: 6,
      cntT: H - 28,
    }
  const big = cw >= 4 && ch >= 4
  const thin = Math.min(cw, ch) === 1
  const s = big ? 2 : 1
  const cols = Math.max(1, Math.floor(cw / s))
  const rows = Math.max(1, Math.floor(ch / s))
  const p = 10
  const gap = big ? 12 : 8
  const pages = Math.max(1, Math.ceil(n / (cols * rows)))
  const dotsH = !thin && pages > 1 ? 18 : 0
  const cntW = thin && pages > 1 ? 48 : 0
  const fit = (labH: number) =>
    Math.floor(
      Math.min((W - 2 * p - cntW - (cols - 1) * gap) / cols, (H - 2 * p - dotsH - (rows - 1) * gap) / rows - labH),
    )
  let labH = 0
  let c = fit(0)
  if (c >= 120) {
    labH = 28
    c = fit(labH)
  }
  const gw = cols * c + (cols - 1) * gap
  const gh = rows * (c + labH) + (rows - 1) * gap
  const gy = Math.round((H - gh - dotsH) / 2)
  const gx = Math.round((W - cntW - gw) / 2)
  return {
    cols,
    rows,
    c,
    gap,
    gx,
    gy,
    cr: c >= 120 ? 16 : 12,
    labH,
    pages,
    dots: dotsH > 0,
    dotT: gy + gh + Math.round((H - gy - gh - 20) / 2),
    counter: cntW > 0,
    cntR: 8,
    cntT: Math.round((H - 22) / 2),
  }
}

/** Which page dots to draw: at most 7, windowed round the current page; the window's outer dots shrink when
 * there are more pages past them. */
export function wallDots(pages: number, pg: number): { i: number; on: boolean; edge: boolean }[] {
  const MAX = 7
  let a = 0
  let b = pages - 1
  if (pages > MAX) {
    a = Math.max(0, Math.min(pg - 3, pages - MAX))
    b = a + MAX - 1
  }
  const out = []
  for (let i = a; i <= b; i++)
    out.push({ i, on: i === pg, edge: pages > MAX && ((i === a && a > 0) || (i === b && b < pages - 1)) })
  return out
}
