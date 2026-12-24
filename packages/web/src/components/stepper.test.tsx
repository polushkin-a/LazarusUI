import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Stepper } from './stepper'

describe('Stepper', () => {
  it('− and + step within the limits; a button at its limit is aria-disabled', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Stepper value={5} min={0} max={10} step={3} onChange={onChange} />)
    fireEvent.click(screen.getByTitle('Increase'))
    expect(onChange).toHaveBeenLastCalledWith(8)
    fireEvent.click(screen.getByTitle('Decrease'))
    expect(onChange).toHaveBeenLastCalledWith(2)
    rerender(<Stepper value={9} min={0} max={10} step={3} onChange={onChange} />)
    fireEvent.click(screen.getByTitle('Increase'))
    expect(onChange).toHaveBeenLastCalledWith(10) // clamped
    rerender(<Stepper value={10} min={0} max={10} onChange={onChange} />)
    expect(screen.getByTitle('Increase').getAttribute('aria-disabled')).toBe('true')
    rerender(<Stepper value={0} min={0} max={10} onChange={onChange} />)
    expect(screen.getByTitle('Decrease').getAttribute('aria-disabled')).toBe('true')
    rerender(<Stepper value={0} min={0} max={10} disabled onChange={onChange} />)
    expect((screen.getByTitle('Decrease') as HTMLButtonElement).disabled).toBe(true)
  })

  it('a button that reaches its limit keeps the keyboard focus and then does nothing', () => {
    const onChange = vi.fn()
    render(<Stepper defaultValue={1} min={0} max={10} onChange={onChange} />)
    const dec = screen.getByTitle('Decrease') as HTMLButtonElement
    dec.focus()
    fireEvent.click(dec)
    expect(onChange).toHaveBeenLastCalledWith(0)
    expect(dec.disabled).toBe(false) // a disabled button would drop the focus to <body>
    expect(document.activeElement).toBe(dec)
    expect(dec.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(dec)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('a decimal comma is a decimal point', () => {
    const onChange = vi.fn()
    render(<Stepper defaultValue={5} onChange={onChange} />)
    fireEvent.click(screen.getByText('5'))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '7,5' } })
    fireEvent.blur(screen.getByRole('textbox'))
    expect(onChange.mock.calls).toEqual([[7.5]])
  })

  it('tap the value to type one: clamped on blur; not a number changes nothing', () => {
    const onChange = vi.fn()
    render(<Stepper value={5} max={100} suffix=" ms" onChange={onChange} />)
    expect(screen.getByText('ms')).toBeTruthy()
    fireEvent.click(screen.getByText('5'))
    const input = screen.getByDisplayValue('5')
    fireEvent.change(input, { target: { value: '250' } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenLastCalledWith(100)
    fireEvent.click(screen.getByText('5'))
    const again = screen.getByDisplayValue('5')
    fireEvent.change(again, { target: { value: 'abc' } })
    fireEvent.blur(again)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('Enter that confirms an IME conversion keeps the field open', () => {
    const onChange = vi.fn()
    render(<Stepper value={5} onChange={onChange} />)
    fireEvent.click(screen.getByText('5'))
    const input = screen.getByDisplayValue('5')
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    expect(screen.getByDisplayValue('5')).toBe(input)
  })
})
