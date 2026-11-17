import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '../../theme'
import { type NowPlayingProps, NowPlayingWidget } from './NowPlayingWidget'

// The Now Playing tile by footprint (cover 1×1, compact 4×1, default 4×2, full 4×3, tall 2×4 / 3×4): what each shows,
// which buttons it has, what they call — and the Media player's options (no cover, ±10 s).

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 16, height: h * 74 + (h - 1) * 16 })
const base = {
  t,
  track: 'Midnight Drive',
  artist: 'Night Sequence',
  pos: 101,
  len: 243,
  playing: true,
  art: 'cover.jpg',
}
const show = (w: number, h: number, p: Partial<NowPlayingProps> = {}) =>
  render(<NowPlayingWidget {...base} box={box(w, h)} {...p} />)
const btn = (name: string) => screen.queryByRole('button', { name })
const art = (c: HTMLElement) => c.querySelector('img[src="cover.jpg"]')

describe('NowPlayingWidget', () => {
  it('4×2: cover, track, artist, times, and Previous / Pause / Next calling back', () => {
    const on = { onPrev: vi.fn(), onPlay: vi.fn(), onNext: vi.fn() }
    const { container } = show(4, 2, on)
    expect(screen.getByText('Midnight Drive')).toBeTruthy()
    expect(screen.getByText('Night Sequence')).toBeTruthy()
    expect(screen.getByText('Playing on PC')).toBeTruthy()
    expect(screen.getByText('1:41')).toBeTruthy()
    expect(screen.getByText('4:03')).toBeTruthy()
    expect(art(container)).toBeTruthy()
    fireEvent.click(btn('Previous') as HTMLElement)
    fireEvent.click(btn('Pause') as HTMLElement)
    fireEvent.click(btn('Next') as HTMLElement)
    expect([on.onPrev, on.onPlay, on.onNext].map((f) => f.mock.calls.length)).toEqual([1, 1, 1])
    // Spotify's tile has no jumps; the extras come only at 4×3.
    expect(btn('Back 10 seconds')).toBeNull()
    expect(btn('Shuffle')).toBeNull()
  })

  it('paused: Play, and the status says so', () => {
    show(4, 2, { playing: false })
    expect(btn('Play')).toBeTruthy()
    expect(screen.getByText('Paused')).toBeTruthy()
  })

  it('the Media player: no cover, and −10 s / +10 s around the transport (4×1, 4×2, 4×3)', () => {
    for (const [w, h] of [
      [4, 1],
      [4, 2],
      [4, 3],
    ]) {
      const onJump = vi.fn()
      const { container, unmount } = show(w, h, { hide: ['shuffle', 'repeat', 'like', 'art'], onJump })
      expect(art(container)).toBeNull()
      fireEvent.click(btn('Back 10 seconds') as HTMLElement)
      fireEvent.click(btn('Forward 10 seconds') as HTMLElement)
      expect(onJump.mock.calls).toEqual([[-10], [10]])
      expect(btn('Shuffle')).toBeNull()
      expect(btn('Like')).toBeNull()
      unmount()
    }
  })

  it('4×3: the album, shuffle / repeat / like; a hidden one is left out', () => {
    const on = { onShuffle: vi.fn(), onRepeat: vi.fn(), onLike: vi.fn() }
    const { unmount } = show(4, 3, { album: 'Neon Roads · 2024', ...on })
    expect(screen.getByText('Neon Roads · 2024')).toBeTruthy()
    fireEvent.click(btn('Shuffle') as HTMLElement)
    fireEvent.click(btn('Repeat') as HTMLElement)
    fireEvent.click(btn('Like') as HTMLElement)
    expect([on.onShuffle, on.onRepeat, on.onLike].map((f) => f.mock.calls.length)).toEqual([1, 1, 1])
    unmount()
    show(4, 3, { repeat: 'one', hide: ['like'] })
    expect(btn('Repeat one')).toBeTruthy()
    expect(btn('Like')).toBeNull()
  })

  it('4×1: one marquee line "track · artist" and the three buttons', () => {
    show(4, 1)
    // (the marquee draws its line twice, for a seamless scroll)
    expect(screen.getAllByText(/Midnight Drive/)[0].textContent).toBe('Midnight Drive · Night Sequence')
    for (const b of ['Previous', 'Pause', 'Next']) expect(btn(b)).toBeTruthy()
    expect(screen.queryByText('1:41')).toBeNull()
  })

  it('standing up: 3×4 adds shuffle / repeat / like and the jumps; 2×4 keeps just the transport', () => {
    const { unmount } = show(3, 4, { onJump: vi.fn() })
    for (const b of ['Shuffle', 'Repeat', 'Like', 'Back 10 seconds', 'Forward 10 seconds', 'Previous', 'Pause', 'Next'])
      expect(btn(b), b).toBeTruthy()
    unmount()
    show(2, 4, { onJump: vi.fn() })
    expect(btn('Back 10 seconds')).toBeNull()
    expect(btn('Shuffle')).toBeNull()
    expect(btn('Pause')).toBeTruthy()
  })

  it('1×1: the cover alone, no buttons (the tile itself plays / pauses); no cover when hidden', () => {
    const { container, unmount } = show(1, 1)
    expect(art(container)).toBeTruthy()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    unmount()
    const hidden = show(1, 1, { hide: ['art'] })
    expect(art(hidden.container)).toBeNull()
  })
})
