import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Check } from './check'
import { Toggle } from './toggle'

describe('Toggle', () => {
  it('is a named switch with its state; a click toggles', () => {
    const onToggle = vi.fn()
    const { rerender } = render(
      <Toggle title="Launch at startup" sub="Start with Windows" on={false} onToggle={onToggle} />,
    )
    const sw = screen.getByRole('switch', { name: 'Launch at startup' })
    expect(sw.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByText('Start with Windows')).toBeTruthy()
    fireEvent.click(sw)
    expect(onToggle).toHaveBeenCalledOnce()
    rerender(<Toggle title="Launch at startup" on onToggle={onToggle} />)
    expect(sw.getAttribute('aria-checked')).toBe('true')
  })

  it('disabled: says so and ignores clicks', () => {
    const onToggle = vi.fn()
    render(<Toggle title="Log" on={false} disabled onToggle={onToggle} />)
    const sw = screen.getByRole('switch', { name: 'Log' })
    expect((sw as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(sw)
    expect(onToggle).not.toHaveBeenCalled()
  })
})

describe('Check', () => {
  it('a checkbox: off, on, or mixed (a device with some of its sensors on)', () => {
    const { rerender } = render(<Check on={false} />)
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('false')
    rerender(<Check on />)
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('true')
    rerender(<Check on={false} mixed />)
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('mixed')
  })
})
