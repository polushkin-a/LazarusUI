/**
 * Grid geometry — the single source of truth for how a dashboard's cells are sized, shared by the
 * server (computes the fit on device connect), the PC preview, and the phone.
 *
 * The model: `cell` (px) is the one knob the user turns (a slider). Everything else is derived from
 * it and the area available for the grid. Columns/rows are "as many whole cells as fit", the block
 * is centered in the frame, and anything past the visible rows overflows to the next page.
 *
 * When a real phone connects it sends the area it actually has; the server keeps the current
 * columns×rows and recomputes `cell` to the largest that fills that real area — so the picture on
 * the PC matches the phone instead of guessing at 402×874.
 */

/** The widest gap between cells (px), reached from cell 78 up; chrome that sits "one gap" off the grid uses it. */
export const GRID_GAP = 16
const GAP_MIN = 10

/** Mandatory gutter (px) kept on every side of the grid, so cells never touch the frame edge. */
export const GRID_PAD = 16

/** Cell-size slider bounds (px): 5 tiles across the base phone (`DEFAULT_FRAME`, 308 px for cells) down to 1
 * (docs/design/TILE_SIZING.md §1). The auto-fit on device connect is clamped to this range too. */
export const CELL_MIN = 52
export const CELL_MAX = 308

/** The gap follows the cell (a fixed 16 would eat a third of a small cell): cell / 5, within 10–16. */
export function gapFor(cell: number): number {
  return Math.max(GAP_MIN, Math.min(GRID_GAP, Math.round(cell / 5)))
}

/** A tile's corner radius at this cell: 30 % of it, at most 32. Inner plates go concentric (radius − inset). */
export function radiusFor(cell: number): number {
  return Math.min(32, Math.round(0.3 * cell))
}

/** A cell size inside the slider range — for values saved under older bounds. */
export function clampCellSize(cell: number): number {
  return Math.max(CELL_MIN, Math.min(CELL_MAX, Math.round(cell)))
}

/**
 * The area (px) available for the grid itself — screen minus the phone's own chrome/safe-areas.
 * `screen*` sizes the preview shell; `grid*` is what cells are fitted into.
 */
export interface DeviceFrame {
  screenW: number
  screenH: number
  gridW: number
  gridH: number
  /** The device's safe-area insets (status bar, camera cutout, navigation bar) — lets a preview lay the
   * phone's chrome out exactly as the phone does. Absent from older clients. */
  safe?: SafeInsets
}

export interface SafeInsets {
  top: number
  right: number
  bottom: number
  left: number
}

/**
 * Default frame with no phone connected. gridW/gridH are tuned so the default cell (64) yields
 * exactly a 4×8 grid — the documented starting dashboard.
 */
export const DEFAULT_FRAME: DeviceFrame = { screenW: 402, screenH: 874, gridW: 340, gridH: 664 }

export const DEFAULT_CELL = 64
export const DEFAULT_COLS = 4
export const DEFAULT_ROWS = 8

/**
 * How long a dragged tile must dwell at a screen/frame edge before the page flips (ms). Shared so the
 * cross-page-flip timing — and the edge cue animation that fills over it — is identical on both clients.
 */
export const EDGE_DWELL_MS = 200

/** How many whole `cell`-sized cells (with `gap` between) fit into `dim` px. At least 1. */
export function fitCount(dim: number, cell: number, gap: number = gapFor(cell)): number {
  return Math.max(1, Math.floor((dim + gap) / (cell + gap)))
}

/** Pixel size of an n-cell span (n cells + n-1 gaps). */
export function spanPx(n: number, cell: number, gap: number = gapFor(cell)): number {
  return n * cell + (n - 1) * gap
}

/** Largest integer cell size that fits `cols`×`rows` into `gridW`×`gridH`, clamped to the slider range. The gap
 * grows with the cell, so this walks down from the top instead of solving for it. */
export function maxCellFor(cols: number, rows: number, gridW: number, gridH: number, gap?: number): number {
  const w = gridW - 2 * GRID_PAD
  const h = gridH - 2 * GRID_PAD
  for (let c = CELL_MAX; c > CELL_MIN; c--) {
    const g = gap ?? gapFor(c)
    if (spanPx(cols, c, g) <= w && spanPx(rows, c, g) <= h) return c
  }
  return CELL_MIN
}

/**
 * The same device turned 90°: screen and grid dimensions swap, so gridDims flips (portrait 4×8 becomes
 * landscape 8×4) with no other change to the cell math. Clients rotate the frame — the phone from its own
 * orientation, the PC from a preview toggle — then refit the one layout into the new shape. Safe insets are
 * dropped: which edge the status bar / cutout lands on depends on the way the device turns.
 */
export function rotateFrame(frame: DeviceFrame): DeviceFrame {
  return { screenW: frame.screenH, screenH: frame.screenW, gridW: frame.gridH, gridH: frame.gridW }
}

/** Columns×rows a `cell` yields in a frame's grid area (after the mandatory gutter on each side). */
export function gridDims(frame: DeviceFrame, cell: number): { cols: number; rows: number } {
  return {
    cols: fitCount(frame.gridW - 2 * GRID_PAD, cell),
    rows: fitCount(frame.gridH - 2 * GRID_PAD, cell),
  }
}
