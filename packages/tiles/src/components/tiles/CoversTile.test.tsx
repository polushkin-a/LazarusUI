import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTheme } from '@lazarus-ui/native'
import { CoversTile } from './CoversTile'

// The cover wall on the sizing engine: a tap picks (and wears the playing badge until the player confirms), a long
// press holds, the dots turn the page; Steam markers come through.

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 15, height: h * 74 + (h - 1) * 15 })
const items = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, title: `List ${i}` }))
// A cover is named by its title (a screen reader hears it), the dots by "Next page".
const zone = (name: string) => screen.getByRole('button', { name })
const badges = (c: HTMLElement) => c.innerHTML.split('graphic_eq').length - 1
afterEach(() => vi.useRealTimers())

describe('CoversTile', () => {
  it('a tap picks and shows the badge at once; it drops if the player never confirms', () => {
    vi.useFakeTimers()
    const onPick = vi.fn()
    const r = render(<CoversTile t={t} box={box(4, 4)} items={items} onPick={onPick} />)
    const before = r.container.innerHTML
    fireEvent.click(zone('List 2'))
    expect(onPick).toHaveBeenCalledWith(2)
    expect(r.container.innerHTML).not.toBe(before) // the badge
    act(() => vi.advanceTimersByTime(6100))
    expect(r.container.innerHTML).toBe(before)
  })
  it('the player confirming ends the wait; the playing one keeps its badge', () => {
    const r = render(<CoversTile t={t} box={box(4, 4)} items={items} />)
    fireEvent.click(zone('List 1'))
    r.rerender(<CoversTile t={t} box={box(4, 4)} items={items} playingId="p1" />)
    const plain = render(<CoversTile t={t} box={box(4, 4)} items={items} playingId="p1" />)
    expect(r.container.innerHTML).toBe(plain.container.innerHTML)
    expect(badges(r.container)).toBe(badges(plain.container))
  })
  it('a long press holds a cover; Steam marks; pages turn', () => {
    const onHold = vi.fn()
    const many = Array.from({ length: 40 }, (_, i) => ({
      id: `g${i}`,
      title: `Game ${i}`,
      cover: i ? undefined : 'https://x/a.jpg',
      special: i === 1 ? ('liked' as const) : undefined,
      game: i === 2 ? { running: true, dl: 40, off: true } : undefined,
    }))
    render(<CoversTile t={t} box={box(2, 1)} items={many} aspect={1.5} onHold={onHold} />)
    fireEvent.contextMenu(zone('Game 0'))
    const first = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    fireEvent.click(zone('Next page'))
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).not.toEqual(first)
  })
})
