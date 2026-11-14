import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Stepper } from './stepper'

describe('Stepper', () => {
  it('− and + step within the limits; a button at its limit is disabled', () => {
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
    expect((screen.getByTitle('Increase') as HTMLButtonElement).disabled).toBe(true)
    rerender(<Stepper value={0} min={0} max={10} onChange={onChange} />)
    expect((screen.getByTitle('Decrease') as HTMLButtonElement).disabled).toBe(true)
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
})
