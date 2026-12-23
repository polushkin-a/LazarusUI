// The wrapper around a specimen of the parity table: a wrapping row, or a column with `col`.
import type { ReactNode } from 'react'
import { View } from 'react-native'

export const Row = ({ children, col }: { children: ReactNode; col?: boolean }) => (
  <View
    style={{
      flexDirection: col ? 'column' : 'row',
      flexWrap: col ? 'nowrap' : 'wrap',
      gap: 12,
      alignItems: col ? 'stretch' : 'center',
    }}
  >
    {children}
  </View>
)
