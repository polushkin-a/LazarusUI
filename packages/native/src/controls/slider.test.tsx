import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { I18nManager } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HueSlider } from './hueSlider'
import { Fader } from './fader'
import { Slider } from './slider'
import { getTheme } from '@unspoken/vessel-ui-core'
import { hueStops, ruler } from '@unspoken/vessel-ui-core/internal'
import { layout } from '../../vite/layout'
import { VesselProvider } from '../theme/VesselProvider'
import { sliderA11y } from './sliderA11y'

/** Right to left; the native platforms mirror `left` themselves. */
const rtl = (on: boolean) => Object.assign(I18nManager, { isRTL: on })
afterEach(() => void rtl(false))

// The phone's Slider, through react-native-web: `adjustable` + accessibilityValue come out as a named ARIA slider.
const scale = ruler({ min: 0, max: 100, step: 5 })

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

  it('the fader too, read as a percentage', () => {
    render(<Fader label="Mic" max={200} value={120} onChange={() => {}} />)
    expect(screen.getByRole('slider', { name: 'Mic' }).getAttribute('aria-valuetext')).toBe('120%')
  })

  it('swipe up / down moves a step, clamped; read-only does nothing', () => {
    const onChange = vi.fn()
    const act = (a: ReturnType<typeof sliderA11y>, actionName: string) =>
      a.onAccessibilityAction({ nativeEvent: { actionName } })
    act(sliderA11y('V', scale, 40, '', onChange), 'increment')
    expect(onChange).toHaveBeenLastCalledWith(45)
    act(sliderA11y('V', scale, 40, '', onChange), 'decrement')
    expect(onChange).toHaveBeenLastCalledWith(35)
    act(sliderA11y('V', scale, 100, '', onChange), 'increment') // at the top
    expect(onChange).toHaveBeenCalledTimes(2)
    const ro = sliderA11y('V', scale, 40, '', undefined)
    expect(ro['aria-disabled']).toBe(true)
    act(ro, 'increment')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('a step lands on the grid that starts at min, without float noise, never past max', () => {
    const onChange = vi.fn()
    const act = (a: ReturnType<typeof sliderA11y>, actionName: string) =>
      a.onAccessibilityAction({ nativeEvent: { actionName } })
    act(sliderA11y('V', ruler({ min: 1, max: 9, step: 2 }), 5, '', onChange), 'increment')
    expect(onChange).toHaveBeenLastCalledWith(7)
    act(sliderA11y('V', ruler({ min: 1, max: 9, step: 2 }), 9, '', onChange), 'decrement')
    expect(onChange).toHaveBeenLastCalledWith(7)
    act(sliderA11y('V', ruler({ min: 0, max: 1, step: 0.1 }), 0.2, '', onChange), 'increment')
    expect(onChange).toHaveBeenLastCalledWith(0.3)
    act(sliderA11y('V', ruler({ min: 0, max: 10, step: 3 }), 9, '', onChange), 'increment') // 12 is past max: 9 is the last step
    expect(onChange).toHaveBeenCalledTimes(3)
  })
})

// Raw touch events, as a phone sends them, on a 100 wide track.
const track = (name: string) => screen.getByRole('slider', { name })
const drag = (el: HTMLElement) => {
  layout(el, 100, 48)
  const send = (fn: typeof fireEvent.touchStart, x: number, y: number, identifier: number, up?: boolean) => {
    const touch = { identifier, target: el, clientX: x, clientY: y, pageX: x, pageY: y }
    fn(el.firstElementChild as HTMLElement, { touches: up ? [] : [touch], changedTouches: [touch] })
  }
  return {
    down: (x: number, y = 9, id = 0) => send(fireEvent.touchStart, x, y, id),
    move: (x: number, y = 9, id = 0) => send(fireEvent.touchMove, x, y, id),
    up: (x: number, y = 9, id = 0) => send(fireEvent.touchEnd, x, y, id, true),
  }
}

describe('a finger on a slider', () => {
  const setup = (props: Partial<Parameters<typeof Slider>[0]> = {}) => {
    const onChange = vi.fn()
    const onChangeEnd = vi.fn()
    render(<Slider label="V" defaultValue={40} onChange={onChange} onChangeEnd={onChangeEnd} {...props} />)
    return { onChange, onChangeEnd, ...drag(track('V')) }
  }

  it('a tap sets the value as the finger lifts, once', () => {
    const { down, up, onChange, onChangeEnd } = setup()
    down(70)
    expect(onChange).not.toHaveBeenCalled()
    up(71)
    expect([onChange.mock.calls, onChangeEnd.mock.calls]).toEqual([[[70]], [[70]]])
    expect(track('V').getAttribute('aria-valuenow')).toBe('70')
  })

  it('a finger that moves up or down scrolls the page and leaves the value alone', () => {
    const { down, move, up, onChange, onChangeEnd } = setup()
    down(70)
    move(72, 40)
    move(75, 90)
    up(75, 90)
    expect([onChange.mock.calls, onChangeEnd.mock.calls]).toEqual([[], []])
  })

  it('ends on the value that is shown, whatever the limit is by then', () => {
    const onChangeEnd = vi.fn()
    const at = (max: number) => <Slider label="V" defaultValue={40} max={max} onChangeEnd={onChangeEnd} />
    const { rerender } = render(at(100))
    const { down, move, up } = drag(track('V'))
    down(40)
    move(90)
    rerender(at(50))
    up(90)
    expect(onChangeEnd.mock.calls).toEqual([[50]])
  })

  it('one that moves along drags it, on the step grid from min, never past max; one `onChangeEnd` as it ends', () => {
    const { down, move, up, onChange, onChangeEnd } = setup({ min: 1, max: 10, step: 2, defaultValue: 1 })
    down(10)
    move(50) // half way: 5.5 → 5
    move(88) // 8.92 → 9
    move(400) // past the end: 10 is off the grid
    expect(onChange.mock.calls).toEqual([[5], [9]])
    expect(onChangeEnd).not.toHaveBeenCalled()
    up(400)
    expect(onChangeEnd.mock.calls).toEqual([[9]])
  })

  it('a drag back to where it began is no change to save', () => {
    const { down, move, up, onChangeEnd } = setup()
    down(40)
    move(60)
    move(40)
    up(40)
    expect(onChangeEnd).not.toHaveBeenCalled()
  })

  it('a mouse needs no such care: its press counts at once', () => {
    const { onChange } = setup()
    const at = { clientX: 80, clientY: 9, pageX: 80, pageY: 9, button: 0, buttons: 1 }
    fireEvent.mouseDown(track('V').firstElementChild as HTMLElement, at)
    expect(onChange).toHaveBeenLastCalledWith(80)
  })

  it('read-only and disabled take none; a disabled one lets go of the finger on it', () => {
    for (const off of [{ readOnly: true }, { disabled: true }]) {
      const { down, move, up, onChange } = setup({ ...off, label: 'V' })
      down(10)
      move(80)
      up(80)
      expect(onChange).not.toHaveBeenCalled()
      cleanup()
    }
    const onChangeEnd = vi.fn()
    const ui = (disabled: boolean) => (
      <Slider label="V" defaultValue={40} disabled={disabled} onChangeEnd={onChangeEnd} />
    )
    const { rerender } = render(ui(false))
    const { down, move } = drag(track('V'))
    down(40)
    move(60)
    rerender(ui(true))
    expect(onChangeEnd.mock.calls).toEqual([[60]])
  })

  it('right to left, the low end is on the right', () => {
    rtl(true)
    const { down, up, onChange } = setup()
    down(25)
    up(25)
    expect(onChange).toHaveBeenLastCalledWith(75)
  })

  it('the fader and the hue slider keep their own value too, and take the same finger', () => {
    const end = vi.fn()
    render(
      <>
        <Fader label="Mic" onChangeEnd={end} />
        <HueSlider label="Hue" onChangeEnd={end} />
      </>,
    )
    expect(track('Mic').getAttribute('aria-valuenow')).toBe('0')
    for (const name of ['Mic', 'Hue']) {
      const { down, up } = drag(track(name))
      down(50)
      up(50)
      down(25)
      up(25)
    }
    expect(end.mock.calls).toEqual([[50], [25], [180], [90]])
  })

  it('stops where the marks say, and says a value out of the limits as the limit', () => {
    const marks = [
      { value: 0, step: 10 },
      { value: 50, step: 25, label: 'half' },
      { value: 100, label: 'all' },
    ]
    const { down, up, onChange } = setup({ marks, defaultValue: 500 })
    expect(track('V').getAttribute('aria-valuenow')).toBe('100')
    for (const x of [33, 66]) {
      down(x)
      up(x)
    }
    expect(onChange.mock.calls).toEqual([[30], [75]])
    expect(screen.getByText('all')).toBeTruthy()
    // One line of text is held to the width of its box in a browser: not the one at the mark, which has none.
    const box = screen.getByText('half').parentElement as HTMLElement
    expect([box.style.width, box.parentElement?.style.width]).toEqual(['', '0px'])
  })

  it('from an origin the fill goes to either side', () => {
    const at = () => [...document.querySelectorAll<HTMLElement>('[style*="right: 50%"], [style*="left: 50%"]')].length
    const { rerender } = render(<Slider aria-label="V" min={-50} max={50} origin={0} value={25} />)
    expect(at()).toBe(1)
    rerender(<Slider aria-label="V" min={-50} max={50} value={25} />)
    expect(at()).toBe(0)
  })

  it('a range from 0 to 100 and a value read by the locale are the defaults; an error stands below', () => {
    render(
      <VesselProvider theme={getTheme('palenight', 'dark')} locale="de-DE">
        <Slider aria-label="Speed" defaultValue={12.5} error="Too fast" />
      </VesselProvider>,
    )
    const s = track('Speed')
    expect(['min', 'max', 'text'].map((k) => s.getAttribute(`aria-value${k}`))).toEqual(['0', '100', '12,5'])
    expect(screen.getByText('Too fast')).toBeTruthy()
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
