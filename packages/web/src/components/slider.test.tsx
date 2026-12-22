import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HueSlider, Slider } from './slider'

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

describe('HueSlider', () => {
  it('is a 0–360 slider read in degrees, on a rainbow track, its value painted the picked hue', () => {
    const { container } = render(<HueSlider label="Seed hue" value={120} onChange={() => {}} />)
    const s = screen.getByRole('slider', { name: 'Seed hue' })
    expect(s.getAttribute('aria-valuemin')).toBe('0')
    expect(s.getAttribute('aria-valuemax')).toBe('360')
    expect(s.getAttribute('aria-valuetext')).toBe('120°')
    const root = container.firstElementChild as HTMLElement
    expect(root.hasAttribute('data-hue')).toBe(true)
    expect(root.style.getPropertyValue('--vsl-hue-track')).toMatch(/^linear-gradient\(to right, #/)
    expect(root.style.getPropertyValue('--vsl-slider-fill')).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('moves by keys, controlled or not, and repaints with the new hue', () => {
    const onChange = vi.fn()
    const { container } = render(<HueSlider label="Hue" defaultValue={200} step={10} onChange={onChange} />)
    const s = screen.getByRole('slider')
    const before = (container.firstElementChild as HTMLElement).style.getPropertyValue('--vsl-slider-fill')
    fireEvent.keyDown(s, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith(210)
    expect(s.getAttribute('aria-valuenow')).toBe('210')
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--vsl-slider-fill')).not.toBe(before)
    fireEvent.keyDown(s, { key: 'End' })
    expect(s.getAttribute('aria-valuenow')).toBe('360')
  })

  it('keeps a style of its own next to the track and formats as asked', () => {
    const { container } = render(
      <HueSlider aria-label="Accent" value={10} format={(v) => `${v} deg`} style={{ marginTop: 4 }} />,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.style.marginTop).toBe('4px')
    expect(root.style.getPropertyValue('--vsl-hue-track')).not.toBe('')
    expect(screen.getByRole('slider', { name: 'Accent' }).getAttribute('aria-valuetext')).toBe('10 deg')
  })
})
