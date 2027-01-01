// The public API of @unspoken/vessel-ui-core, name by name: what isn't here (or in ./icons) can change without notice. The parts
// only the renderers need are in ./internal. packages/web/src/api.test.ts keeps it so.

// themes
export { type Palette, type Scheme, type Seed, type Tokens, oklch } from './palettes'
export {
  cellSize,
  createTheme,
  type CreateThemeOptions,
  DEFAULT_PALETTE,
  FONT,
  getTheme,
  GRID,
  level,
  PALETTE_LIST,
  RADII,
  type Shadow,
  SPACING,
  type Theme,
  themeCssVars,
  TYPE,
  zone,
} from './theme'
export { withAlpha } from './color'
export { contrastRatio } from './contrast'

// texts
export { type AppLabels, LABELS, type Labels, type LabelsOf } from './labels'

// icons
export * from './icons'

// the tile grid: sizes, collisions, rules, steps, the chrome around a tile
export {
  CELL_MAX,
  CELL_MIN,
  DEFAULT_CELL,
  DEFAULT_COLS,
  DEFAULT_FRAME,
  DEFAULT_ROWS,
  type DeviceFrame,
  EDGE_DWELL_MS,
  fitCount,
  gapFor,
  GRID_GAP,
  GRID_PAD,
  gridDims,
  maxCellFor,
  radiusFor,
  rotateFrame,
  type SafeInsets,
  spanPx,
} from './grid'
export {
  type Box,
  canSwap,
  compact,
  type CompactMode,
  contentPages,
  findSlot,
  fitsGrid,
  nearestAllowed,
  nearestFreeSlot,
  overlaps,
  pagesUsed,
  refitLayout,
  resolveAndFit,
  resolveCollisions,
} from './collision'
export {
  applyRules,
  type CollisionRules,
  DEFAULT_RULES,
  type DropContext,
  type DropItem,
  dropNew,
  type DropRule,
  keepClear,
  maxPerPage,
  maxSize,
  type MoveDir,
  movePage,
  moveStep,
  previewMove,
  shiftsLocked,
} from './drop'
export {
  nextFlipPage,
  pageOf,
  resizeBy,
  type ResizeCandidate,
  type ResizeEdge,
  resizeStep,
  rotateStep,
  snapMove,
  snapResize,
} from './layout'
export {
  ARROW_ICON,
  arrowPairPos,
  arrowPos,
  type Edge,
  EDGES,
  padPos,
  padSize,
  sizeLabel,
  UNDO_MS,
} from './chrome'

// what the controls take and give
export type { DayLimits } from './calendar'
export type { DayRange } from './dayrange'
export type { NumberFormat } from './number'
export type { FloatAlign, FloatSide } from './place'
export type { RangeValue } from './range'
export type { SliderMark } from './ruler'
export type { SortBy, SortValue } from './table'
export type { TimeLimits } from './time'
export { createToaster, type Toaster, type ToastItem, type ToastOptions } from './toaster'
