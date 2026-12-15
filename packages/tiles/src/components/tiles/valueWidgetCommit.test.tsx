import { getTheme } from '@lazarus-ui/native'
import { act, render } from '@testing-library/react'
import { Suspense, startTransition, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ValueWidget } from './ValueWidget'

// The value tile is sized for the widest reading it has shown; a render React throws away (here a transition that
// suspends and is never shown) must not make it forget that width.

const seen = vi.hoisted(() => [] as number[])
vi.mock('../useWidgetFrame', async (orig) => {
  const m = await orig<typeof import('../useWidgetFrame')>()
  return {
    ...m,
    useWidgetFrame: ((...a: Parameters<typeof m.useWidgetFrame>) => {
      seen.push((a[2] as { chars: number }).chars)
      return m.useWidgetFrame(...a)
    }) as typeof m.useWidgetFrame,
  }
})

const never = new Promise<never>(() => {})
function Stall(): null {
  throw never
}

describe('ValueWidget', () => {
  it('a reading React throws away never resets the widest width', () => {
    const t = getTheme('palenight', 'dark')
    let set: (s: { label: string; value: number; stall: boolean }) => void = () => {}
    function Host() {
      const [s, setS] = useState({ label: 'A', value: 100, stall: false })
      set = setS
      return (
        <Suspense fallback={null}>
          <ValueWidget t={t} box={{ width: 200, height: 96 }} label={s.label} value={s.value} unit="" />
          {s.stall ? <Stall /> : null}
        </Suspense>
      )
    }
    render(<Host />)
    // Another source, in a transition that suspends: rendered, never shown.
    act(() => startTransition(() => set({ label: 'B', value: 1, stall: true })))
    seen.length = 0
    act(() => set({ label: 'A', value: 5, stall: false }))
    expect(seen.at(-1)).toBe(3) // still sized for "100"
  })
})
