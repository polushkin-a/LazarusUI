// How far the screen's own things (a notch, the status bar, the home indicator) reach in from its edges. React Native
// has no way to ask that is the same on every platform, so the app tells the VesselProvider.
import { createContext, useContext } from 'react'
import type { Insets, ViewStyle } from 'react-native'

export const InsetsContext = createContext<Insets | undefined>(undefined)

/** The insets of the nearest VesselProvider that has them; all 0 without one. */
export function useInsets(): Required<Insets> {
  const { top = 0, right = 0, bottom = 0, left = 0 } = useContext(InsetsContext) ?? {}
  return { top, right, bottom, left }
}

/** Padding that keeps clear of what `insets` leaves over. Sides without any stay out, so that they never hide a
 * `padding` of the caller's. */
export function insetPadding({ top = 0, right = 0, bottom = 0, left = 0 }: Insets): ViewStyle {
  return {
    ...(top > 0 && { paddingTop: top }),
    ...(right > 0 && { paddingRight: right }),
    ...(bottom > 0 && { paddingBottom: bottom }),
    ...(left > 0 && { paddingLeft: left }),
  }
}
