import { act, fireEvent, render, screen } from '@testing-library/react'
import { getTheme } from '@lazarus-ui/native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VoiceGridPopup } from './VoiceGridPopup'
import type { VoiceUser } from './voiceGridParts'

// The mixer sheet shows the value just set until the PC answers; after that the member's volume is the PC's again,
// whoever changes it.

const t = getTheme('palenight', 'dark')
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function sheet(volume: number) {
  const users: VoiceUser[] = [{ id: 'a', name: 'Alex', volume }]
  return <VoiceGridPopup t={t} users={users} openId="a" onPick={() => {}} onClose={() => {}} onUserVolume={vi.fn()} />
}
/** The big volume figure the sheet shows. */
const shown = () => screen.getAllByText(/^\d+$/).map((e) => e.textContent)

describe('VoiceGridPopup', () => {
  it('a preset shows at once; once echoed, a change made elsewhere shows too', () => {
    const r = render(sheet(100))
    fireEvent.click(screen.getByText('150%'))
    expect(shown()).toContain('150')
    r.rerender(sheet(150)) // the PC echoes it
    r.rerender(sheet(80)) // then Discord's own UI turns them down
    expect(shown()).toContain('80')
    expect(shown()).not.toContain('150')
  })

  it("a value the PC doesn't take (no echo) gives way to the member's own after a moment", () => {
    vi.useFakeTimers()
    render(sheet(100))
    fireEvent.click(screen.getByText('150%'))
    expect(shown()).toContain('150')
    act(() => vi.advanceTimersByTime(800))
    expect(shown()).toContain('100')
    expect(shown()).not.toContain('150')
  })
})

describe('VoiceGridPopup fader', () => {
  const setup = (volume = 100) => {
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 300,
      height: 64,
      right: 300,
      bottom: 64,
      toJSON: () => ({}),
    } as DOMRect)
    const onUserVolume = vi.fn()
    const el = (v: number) => (
      <VoiceGridPopup
        t={t}
        users={[{ id: 'a', name: 'Alex', volume: v }]}
        openId="a"
        onPick={() => {}}
        onClose={() => {}}
        onUserVolume={onUserVolume}
      />
    )
    const r = render(el(volume))
    const fader = document.querySelector<HTMLElement>('[data-testid="voice-fader"]')
    if (!fader) throw new Error('no fader')
    act(() => vi.advanceTimersByTime(50)) // measured
    // happy-dom leaves a mouse event's pageX at 0: set it, so the fader reads where the finger is.
    const press = (type: 'mouseDown' | 'mouseMove' | 'mouseUp', x: number) => {
      const ev = new MouseEvent(type.toLowerCase(), { bubbles: true, clientX: x, buttons: type === 'mouseUp' ? 0 : 1 })
      Object.defineProperty(ev, 'pageX', { value: x })
      act(() => {
        fader.dispatchEvent(ev)
      })
      act(() => vi.advanceTimersByTime(20))
    }
    return { r, el, press, onUserVolume }
  }

  it('closed with a value still waiting, the value goes out', () => {
    const { r, press, onUserVolume } = setup()
    press('mouseDown', 150)
    press('mouseMove', 225)
    r.unmount() // closed within the 300 ms rest
    expect(onUserVolume).toHaveBeenCalledTimes(1)
    expect(onUserVolume.mock.calls[0][0]).toBe('a')
  })

  it('an echo while the finger rests keeps what it shows; a change from elsewhere waits for the let-go', () => {
    const { r, el, press, onUserVolume } = setup()
    press('mouseDown', 150)
    press('mouseMove', 225)
    act(() => vi.advanceTimersByTime(400)) // sent
    const sent = onUserVolume.mock.calls.at(-1)?.[1] as number
    expect(sent).toBeGreaterThan(100) // three quarters along the fader
    r.rerender(el(sent)) // echoed
    r.rerender(el(30)) // then another client turns them down — the finger is still there
    expect(shown()).toContain(String(sent))
    press('mouseUp', 225)
    act(() => vi.advanceTimersByTime(800))
    expect(shown()).toContain('30')
  })

  it('a finger resting on the fader keeps what it shows, sent or not, until it lets go', () => {
    const { press, onUserVolume } = setup()
    press('mouseDown', 150)
    press('mouseMove', 225)
    const showing = shown()
    act(() => vi.advanceTimersByTime(1500)) // sent after 300 ms of rest; no echo — yet the finger is still there
    expect(onUserVolume.mock.calls.at(-1)?.[1]).toBeGreaterThan(100)
    expect(shown()).toEqual(showing)
    press('mouseUp', 225)
    act(() => vi.advanceTimersByTime(800))
    expect(shown()).toContain('100') // let go, still no echo: the member's own volume
  })
})
