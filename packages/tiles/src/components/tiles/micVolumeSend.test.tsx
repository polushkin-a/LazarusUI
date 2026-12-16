import { act, render } from '@testing-library/react'
import { getTheme } from '@lazarus-ui/native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MicVolume } from './MicVolume'
import { VoiceMixer } from './VoiceMixer'

// A 0–200 (Discord) fader sends on a debounce while dragging; a tile leaving the screen sends what was last set.

const fader = vi.hoisted(() => ({ on: undefined as ((id: string, v: number) => void) | undefined }))
vi.mock('../SizedTile', () => ({
  SizedTile: (p: { onFader?: (id: string, v: number) => void }) => {
    fader.on = p.onFader
    return null
  },
}))

const t = getTheme('palenight', 'dark')
afterEach(() => vi.useRealTimers())

describe('MicVolume', () => {
  it('a 0–200 drag sends once the finger rests, and a tile unmounted before that still sends its last value', () => {
    vi.useFakeTimers()
    const onVolume = vi.fn()
    const box = { width: 74, height: 254 }
    const r = render(<MicVolume t={t} box={box} volume={100} max={200} onVolume={onVolume} />)
    act(() => fader.on?.('v', 0.6))
    act(() => vi.advanceTimersByTime(300))
    expect(onVolume.mock.calls).toEqual([[120]])
    act(() => fader.on?.('v', 0.8)) // 160, then the page is swiped away within the debounce
    r.unmount()
    expect(onVolume.mock.calls).toEqual([[120], [160]])
    act(() => vi.advanceTimersByTime(1000))
    expect(onVolume).toHaveBeenCalledTimes(2) // sent once, not again
  })
  it('a step of 0 is taken as 1, not a NaN volume', () => {
    vi.useFakeTimers()
    const onVolume = vi.fn()
    render(<MicVolume t={t} box={{ width: 74, height: 254 }} volume={100} max={200} step={0} onVolume={onVolume} />)
    act(() => fader.on?.('v', 0.6))
    act(() => vi.advanceTimersByTime(300))
    expect(onVolume.mock.calls).toEqual([[120]])
  })
})

describe('VoiceMixer', () => {
  const users = [{ id: 'a', name: 'Alex', volume: 100 }]
  it('a level still waiting for its send goes out when the tile goes, once', () => {
    vi.useFakeTimers()
    const onUserVolume = vi.fn()
    const r = render(
      <VoiceMixer t={t} box={{ width: 163, height: 163 }} channel="Lobby" users={users} onUserVolume={onUserVolume} />,
    )
    act(() => fader.on?.('0', 0.75))
    r.unmount()
    expect(onUserVolume.mock.calls).toEqual([['a', 150]])
    act(() => vi.advanceTimersByTime(1000))
    expect(onUserVolume).toHaveBeenCalledTimes(1)
  })
  it('a step of 0 is taken as 1, not a NaN level', () => {
    vi.useFakeTimers()
    const onUserVolume = vi.fn()
    render(
      <VoiceMixer
        t={t}
        box={{ width: 163, height: 163 }}
        channel="Lobby"
        users={users}
        step={0}
        onUserVolume={onUserVolume}
      />,
    )
    act(() => fader.on?.('0', 0.6))
    act(() => vi.advanceTimersByTime(300))
    expect(onUserVolume.mock.calls).toEqual([['a', 120]])
  })
})
