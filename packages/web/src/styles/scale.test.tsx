import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FloatingTabBar } from '../components/floatbar'

const css = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8')

describe('sizes that no stylesheet holds', () => {
  it('the open tab and the pill under it follow --vsl-scale, but for the measured text', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(40)
    const { container } = render(
      <FloatingTabBar
        value="b"
        onChange={() => {}}
        options={[
          { value: 'a', label: 'Home', icon: 'home' },
          { value: 'b', label: 'Search', icon: 'search' },
        ]}
      />,
    )
    const own = [...container.querySelectorAll<HTMLElement>('[style]')].flatMap((e) =>
      ['--_x', '--_w'].map((v) => e.style.getPropertyValue(v)).filter(Boolean),
    )
    expect(own).toHaveLength(4)
    for (const v of own) expect(v).toMatch(/calc\([\d.]+px \* var\(--vsl-scale, 1\)\)/)
    vi.restoreAllMocks()
  })

  it('the corners of the tile chrome and the grid come from --vsl-tile-radius', () => {
    for (const file of ['chrome.css', 'grid/grid.css']) {
      const corners = [...css(file).matchAll(/border-radius:\s*([^;]+);/g)].map(([, v = '']) => v.replace(/\s+/g, ' '))
      const tile = corners.filter((v) => /24px|3\dpx|2[5-9]px/.test(v) && !v.includes('24px * var(--vsl-scale'))
      expect(tile.length).toBeGreaterThan(0)
      expect(
        tile.filter((v) => !v.includes('var(--vsl-tile-radius, calc(24px * var(--vsl-radius-scale, 1)))')),
      ).toEqual([])
    }
  })
})
