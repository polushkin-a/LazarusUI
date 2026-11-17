import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Slider } from './slider'

describe('Slider', () => {
  it('is a named slider with its value, in every form', () => {
    for (const form of [{}, { compact: true }, { inline: true }]) {
      const { unmount } = render(
        <Slider {...form} label="Volume" min={0} max={100} step={5} value={40} display="40 %" onChange={() => {}} />,
      )
      const s = screen.getByRole('slider', { name: 'Volume' })
      expect(s.getAttribute('aria-valuenow')).toBe('40')
      expect(s.getAttribute('aria-valuemin')).toBe('0')
      expect(s.getAttribute('aria-valuemax')).toBe('100')
      expect(s.getAttribute('aria-valuetext')).toBe('40 %')
      expect(s.tabIndex).toBe(0)
      unmount()
    }
  })

  it('keys move it: arrows a step, Page a tenth, Home / End the ends — clamped, nothing at a limit', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Slider label="V" min={0} max={100} step={5} value={40} display="" onChange={onChange} />,
    )
    const s = screen.getByRole('slider')
    const press = (key: string) => fireEvent.keyDown(s, { key })
    press('ArrowRight')
    expect(onChange).toHaveBeenLastCalledWith(45)
    press('ArrowDown')
    expect(onChange).toHaveBeenLastCalledWith(35)
    press('PageUp')
    expect(onChange).toHaveBeenLastCalledWith(50)
    press('Home')
    expect(onChange).toHaveBeenLastCalledWith(0)
    press('End')
    expect(onChange).toHaveBeenLastCalledWith(100)
    press('Tab') // not ours
    expect(onChange).toHaveBeenCalledTimes(5)
    rerender(<Slider label="V" min={0} max={100} step={5} value={100} display="" onChange={onChange} />)
    press('ArrowUp')
    expect(onChange).toHaveBeenCalledTimes(5)
  })

  it('a disabled one is out of the tab order', () => {
    render(<Slider disabled label="V" min={0} max={1} value={0} display="" onChange={() => {}} />)
    const s = screen.getByRole('slider')
    expect(s.tabIndex).toBe(-1)
    expect(s.getAttribute('aria-disabled')).toBe('true')
  })
})
