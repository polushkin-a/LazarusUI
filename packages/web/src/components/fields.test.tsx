import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Check } from './check'
import { Toggle } from './toggle'

describe('Toggle', () => {
  it('is a named switch with its state; a click toggles', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Toggle label="Launch at startup" sub="Start with Windows" on={false} onChange={onChange} />,
    )
    const sw = screen.getByRole('switch', { name: 'Launch at startup' })
    expect(sw.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByText('Start with Windows')).toBeTruthy()
    fireEvent.click(sw)
    expect(onChange).toHaveBeenCalledWith(true)
    rerender(<Toggle label="Launch at startup" on onChange={onChange} />)
    expect(sw.getAttribute('aria-checked')).toBe('true')
  })

  it('disabled: says so and ignores clicks', () => {
    const onChange = vi.fn()
    render(<Toggle label="Log" on={false} disabled onChange={onChange} />)
    const sw = screen.getByRole('switch', { name: 'Log' })
    expect((sw as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(sw)
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('Check', () => {
  it('a checkbox: off, on, or mixed (a folder with some of its files ticked)', () => {
    const { rerender } = render(<Check on={false} />)
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('false')
    rerender(<Check on />)
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('true')
    rerender(<Check on={false} mixed />)
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('mixed')
  })
})
