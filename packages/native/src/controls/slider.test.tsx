import { render, renderHook, screen } from '@testing-library/react'
import { I18nManager } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HueSlider } from './hueSlider'
import { Slider, VolumeFader } from './slider'
import { hueStops } from '@vessel-ui/core/internal'
import { useTrack } from './base'
import { sliderA11y } from './sliderA11y'

/** Right to left; the native platforms mirror `left` themselves. */
const rtl = (on: boolean) => Object.assign(I18nManager, { isRTL: on })
afterEach(() => void rtl(false))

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
    render(<VolumeFader label="Mic" value={120} onChange={() => {}} />)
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

  it('right to left, the low end is on the right', () => {
    rtl(true)
    const onChange = vi.fn()
    const { result } = renderHook(() => useTrack(0, 100, 1, onChange, () => {}))
    result.current.onLayout({ nativeEvent: { layout: { width: 200 } } } as never)
    result.current.onResponderGrant({ nativeEvent: { pageX: 50, locationX: 50 } } as never)
    expect(onChange).toHaveBeenLastCalledWith(75)
  })
})

describe('HueSlider (native)', () => {
  const fiberAction = (el: Element) => {
    // RNW keeps accessibilityActions off the DOM: read the handler from the React fiber.
    const key = Object.keys(el).find((k) => k.startsWith('__reactFiber'))
    // biome-ignore lint/suspicious/noExplicitAny: walking React internals in a test
    let f: any = key ? (el as any)[key] : null
    while (f && !f.memoizedProps?.onAccessibilityAction) f = f.return
    return f?.memoizedProps?.onAccessibilityAction as (e: { nativeEvent: { actionName: string } }) => void
  }

  it('is a named 0–360 slider read in degrees; swipes step it', () => {
    const onChange = vi.fn()
    render(<HueSlider label="Hue" value={120} step={10} onChange={onChange} />)
    const s = screen.getByRole('slider', { name: 'Hue' })
    expect(s.getAttribute('aria-valuemax')).toBe('360')
    expect(s.getAttribute('aria-valuetext')).toBe('120°')
    // the value text stays --vsl-on: the swatch is too faint for text on a light surface
    expect(getComputedStyle(screen.getByText('120°')).color).toBe(getComputedStyle(screen.getByText('Hue')).color)
    fiberAction(s)({ nativeEvent: { actionName: 'increment' } })
    expect(onChange).toHaveBeenLastCalledWith(130)
  })

  it('paints the whole hue circle, each slider with a gradient of its own', () => {
    const { container } = render(
      <>
        <HueSlider value={0} onChange={() => {}} />
        <HueSlider value={0} onChange={() => {}} chroma={0.05} />
      </>,
    )
    const [a, b] = [...container.querySelectorAll('linearGradient')] as unknown as [Element, Element]
    const stops = [...a.querySelectorAll('stop')].map((s) => s.getAttribute('stop-color'))
    expect(stops).toEqual(hueStops(0.15, 0.7))
    expect(b.querySelector('stop')?.getAttribute('stop-color')).toBe(hueStops(0.05, 0.7)[0])
    expect(a.id).not.toBe(b.id)
    expect([...container.querySelectorAll('rect')].map((r) => r.getAttribute('fill'))).toEqual([
      `url(#${a.id})`,
      `url(#${b.id})`,
    ])
    expect(a.id).toMatch(/^[\w-]+$/)
  })

  it('disabled: read-only, and a display of its own', () => {
    const onChange = vi.fn()
    render(<HueSlider label="Accent" value={30} display="30 deg" disabled onChange={onChange} />)
    const s = screen.getByRole('slider', { name: 'Accent' })
    expect(s.getAttribute('aria-valuetext')).toBe('30 deg')
    expect(s.getAttribute('aria-disabled')).toBe('true')
    fiberAction(s)?.({ nativeEvent: { actionName: 'increment' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('right to left, the colours run the other way too, under the handle they belong to', () => {
    const stops = () => [...document.querySelectorAll('stop')].map((e) => e.getAttribute('stop-color'))
    const { unmount } = render(<HueSlider value={0} onChange={() => {}} />)
    const ltr = stops()
    unmount()
    rtl(true)
    render(<HueSlider value={0} onChange={() => {}} />)
    expect(ltr.length).toBeGreaterThan(5)
    expect(stops()).toEqual(ltr.reverse())
  })
})
