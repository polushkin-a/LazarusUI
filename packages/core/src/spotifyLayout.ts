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

/** One cover placed on a mosaic page: item index, span `k` units, at unit row `r` / column `c`, `cc` px square. */
export interface MosaicCover {
  i: number
  k: number
  r: number
  c: number
  cc: number
}
export interface WallMosaic {
  /** Unit grid (columns × rows) and the unit's side, px. */
  UC: number
  UR: number
  u: number
  gap: number
  gx: number
  gy: number
  pages: MosaicCover[][]
  dots: boolean
  dotT: number
}

/** 0…1 from an id + salt (FNV-1a) — a playlist's mosaic size is fixed by its id. */
const rnd = (id: string, salt: string) => {
  let h = 2166136261
  for (const ch of `${id}:${salt}`) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619) >>> 0
  }
  return (h % 1000) / 1000
}

/**
 * The wall's "Mosaic" option (canon tiles.js `scatter`): covers of mixed size — 1×1, 2×2, rarely 3×3 units —
 * packed edge to edge, first fit, page by page. The unit grid is the one (2–8 × 2–12 units of 54–96 px) that fills
 * the most of the tile; each page opens with its biggest cover; every other cover's size is fixed by its `ids[i]`.
 * Only for tiles ≥ 2 cells both ways (thinner ones keep the plain grid).
 */
export function wallMosaic(W: number, H: number, ids: string[]): WallMosaic {
  const p = 10
  const g = 8
  const plan = (dotsH: number) => {
    const aw = W - 2 * p
    const ah = H - 2 * p - dotsH
    let best: { UC: number; UR: number; u: number; sc: number } | null = null
    for (let UC = 2; UC <= 8; UC++)
      for (let UR = 2; UR <= 12; UR++) {
        const u = Math.floor(Math.min((aw - (UC - 1) * g) / UC, (ah - (UR - 1) * g) / UR))
        if (u < 54 || u > 96) continue
        const fill = ((UC * u + (UC - 1) * g) * (UR * u + (UR - 1) * g)) / (aw * ah)
        const sc = fill - Math.abs(u - 70) / 2000
        if (!best || sc > best.sc) best = { UC, UR, u, sc }
      }
    return best ?? { UC: 2, UR: 2, u: Math.floor(Math.min((aw - g) / 2, (ah - g) / 2)) }
  }
  let { UC, UR, u } = plan(0)
  let dotsH = 0
  if (Math.ceil(ids.length / (UC * UR)) > 1 || ids.length > UC * UR - 3) {
    dotsH = 18
    ;({ UC, UR, u } = plan(dotsH))
  }
  const sh = Math.min(UC, UR)
  const maxK = sh <= 2 ? (UR === 2 && UC >= 4 ? 2 : 1) : sh === 3 ? 2 : 3
  const pages: MosaicCover[][] = []
  let occ: number[][] = []
  let page: MosaicCover[] = []
  const fresh = () => {
    occ = Array.from({ length: UR }, () => Array(UC).fill(0))
    page = []
    pages.push(page)
  }
  const spot = (k: number): [number, number] | null => {
    for (let r = 0; r + k <= UR; r++)
      for (let c = 0; c + k <= UC; c++) {
        let free = true
        for (let a = 0; a < k && free; a++) for (let b = 0; b < k; b++) if (occ[r + a][c + b]) free = false
        if (free) return [r, c]
      }
    return null
  }
  fresh()
  ids.forEach((id, i) => {
    const r0 = rnd(id, 'k')
    let want = page.length === 0 ? maxK : r0 < 0.16 ? 3 : r0 < 0.42 ? 2 : 1
    want = Math.min(want, maxK)
    if (UR <= 2 && page.length > 0) want = 1
    let k = want
    let at: [number, number] | null = null
    for (; k >= 1; k--) {
      at = spot(k)
      if (at) break
    }
    if (!at) {
      fresh()
      k = want
      at = spot(k) as [number, number]
    }
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) occ[at[0] + a][at[1] + b] = 1
    page.push({ i, k, r: at[0], c: at[1], cc: k * u + (k - 1) * g })
  })
  if (pages.length < 2) dotsH = 0
  const gw = UC * u + (UC - 1) * g
  const gh = UR * u + (UR - 1) * g
  const gy = Math.round((H - gh - dotsH) / 2)
  return {
    UC,
    UR,
    u,
    gap: g,
    gx: Math.round((W - gw) / 2),
    gy,
    pages,
    dots: dotsH > 0,
    dotT: gy + gh + Math.round((H - gy - gh - 20) / 2),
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
