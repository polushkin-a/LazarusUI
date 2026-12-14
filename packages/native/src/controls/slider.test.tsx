import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Slider, VolumeFader } from './slider'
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
    expect(ro.accessibilityState.disabled).toBe(true)
    act(ro, 'increment')
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})
