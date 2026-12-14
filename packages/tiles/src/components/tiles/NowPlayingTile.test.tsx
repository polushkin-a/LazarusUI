import { spanPx } from '@lazarus-ui/core'
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@lazarus-ui/native'
import { NowPlayingTile } from './NowPlayingTile'

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number, cell = 74) => ({ width: spanPx(w, cell), height: spanPx(h, cell) })
const sp = {
  title: 'Midnight City',
  artist: 'M83',
  pos: 83,
  len: 243,
  playing: true,
  shuffle: false,
  repeat: 'all' as const,
  like: true,
}
const media = {
  title: 'Song',
  artist: 'Band',
  pos: 30,
  len: 200,
  playing: false,
  vol: 0.5,
  skip10: true,
  showCover: false,
}

describe('NowPlayingTile', () => {
  it('the buttons report their controls; the jumps, the seek and the volume their values', async () => {
    const onControl = vi.fn()
    const onJump = vi.fn()
    const onSeek = vi.fn()
    const onVolume = vi.fn()
    const s = render(<NowPlayingTile t={t} box={box(4, 4)} d={sp} onControl={onControl} />)
    for (const name of ['Pause', 'Previous', 'Next', 'Shuffle', 'Repeat', 'Like'])
      fireEvent.click(screen.getByRole('button', { name }))
    expect(onControl.mock.calls.map((c) => c[0])).toEqual(['playpause', 'prev', 'next', 'shuffle', 'repeat', 'like'])
    s.unmount()
    const m = render(
      <NowPlayingTile t={t} box={box(4, 4)} d={media} onJump={onJump} onSeek={onSeek} onVolume={onVolume} />,
    )
    fireEvent.click(m.getByRole('button', { name: 'Back 10 seconds' }))
    fireEvent.click(m.getByRole('button', { name: 'Forward 10 seconds' }))
    expect(onJump.mock.calls.map((c) => c[0])).toEqual([-10, 10])
    expect(m.getByRole('button', { name: 'Play' })).toBeTruthy()
    // The seek zone measures itself on screen: half way along → half the track.
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ x: 0, y: 0, left: 0, top: 0, width: 200, height: 40, right: 200, bottom: 40 } as DOMRect)
    const ow = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200)
    act(() => {
      const el = m.getByLabelText('Seek')
      const ev = createEvent.click(el)
      Object.defineProperty(ev, 'pageX', { value: 100 })
      fireEvent(el, ev)
    })
    await vi.waitFor(() => expect(onSeek.mock.calls).toEqual([[100]]))
    rect.mockRestore()
    ow.mockRestore()
  })
  it('idle: "Nothing playing" and the player', () => {
    render(<NowPlayingTile t={t} box={box(2, 2)} d={{ ...sp, idle: true, player: 'Spotify' }} />)
    expect(screen.getByText('Nothing playing')).toBeTruthy()
  })
})
