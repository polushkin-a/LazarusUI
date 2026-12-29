import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DatePicker, Fader, NumberField, Progress, RangeSlider, Slider, Stepper } from '..'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
const now = (i = 0) => screen.getAllByRole('slider')[i]?.getAttribute('aria-valuenow')
const press = (...keys: string[]) => keys.forEach((key) => void fireEvent.keyDown(screen.getByRole('slider'), { key }))

describe('marks of a slider', () => {
  const marks = [
    { value: 0, label: '0', step: 5 },
    10,
    { value: 20, label: 'x', step: 40 },
    { value: 100, label: '100' },
  ]

  it('the step changes at the marks, for the arrows and for a press', () => {
    const onChange = vi.fn()
    render(<Slider label="V" marks={marks} defaultValue={10} onChange={onChange} />)
    press('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'End', 'PageDown', 'Home')
    expect(onChange.mock.calls.flat()).toEqual([15, 20, 60, 100, 60, 20, 100, 60, 0])
    const track = screen.getByRole('slider')
    track.getBoundingClientRect = () => ({ left: 0, right: 100, width: 100 }) as DOMRect
    fireEvent.pointerDown(track, { clientX: 41, button: 0 })
    expect(now()).toBe('60')
  })

  it('stand at their values, with labels under them; those at the ends keep within the track', () => {
    const { container } = render(<Slider label="V" marks={marks} spacing="even" defaultValue={15} />)
    const at = (c: string) =>
      [...container.querySelectorAll<HTMLElement>(c)].map((e) => e.style.getPropertyValue('--_t'))
    expect(at('.vsl-marks__label').map(Number.parseFloat).map(Math.round)).toEqual([0, 67, 100])
    expect([...container.querySelectorAll('.vsl-marks__label')].map((e) => e.getAttribute('data-edge'))).toEqual([
      'start',
      null,
      'end',
    ])
    expect(at('.vsl-marks__tick').map(Number.parseFloat).map(Math.round)).toEqual([33, 67])
    expect(container.querySelectorAll('.vsl-marks__tick[data-over]')).toHaveLength(1)
  })

  it('`step={null}` stops at them only; the two ends of a range too', () => {
    const { unmount } = render(<Slider label="V" step={null} marks={[10, 30, 90]} defaultValue={10} />)
    press('ArrowRight')
    expect(now()).toBe('30')
    unmount()
    render(<RangeSlider label="V" step={null} marks={[10, 30, 90]} defaultValue={[10, 90]} />)
    fireEvent.keyDown(screen.getAllByRole('slider')[1] as HTMLElement, { key: 'ArrowLeft' })
    expect([now(0), now(1)]).toEqual(['10', '30'])
  })

  it('from an origin the fill goes to either side of it', () => {
    const fill = () => {
      const { style } = document.querySelector('.vsl-slider') as HTMLElement
      return [style.getPropertyValue('--_from'), style.getPropertyValue('--_to')]
    }
    const { rerender, container } = render(<Slider label="V" min={-50} max={50} origin={0} value={25} />)
    expect(fill()).toEqual(['50%', '75%'])
    rerender(<Slider label="V" min={-50} max={50} origin={0} value={-25} />)
    expect([fill(), container.querySelector('.vsl-slider__origin[data-below]')]).toEqual([
      ['25%', '50%'],
      expect.anything(),
    ])
    rerender(<Slider label="V" min={-50} max={50} value={-25} />)
    expect([fill(), container.querySelector('.vsl-slider__origin')]).toEqual([['', ''], null])
  })
})

it('a value out of the limits is shown and said as the limit', () => {
  render(
    <>
      <Slider label="a" value={170} />
      <Fader label="b" value={-5} />
      <RangeSlider label="c" value={[-9, 900]} />
      <Progress value={1.7} />
      <Progress value={Number.NaN} />
    </>,
  )
  expect([0, 1, 2, 3].map(now)).toEqual(['100', '0', '0', '100'])
  expect(screen.getAllByRole('progressbar').map((e) => e.getAttribute('aria-valuenow'))).toEqual(['100', null])
})

it('the compact slider leaves out its read-out, and takes its colour', () => {
  const { container } = render(<Slider compact readout={false} color="red" value={5} />)
  expect(container.querySelector('.vsl-slider__readout')).toBeNull()
  expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--vsl-slider-fill')).toBe('red')
})

it('the fader takes a unit, a format and a colour that depends on the value', () => {
  const color = (v: number) => (v > 50 ? 'red' : undefined)
  const ui = (value: number) => (
    <Fader label="F" suffix=" dB" format={(v) => v.toFixed(1)} color={color} value={value} />
  )
  const { container, rerender } = render(ui(60))
  const fill = () => (container.firstElementChild as HTMLElement).style.getPropertyValue('--vsl-fader-fill')
  expect([screen.getByRole('slider').getAttribute('aria-valuetext'), fill()]).toEqual(['60.0 dB', 'red'])
  rerender(ui(40))
  expect(fill()).toBe('')
})

it('an iPhone gets a keyboard with a minus where a number may be negative', () => {
  const modes = () => {
    render(
      <>
        <NumberField aria-label="a" />
        <NumberField aria-label="b" min={0} />
        <Stepper aria-label="c" min={-5} />
      </>,
    )
    fireEvent.click(screen.getByRole('spinbutton', { name: 'c' }))
    const read = [...document.querySelectorAll('input')].flatMap((e) => e.inputMode || [])
    cleanup()
    return read
  }
  expect(modes()).toEqual(['decimal', 'decimal', 'decimal'])
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('iPhone')
  expect(modes()).toEqual(['text', 'decimal', 'text'])
})

describe('DatePicker', () => {
  it('writes and reads a format of the app', () => {
    const onChange = vi.fn()
    render(<DatePicker label="Due" locale="en" format="yyyy/MM/dd" defaultValue="2026-03-01" onChange={onChange} />)
    const input = screen.getByRole('textbox', { name: 'Due' }) as HTMLInputElement
    expect([input.value, input.placeholder, input.inputMode]).toEqual(['2026/03/01', 'yyyy/mm/dd', 'numeric'])
    fireEvent.change(input, { target: { value: '20260412' } })
    fireEvent.blur(input)
    expect([input.value, onChange.mock.lastCall]).toEqual(['2026/04/12', ['2026-04-12']])
  })

  it('its button opens the calendar, and a day picked there goes into the field', () => {
    render(<DatePicker label="Due" locale="en-GB" format="d MMMM yyyy" defaultValue="2026-03-01" />)
    fireEvent.click(screen.getByRole('button', { name: 'Choose a date' }))
    fireEvent.click(screen.getByRole('button', { name: /12 March 2026/ }))
    const input = screen.getByRole('textbox', { name: 'Due' }) as HTMLInputElement
    expect([input.value, input.inputMode, screen.queryByRole('dialog')]).toEqual(['12 March 2026', 'text', null])
  })

  it('an arrow of the calendar keeps the focus at the last month', () => {
    render(<DatePicker label="Due" locale="en" defaultOpen defaultValue="2026-03-01" max="2026-04-10" />)
    const next = screen.getByRole('button', { name: 'Next month' })
    next.focus()
    fireEvent.click(next)
    expect([document.activeElement, next.getAttribute('aria-disabled')]).toEqual([next, 'true'])
    fireEvent.click(next)
    expect(document.querySelector('.vsl-calendar__title')?.textContent).toBe('April 2026')
  })
})
