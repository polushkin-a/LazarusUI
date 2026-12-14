import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Chip } from './chip'
import { MultiSelect } from './multiselect'
import { Progress, WaveProgress } from './progress'
import { Slider } from './slider'
import { Stepper } from './stepper'

describe('accessible names', () => {
  it('progress bars are named by default and by label', () => {
    render(<Progress value={0.4} />)
    expect(screen.getByRole('progressbar', { name: 'Progress' })).toBeTruthy()
    render(<Progress label="Upload" />)
    expect(screen.getByRole('progressbar', { name: 'Upload' })).toBeTruthy()
    render(<WaveProgress />)
    expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeTruthy()
  })

  it('a slider takes its name from label, aria-label, or a default', () => {
    render(<Slider label="Volume" defaultValue={10} />)
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeTruthy()
    render(<Slider aria-label="Balance" defaultValue={10} />)
    expect(screen.getByRole('slider', { name: 'Balance' })).toBeTruthy()
    render(<Slider compact defaultValue={10} />)
    expect(screen.getByRole('slider', { name: 'Value' })).toBeTruthy()
  })

  it('a stepper names its value and its group', () => {
    render(<Stepper aria-label="Copies" defaultValue={2} suffix=" pcs" />)
    const spin = screen.getByRole('spinbutton', { name: 'Copies' })
    expect(spin.getAttribute('aria-valuetext')).toBe('2 pcs')
    expect(screen.getByRole('group', { name: 'Copies' })).toBeTruthy()
    fireEvent.click(spin)
    expect(screen.getByRole('textbox', { name: 'Copies' })).toBeTruthy()
  })

  it('an input chip is two sibling buttons, not one inside another', () => {
    const onClick = vi.fn()
    const onRemove = vi.fn()
    const { container } = render(<Chip label="Rock" selected onClick={onClick} onRemove={onRemove} />)
    expect(container.querySelector('button button')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Rock' }))
    expect(onClick).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Remove Rock' }))
    expect(onRemove).toHaveBeenCalledOnce()
    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Rock' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('an input chip without its own action, disabled, and with a custom remove label', () => {
    render(<Chip label={<b>Jazz</b>} disabled onRemove={() => {}} />)
    const x = screen.getByRole('button', { name: 'Remove' }) as HTMLButtonElement
    expect(x.disabled).toBe(true)
    expect(screen.getByRole('group').getAttribute('aria-disabled')).toBe('true')
    render(<Chip label="Pop" removeLabel="Drop Pop" onRemove={() => {}} />)
    expect(screen.getByRole('button', { name: 'Drop Pop' })).toBeTruthy()
  })

  it('MultiSelect: "Select all" is a tri-state checkbox; inner boxes are hidden', () => {
    const items = [
      { value: 'a', name: 'Alpha' },
      { value: 'b', name: 'Beta' },
    ]
    const { container } = render(<MultiSelect items={items} selected={['a']} onChange={() => {}} />)
    const all = screen.getByRole('checkbox', { name: /Select all/ })
    expect(all.getAttribute('aria-checked')).toBe('mixed')
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(container.querySelectorAll('[role="checkbox"] [role="checkbox"]:not([aria-hidden="true"])')).toHaveLength(0)
  })
})
