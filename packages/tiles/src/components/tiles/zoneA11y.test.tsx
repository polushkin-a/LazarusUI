import { act, fireEvent, render, screen } from '@testing-library/react'
import { getTheme } from '@lazarus-ui/native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MicVolume } from './MicVolume'
import { VoiceGridPopup } from './VoiceGridPopup'
import { VoiceMixer } from './VoiceMixer'
import { WaveFader } from './WaveFader'
import type { VoiceUser } from './voiceGridParts'

// What a screen reader gets from the tiles' faders and sheets: a name, a value, a swipe that moves it a step.

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 15, height: h * 74 + (h - 1) * 15 })
afterEach(() => vi.useRealTimers())

/** A screen reader's swipe up / down on an adjustable (react-native-web keeps it off the DOM: the fiber has it). */
function swipe(el: HTMLElement, dir: 'increment' | 'decrement') {
  type Fiber = { memoizedProps?: { onAccessibilityAction?: (e: unknown) => void }; return?: Fiber }
  let f = Object.entries(el).find(([k]) => k.startsWith('__reactFiber'))?.[1] as Fiber | undefined
  while (f && !f.memoizedProps?.onAccessibilityAction) f = f.return
  act(() => f?.memoizedProps?.onAccessibilityAction?.({ nativeEvent: { actionName: dir } }))
}

describe('tile faders for a screen reader', () => {
  it('MicVolume: named, read in %, a swipe sends one step; its mute is named after the tile', () => {
    vi.useFakeTimers()
    const onVolume = vi.fn()
    render(<MicVolume t={t} box={box(1, 3)} volume={100} max={200} onVolume={onVolume} />)
    const fader = screen.getByRole('slider', { name: 'Mic' })
    expect(fader.getAttribute('aria-valuetext')).toBe('100%')
    swipe(fader, 'increment')
    act(() => vi.advanceTimersByTime(300))
    expect(onVolume).toHaveBeenCalledWith(105)
    expect(screen.getByRole('button', { name: 'Mute Mic' })).toBeTruthy()
  })
  it('a step of 0 still sends whole numbers (MicVolume, VoiceMixer)', () => {
    vi.useFakeTimers()
    const onVolume = vi.fn()
    render(<MicVolume t={t} box={box(1, 3)} volume={100} max={200} step={0} onVolume={onVolume} />)
    swipe(screen.getByRole('slider', { name: 'Mic' }), 'increment')
    act(() => vi.advanceTimersByTime(300))
    expect(onVolume.mock.calls.flat().every(Number.isFinite)).toBe(true)
    expect(onVolume).toHaveBeenCalled()
    const onUserVolume = vi.fn()
    const users: VoiceUser[] = [{ id: 'a', name: 'Alex', volume: 100 }]
    render(<VoiceMixer t={t} box={box(2, 2)} channel="Lobby" users={users} step={0} onUserVolume={onUserVolume} />)
    swipe(screen.getByRole('slider', { name: 'Alex' }), 'increment')
    act(() => vi.advanceTimersByTime(300))
    expect(onUserVolume.mock.calls.length).toBe(1)
    expect(Number.isFinite(onUserVolume.mock.calls[0][1])).toBe(true)
  })
  it('VoiceMixer: a level still waiting for its send goes out when the tile goes; your own column is read-only', () => {
    vi.useFakeTimers()
    const onUserVolume = vi.fn()
    const users: VoiceUser[] = [
      { id: 'me', name: 'Me', volume: 100, self: true },
      { id: 'a', name: 'Alex', volume: 100 },
    ]
    const r = render(<VoiceMixer t={t} box={box(2, 2)} channel="Lobby" users={users} onUserVolume={onUserVolume} />)
    expect(screen.getByRole('slider', { name: /^Me/ }).getAttribute('aria-disabled')).toBe('true')
    swipe(screen.getByRole('slider', { name: 'Alex' }), 'increment')
    r.unmount() // within the 250 ms debounce
    expect(onUserVolume.mock.calls).toEqual([['a', 105]])
    act(() => vi.advanceTimersByTime(1000))
    expect(onUserVolume).toHaveBeenCalledTimes(1)
  })
  it('WaveFader: named, read as words, a swipe moves it a step and is felt; locked it reads but does not move', () => {
    const onChange = vi.fn()
    const onStep = vi.fn()
    const fd = { v: 50, dir: 'h' as const, th: 28, step: 5 }
    const r = render(<WaveFader t={t} fd={fd} label="Music" onChange={onChange} onStep={onStep} />)
    const f = screen.getByRole('slider', { name: 'Music' })
    expect(f.getAttribute('aria-valuetext')).toBe('50 %')
    swipe(f, 'increment')
    expect(onChange).toHaveBeenCalledWith(55)
    expect(onStep).toHaveBeenCalledWith(1)
    r.unmount()
    render(<WaveFader t={t} fd={{ bal: -20, dir: 'h', th: 28 }} label="Mix" locked onChange={onChange} />)
    const b = screen.getByRole('slider', { name: 'Mix' })
    expect(b.getAttribute('aria-valuetext')).toBe('Mic +20')
    swipe(b, 'decrement')
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

describe('the mixer sheet for a screen reader', () => {
  it('its fader is named and moves by a swipe; presets are buttons that say which is on; the scrim closes', () => {
    const onUserVolume = vi.fn()
    const onClose = vi.fn()
    const users: VoiceUser[] = [{ id: 'a', name: 'Alex', volume: 150 }]
    render(
      <VoiceGridPopup t={t} users={users} openId="a" onPick={() => {}} onClose={onClose} onUserVolume={onUserVolume} />,
    )
    const f = screen.getByRole('slider', { name: 'Alex' })
    expect(f.getAttribute('aria-valuenow')).toBe('150')
    swipe(f, 'decrement')
    expect(onUserVolume).toHaveBeenCalledWith('a', 145)
    const on = screen.getByRole('button', { name: '150%' })
    expect(on.getAttribute('aria-selected')).toBe('false') // it moved to 145
    expect(screen.getByRole('button', { name: '100%' }).getAttribute('aria-selected')).toBe('false')
    fireEvent.click(screen.getByRole('button', { name: '100%' }))
    expect(screen.getByRole('button', { name: '100%' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })
})
