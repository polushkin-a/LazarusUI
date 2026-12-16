import { act, render, renderHook } from '@testing-library/react'
import { spanPx } from '@lazarus-ui/core'
import { getTheme, TileStateContext } from '@lazarus-ui/native'
import { describe, expect, it } from 'vitest'
import { frameTile } from '../engine'
import { SAMPLE_KINDS } from '../samples'
import { SizedTile } from './SizedTile'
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

describe('useBlockedTiles with SizedTile', () => {
  it('a blocked tile that goes away leaves the set; a host making a new reporter each render is not looped', () => {
    const box = { width: spanPx(2, 52), height: spanPx(2, 52) }
    const f = frameTile(SAMPLE_KINDS.lyrics, box.width, box.height, { cell: 52, scale: 2 })
    expect(f.id).toBe('blocked')
    let renders = 0
    let blocked: ReadonlySet<string> = new Set()
    function Host({ show }: { show: boolean }) {
      const b = useBlockedTiles()
      blocked = b.blocked
      renders++
      return show ? (
        <TileStateContext.Provider value={{ onBlocked: b.report('lyrics') }}>
          <SizedTile t={getTheme('palenight', 'dark')} box={box} frame={f} />
        </TileStateContext.Provider>
      ) : null
    }
    const r = render(<Host show />)
    expect([...blocked]).toEqual(['lyrics'])
    expect(renders).toBeLessThan(5)
    r.rerender(<Host show={false} />)
    expect([...blocked]).toEqual([])
  })
})
