// Geometry of the Spotify Playlists wall and Queue — canon "Block - Spotify Playlists - Queue" (tiles.js
// `LZT.playlists` / `LZT.queue`), shared by every renderer so a 4×4 wall is the same on the phone and the PC.

export interface WallLayout {
  /** Covers per row / column on one page. */
  cols: number
  rows: number
  /** Cover width and height, px (equal on a square wall). */
  c: number
  h: number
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
      h: Math.min(W, H),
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
    h: c,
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

/**
 * A wall of covers that aren't square — `ar` = height / width (Steam capsules 2:3 → 1.5, headers 460×215 →
 * 0.467). Which grid fills the tile best depends on the shape, not on the cell count, so it tries every grid
 * (1–10 × 1–12) and keeps the one covering the most of the tile with covers whose short side is ≥ 48 px (a
 * 1-cell-thick tile can't reach that: it takes the best fill regardless) and a long side softly ≤ 180 px; ties go
 * to more covers. No names under
 * the covers — Steam art carries the title. 1×1 is one full-bleed cover per page, like the square wall.
 */
export function coverWall(cw: number, ch: number, W: number, H: number, n: number, ar: number): WallLayout {
  if (cw === 1 && ch === 1) return { ...wallLayout(1, 1, W, H, n), c: W, h: H }
  const big = cw >= 4 && ch >= 4
  const thin = Math.min(cw, ch) === 1
  const p = 10
  const gap = big ? 12 : 8
  const plan = (dotsH: number, cntW: number) => {
    const aw = W - 2 * p - cntW
    const ah = H - 2 * p - dotsH
    let best = { cols: 1, rows: 1, c: 1, sc: -1 }
    for (const strict of [true, false]) {
      for (let cols = 1; cols <= 10; cols++)
        for (let rows = 1; rows <= 12; rows++) {
          const c = Math.floor(Math.min((aw - (cols - 1) * gap) / cols, (ah - (rows - 1) * gap) / rows / ar))
          const short = Math.min(c, c * ar)
          if (c < 1 || (strict && short < 48)) continue
          // Fill, minus a soft cap past a 180 px long side (else 3 giant capsules beat 12 good ones).
          const long = Math.max(c, c * ar)
          const sc = (cols * rows * c * c * ar) / (aw * ah) - Math.max(0, long - 180) / 200 + cols * rows * 1e-6
          if (sc > best.sc) best = { cols, rows, c, sc }
        }
      if (best.sc >= 0) break
    }
    return best
  }
  let g = plan(0, 0)
  let pages = Math.max(1, Math.ceil(n / (g.cols * g.rows)))
  const dotsH = !thin && pages > 1 ? 18 : 0
  const cntW = thin && pages > 1 ? 48 : 0
  if (dotsH || cntW) {
    g = plan(dotsH, cntW)
    pages = Math.max(1, Math.ceil(n / (g.cols * g.rows)))
  }
  const h = Math.round(g.c * ar)
  const gw = g.cols * g.c + (g.cols - 1) * gap
  const gh = g.rows * h + (g.rows - 1) * gap
  const gy = Math.round((H - gh - dotsH) / 2)
  return {
    cols: g.cols,
    rows: g.rows,
    c: g.c,
    h,
    gap,
    gx: Math.round((W - cntW - gw) / 2),
    gy,
    cr: Math.min(g.c, h) >= 120 ? 16 : 12,
    labH: 0,
    pages,
    dots: dotsH > 0,
    dotT: gy + gh + Math.round((H - gy - gh - 20) / 2),
    counter: cntW > 0,
    cntR: 8,
    cntT: Math.round((H - 22) / 2),
  }
}

/** One cover placed on a mosaic page: item index, span `k` units, at unit row `r` / column `c`, `cc` × `ch` px. */
export interface MosaicCover {
  i: number
  k: number
  r: number
  c: number
  cc: number
  ch: number
}
export interface WallMosaic {
  /** Unit grid (columns × rows) and the unit's width / height, px. */
  UC: number
  UR: number
  u: number
  uh: number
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
 * Only for tiles ≥ 2 cells both ways (thinner ones keep the plain grid). `ar` = a unit's height / width for covers
 * that aren't square (Steam capsules 1.5); the 54–96 px bounds then hold for the unit's short side.
 */
export function wallMosaic(W: number, H: number, ids: string[], ar = 1): WallMosaic {
  const p = 10
  const g = 8
  const plan = (dotsH: number) => {
    const aw = W - 2 * p
    const ah = H - 2 * p - dotsH
    let best: { UC: number; UR: number; u: number; sc: number } | null = null
    for (let UC = 2; UC <= 8; UC++)
      for (let UR = 2; UR <= 12; UR++) {
        const u = Math.floor(Math.min((aw - (UC - 1) * g) / UC, (ah - (UR - 1) * g) / UR / ar))
        const short = Math.min(u, Math.round(u * ar))
        if (short < 54 || short > 96) continue
        const fill = ((UC * u + (UC - 1) * g) * (UR * Math.round(u * ar) + (UR - 1) * g)) / (aw * ah)
        const sc = fill - Math.abs(short - 70) / 2000
        if (!best || sc > best.sc) best = { UC, UR, u, sc }
      }
    return best ?? { UC: 2, UR: 2, u: Math.floor(Math.min((aw - g) / 2, (ah - g) / 2 / ar)) }
  }
  const pack = (UC: number, UR: number, u: number) => {
    const uh = Math.round(u * ar)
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
      page.push({ i, k, r: at[0], c: at[1], cc: k * u + (k - 1) * g, ch: k * uh + (k - 1) * g })
    })
    return pages
  }
  // Room for the dots when a second page is likely; if big covers spill onto one anyway, re-plan with the room.
  let dotsH = 0
  let { UC, UR, u } = plan(0)
  if (Math.ceil(ids.length / (UC * UR)) > 1 || ids.length > UC * UR - 3) {
    dotsH = 18
    ;({ UC, UR, u } = plan(dotsH))
  }
  let pages = pack(UC, UR, u)
  if (pages.length > 1 && !dotsH) {
    dotsH = 18
    ;({ UC, UR, u } = plan(dotsH))
    pages = pack(UC, UR, u)
  }
  if (pages.length < 2) dotsH = 0
  const uh = Math.round(u * ar)
  const gw = UC * u + (UC - 1) * g
  const gh = UR * uh + (UR - 1) * g
  const gy = Math.round((H - gh - dotsH) / 2)
  return {
    UC,
    UR,
    u,
    uh,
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
