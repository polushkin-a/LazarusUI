// The columns of Table.
import type { ReactNode } from 'react'
import type { SortValue } from '@unspoken/vessel-ui-core'

export interface TableColumn<Row> {
  /** Names the column: in `sort`, and the field of a row it shows unless `value` says otherwise. */
  key: string
  title: string
  /** What the cell shows as text and sorts by. Default: `row[key]`. */
  value?: (row: Row) => SortValue
  /** What the cell shows, when it isn't the text of `value`. */
  render?: (row: Row) => ReactNode
  /** Default `start`; numbers read best at the `end`. */
  align?: 'start' | 'center' | 'end'
  /** Points. Columns without one share what is left. */
  width?: number
  /** Least width of a column without a `width`. Default 96. */
  minWidth?: number
  /** Its head sorts by it: up, down, and back to the order of `rows`. */
  sortable?: boolean
}
