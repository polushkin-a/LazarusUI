// Test helper: react-native-web reports `onLayout` through a ResizeObserver, which happy-dom lacks. This calls the
// handler it hangs on the node directly, with the size a test wants.
import { act } from '@testing-library/react'

type LayoutNode = Element & { __reactLayoutHandler?: (e: unknown) => void }

/** Fires `onLayout` on `el` (and, with `deep`, on every node below it that listens) at `width` × `height`, `y` down. */
export function layout(el: Element, width: number, height: number, deep = false, y = 0): void {
  const nodes = [el, ...(deep ? Array.from(el.querySelectorAll('*')) : [])] as LayoutNode[]
  act(() => {
    for (const n of nodes)
      n.__reactLayoutHandler?.({ nativeEvent: { layout: { x: 0, y, width, height, left: 0, top: 0 } } })
  })
}
