import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getTheme } from '../../theme'
import { LyricsTile } from './LyricsTile'

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 15, height: h * 74 + (h - 1) * 15 })
const LINES = ['One more night', 'Under the city lights', 'We sing it out loud', 'Till the morning comes', 'And again']

describe('LyricsTile', () => {
  it('the sung line and its neighbours; the settings reach the engine', () => {
    render(<LyricsTile t={t} box={box(4, 2)} lines={LINES} idx={2} />)
    expect(screen.getByText('We sing it out loud')).toBeTruthy()
    expect(screen.getByText('Under the city lights')).toBeTruthy()
    const big = render(<LyricsTile t={t} box={box(2, 4)} lines={LINES} idx={2} size="l" align="center" around={3} />)
    expect(big.container.innerHTML).toContain('text-align: center')
  })
})
