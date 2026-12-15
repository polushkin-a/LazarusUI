import { render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Slider, VolumeFader } from './slider'
import { useTrack } from './base'
import { sliderA11y } from './sliderA11y'

// The phone's Slider, through react-native-web: `adjustable` + accessibilityValue come out as a named ARIA slider.
describe('Slider (native)', () => {
  it('is a named slider with its value, in every form', () => {
    for (const form of [{}, { compact: true }, { inline: true }]) {
      const { unmount } = render(
        <Slider {...form} label="Volume" min={0} max={100} step={5} value={40} display="40 %" onChange={() => {}} />,
      )
      const s = screen.getByRole('slider', { name: 'Volume' })
      expect(s.getAttribute('aria-valuenow')).toBe('40')
      expect(s.getAttribute('aria-valuemax')).toBe('100')
      expect(s.getAttribute('aria-valuetext')).toBe('40 %')
      unmount()
    }
  })

  it('the Volume fader too, read as a percentage', () => {
    render(<VolumeFader title="Mic" value={120} onChange={() => {}} />)
    expect(screen.getByRole('slider', { name: 'Mic' }).getAttribute('aria-valuetext')).toBe('120 %')
  })

  it('swipe up / down moves a step, clamped; read-only does nothing', () => {
    const onChange = vi.fn()
    const act = (a: ReturnType<typeof sliderA11y>, actionName: string) =>
      a.onAccessibilityAction({ nativeEvent: { actionName } })
    act(sliderA11y('V', 0, 100, 5, 40, '', onChange), 'increment')
    expect(onChange).toHaveBeenLastCalledWith(45)
    act(sliderA11y('V', 0, 100, 5, 40, '', onChange), 'decrement')
    expect(onChange).toHaveBeenLastCalledWith(35)
    act(sliderA11y('V', 0, 100, 5, 100, '', onChange), 'increment') // at the top
    expect(onChange).toHaveBeenCalledTimes(2)
    const ro = sliderA11y('V', 0, 100, 5, 40, '', undefined)
    expect(ro['aria-disabled']).toBe(true)
    act(ro, 'increment')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('a step lands on the grid that starts at min, without float noise, never past max', () => {
    const onChange = vi.fn()
    const act = (a: ReturnType<typeof sliderA11y>, actionName: string) =>
      a.onAccessibilityAction({ nativeEvent: { actionName } })
    act(sliderA11y('V', 1, 9, 2, 5, '', onChange), 'increment')
    expect(onChange).toHaveBeenLastCalledWith(7)
    act(sliderA11y('V', 1, 9, 2, 9, '', onChange), 'decrement')
    expect(onChange).toHaveBeenLastCalledWith(7)
    act(sliderA11y('V', 0, 1, 0.1, 0.2, '', onChange), 'increment')
    expect(onChange).toHaveBeenLastCalledWith(0.3)
    act(sliderA11y('V', 0, 10, 3, 9, '', onChange), 'increment') // 12 is past max: 9 is the last step
    expect(onChange).toHaveBeenCalledTimes(3)
  })
})

describe('useTrack', () => {
  it('a drag sets the value on the step grid from min, never past max; release ends the drag', () => {
    const onChange = vi.fn()
    const setDrag = vi.fn()
    const { result } = renderHook(() => useTrack(1, 10, 2, onChange, setDrag))
    const tr = result.current
    const ev = (pageX: number, locationX = 0) => ({ nativeEvent: { pageX, locationX } }) as never
    tr.onLayout({ nativeEvent: { layout: { width: 90, height: 10, x: 0, y: 0 } } } as never)
    expect(tr.onStartShouldSetResponder()).toBe(true)
    tr.onResponderGrant(ev(140, 40)) // the track starts at x 100: 40 of 90 → 5
    expect(onChange).toHaveBeenLastCalledWith(5)
    tr.onResponderMove(ev(178)) // 78 of 90 → 8.8 → 9
    expect(onChange).toHaveBeenLastCalledWith(9)
    tr.onResponderMove(ev(400)) // past the end: 10 is off the grid, 9 is the last step
    expect(onChange).toHaveBeenLastCalledWith(9)
    tr.onResponderRelease()
    expect(setDrag.mock.calls).toEqual([[true], [false]])
    tr.onResponderTerminate()
    expect(tr.onResponderTerminationRequest()).toBe(false)
  })
})
