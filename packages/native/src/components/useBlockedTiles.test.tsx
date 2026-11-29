import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useBlockedTiles } from './useBlockedTiles'

describe('useBlockedTiles', () => {
  it('keeps the keys of tiles that report blocked; the same report twice changes nothing', () => {
    const r = renderHook(() => useBlockedTiles())
    act(() => r.result.current.report('a')(true))
    act(() => r.result.current.report('b')(true))
    const before = r.result.current.blocked
    act(() => r.result.current.report('a')(true))
    expect(r.result.current.blocked).toBe(before)
    act(() => r.result.current.report('a')(false))
    expect([...r.result.current.blocked]).toEqual(['b'])
  })
})
