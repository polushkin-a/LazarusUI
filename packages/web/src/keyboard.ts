import { useSyncExternalStore } from 'react'

const never = () => () => {}
const onIphone = () => /^iP(hone|od)/.test(navigator.platform)

/** The `inputMode` of a field for a number that is at least `min`: the decimal pad of an iPhone has no minus, so a field
 * that takes negative numbers gets the full keyboard there. */
export function useNumberMode(min: number): 'decimal' | 'text' {
  const iphone = useSyncExternalStore(never, onIphone, () => false)
  return iphone && min < 0 ? 'text' : 'decimal'
}
