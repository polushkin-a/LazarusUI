import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { frameTile, KINDS, spanPx } from '@lazarus-ui/core'
import { getTheme } from '../theme'
import { SizedTile } from './SizedTile'

// The tile-sizing renderer: a frame's nodes drawn in its design box, scaled; tap zones press.

const t = getTheme('palenight', 'dark')
const at = (w: number, h: number, cell = 52) => ({ width: spanPx(w, cell), height: spanPx(h, cell) })

describe('SizedTile', () => {
  it('draws the texts, scales the design box and rounds by the cell', () => {
    const box = at(2, 2, 74)
    const f = frameTile(KINDS.slider, box.width, box.height, { cell: 74 })
    const { container } = render(<SizedTile t={t} box={box} frame={f} />)
    expect(screen.getByText('64')).toBeTruthy()
    expect(screen.getByText('Spotify')).toBeTruthy()
    expect(f.id).toBe('square-l')
    expect(container.innerHTML).toMatch(/scale\(0\.9\d+\)/)
    expect(container.innerHTML).toContain('border-radius: 22px')
  })
  it('tap zones call back with their id; paths and gradients draw', () => {
    const onTap = vi.fn()
    const box = at(3, 3)
    const np = frameTile(KINDS.nowPlaying, box.width, box.height, { cell: 52 })
    render(<SizedTile t={t} box={box} frame={np} onTap={onTap} onFader={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'next' }))
    expect(onTap).toHaveBeenCalledWith('next')
    const g = frameTile(KINDS.graph, ...([at(2, 2).width, at(2, 2).height] as const), { cell: 52 })
    const { container } = render(<SizedTile t={t} box={at(2, 2)} frame={g} />)
    expect(container.querySelectorAll('path').length).toBeGreaterThan(1)
    const game = frameTile(KINDS.game, at(2, 2).width, at(2, 2).height, { cell: 52 })
    expect(render(<SizedTile t={t} box={at(2, 2)} frame={game} />).container.innerHTML).toContain('linear-gradient')
  })
})
