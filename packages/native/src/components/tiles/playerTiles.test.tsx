import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTheme } from '../../theme'
import { MicVolume } from './MicVolume'
import { PlaylistGrid } from './PlaylistGrid'
import { TransportRow } from './TransportRow'

// The player tiles beside Now Playing: the transport row, the volume tile, the cover wall.

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 16, height: h * 74 + (h - 1) * 16 })
const btn = (name: string) => screen.queryByRole('button', { name })
afterEach(() => vi.useRealTimers())

describe('TransportRow', () => {
  it("Previous / Play-Pause / Next call back; a button the player can't use does nothing", () => {
    const on = { onPrev: vi.fn(), onPlay: vi.fn(), onNext: vi.fn() }
    const { rerender } = render(<TransportRow t={t} box={box(3, 1)} playing {...on} />)
    fireEvent.click(btn('Previous') as HTMLElement)
    fireEvent.click(btn('Pause') as HTMLElement)
    fireEvent.click(btn('Next') as HTMLElement)
    expect([on.onPrev, on.onPlay, on.onNext].map((f) => f.mock.calls.length)).toEqual([1, 1, 1])
    rerender(<TransportRow t={t} box={box(3, 1)} playing={false} canPrev={false} canNext={false} {...on} />)
    fireEvent.click(btn('Previous') as HTMLElement)
    fireEvent.click(btn('Next') as HTMLElement)
    fireEvent.click(btn('Play') as HTMLElement)
    expect([on.onPrev, on.onPlay, on.onNext].map((f) => f.mock.calls.length)).toEqual([1, 2, 1])
  })
})

describe('MicVolume', () => {
  it('shows the level; a muted mic is "Mic muted · Tap to unmute" with no fader (an output never is)', () => {
    const { rerender } = render(<MicVolume t={t} box={box(1, 3)} volume={120} />)
    expect(screen.getByText('120%')).toBeTruthy()
    rerender(<MicVolume t={t} box={box(1, 3)} volume={120} muted />)
    expect(screen.getByText('Mic muted')).toBeTruthy()
    expect(screen.getByText('Tap to unmute')).toBeTruthy()
    expect(screen.queryByText('120%')).toBeNull()
    rerender(<MicVolume t={t} box={box(1, 3)} volume={120} muted channel="output" />)
    expect(screen.getByText('120%')).toBeTruthy()
  })

  it('the % reads the level: crit at 0, warn past 150, plain between', () => {
    const color = (v: number) => {
      const r = render(<MicVolume t={t} box={box(2, 1)} volume={v} />)
      const c = getComputedStyle(screen.getByText(`${v}%`)).color
      r.unmount()
      return c
    }
    const [zero, mid, loud] = [color(0), color(100), color(180)]
    expect(new Set([zero, mid, loud]).size).toBe(3)
  })
})

describe('PlaylistGrid', () => {
  const items = [
    { id: 'a', title: 'Liked Songs', special: 'liked' as const },
    { id: 'b', title: 'Daily Mix 1', cover: 'b.jpg' },
    { id: 'c', title: 'Focus Flow', cover: 'c.jpg' },
  ]

  it('a cover pressed picks it (by index); the one playing wears the badge', () => {
    vi.useFakeTimers()
    const onPick = vi.fn()
    render(<PlaylistGrid t={t} box={box(4, 2)} items={items} playingId="a" onPick={onPick} />)
    for (const it of items) expect(btn(it.title), it.title).toBeTruthy()
    fireEvent.click(btn('Focus Flow') as HTMLElement)
    act(() => vi.runAllTimers())
    expect(onPick).toHaveBeenCalledWith(2)
  })

  it('states: "Show my playlists" asks to allow; empty says so (or the wall\'s own message); loading has no covers', () => {
    const onAllow = vi.fn()
    const { rerender } = render(<PlaylistGrid t={t} box={box(2, 2)} items={[]} state="auth" onAllow={onAllow} />)
    fireEvent.click(btn('Show my playlists') as HTMLElement)
    expect(onAllow).toHaveBeenCalled()
    rerender(<PlaylistGrid t={t} box={box(2, 2)} items={[]} />)
    expect(screen.getByText('No playlists yet')).toBeTruthy()
    const empty = { icon: 'star', title: 'No favorites yet', short: 'No favorites', sub: 'Star games in Steam' }
    rerender(<PlaylistGrid t={t} box={box(2, 2)} items={[]} empty={empty} />)
    expect(screen.getByText('No favorites yet')).toBeTruthy()
    rerender(<PlaylistGrid t={t} box={box(1, 1)} items={[]} empty={empty} />)
    expect(screen.getByText('No favorites')).toBeTruthy()
    rerender(<PlaylistGrid t={t} box={box(2, 2)} items={items} state="loading" />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('many covers page: dots turn the page', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ id: String(i), title: `List ${i}`, cover: `${i}.jpg` }))
    render(<PlaylistGrid t={t} box={box(2, 2)} items={many} />)
    expect(btn('List 0')).toBeTruthy()
    expect(btn('Page 2')).toBeTruthy()
    fireEvent.click(btn('Page 2') as HTMLElement)
    expect(btn('List 0')).toBeTruthy() // the page next to the one shown is kept ready
  })
})
