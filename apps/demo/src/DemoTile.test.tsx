import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@lazarus-ui/core'

const seen: { w?: number; h?: number }[] = []
vi.mock('@lazarus-ui/tiles', async (orig) => ({
  ...(await orig<object>()),
  LaunchWidget: (p: { w: number; h: number }) => {
    seen.push({ w: p.w, h: p.h })
    return null
  },
}))
const { DemoTile } = await import('./DemoTile')

describe('DemoTile', () => {
  it('a launcher reads its footprint from the item, whatever the cell size', () => {
    const t = getTheme('palenight', 'dark')
    const item = { key: 'l', x: 0, y: 0, w: 2, h: 1, kind: 'launch' as const, label: 'Steam' }
    render(<DemoTile t={t} item={item} width={2 * 120 + 16} height={120} />) // a 120-px cell
    expect(seen.at(-1)).toEqual({ w: 2, h: 1 })
  })
})
