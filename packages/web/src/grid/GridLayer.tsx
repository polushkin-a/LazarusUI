import { GuideCell, GuidesLayer } from './GridCanvas.styles'

/** The cell guides under the tiles. Clicking one (empty grid space) clears the selection. */
export function GridLayer({ cols, rows, cell, gap }: { cols: number; rows: number; cell: number; gap: number }) {
  return (
    <GuidesLayer className="lz-grid-guides" $cols={cols} $rows={rows} $cell={cell} $gap={gap}>
      {Array.from({ length: cols * rows }).map((_, i) => (
        <GuideCell key={i} className="lz-guide-cell" />
      ))}
    </GuidesLayer>
  )
}
