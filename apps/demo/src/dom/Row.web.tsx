// The wrapper around a specimen of the parity table: a wrapping row, or a column with `col`.
import type { ReactNode } from 'react'

export const Row = ({ children, col }: { children: ReactNode; col?: boolean }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: col ? 'column' : 'row',
      flexWrap: 'wrap',
      gap: 12,
      alignItems: col ? 'stretch' : 'center',
    }}
  >
    {children}
  </div>
)
