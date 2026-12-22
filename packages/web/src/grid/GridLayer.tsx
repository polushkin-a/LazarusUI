import type { CSSProperties } from 'react'

/** The cell guides under the tiles. Clicking one (empty grid space) clears the selection. */
export function GridLayer({ cols, rows, cell, gap }: { cols: number; rows: number; cell: number; gap: number }) {
  const vars = { '--_cols': cols, '--_rows': rows, '--_cell': `${cell}px`, '--_gap': `${gap}px` } as CSSProperties
  return (
    <div className="vsl-grid-canvas__guides" style={vars}>
      {Array.from({ length: cols * rows }).map((_, i) => (
        <div key={i} className="vsl-grid-canvas__guide" />
      ))}
    </div>
  )
}
