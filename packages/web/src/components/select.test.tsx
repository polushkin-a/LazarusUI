import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Select, type SelectOption } from './select'

const OPTS: SelectOption[] = [
  { value: 'a', label: 'Alpha', group: 'Greek', hint: 'Ctrl+A' },
  { value: 'b', label: 'Beta', group: 'Greek', sub: 'second' },
  { value: 'x', label: 'Ex', group: 'Latin', disabled: true },
  { value: 'pic', label: 'Picture', group: 'Latin', image: 'data:image/png;base64,AA==' },
]

const open = () => fireEvent.click(screen.getByText(/Alpha|Pick one|Picture/))

describe('Select', () => {
  it('closed: the placeholder until something is picked, then its label', () => {
    const { rerender } = render(<Select value="" placeholder="Pick one" options={OPTS} onChange={vi.fn()} />)
    expect(screen.getByText('Pick one')).toBeTruthy()
    rerender(<Select value="a" placeholder="Pick one" options={OPTS} onChange={vi.fn()} />)
    expect(screen.getByText('Alpha')).toBeTruthy()
  })

  it('opens grouped, with hints and second lines; picking reports and closes', () => {
    const onPick = vi.fn()
    render(<Select value="" placeholder="Pick one" options={OPTS} onChange={onPick} />)
    open()
    expect(screen.getByText('Greek')).toBeTruthy()
    expect(screen.getByText('Latin')).toBeTruthy()
    expect(screen.getByText('Ctrl+A')).toBeTruthy()
    expect(screen.getByText('second')).toBeTruthy()
    fireEvent.click(screen.getByText('Beta'))
    expect(onPick).toHaveBeenCalledWith('b')
    expect(screen.queryByText('Greek')).toBeNull()
  })

  it('a disabled option does nothing and keeps the sheet open', () => {
    const onPick = vi.fn()
    render(<Select value="" placeholder="Pick one" options={OPTS} onChange={onPick} />)
    open()
    fireEvent.click(screen.getByText('Ex'))
    expect(onPick).not.toHaveBeenCalled()
    expect(screen.getByText('Greek')).toBeTruthy()
  })

  it('searchable filters by label, says when nothing matches, and forgets the query on close', () => {
    const plain = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ]
    render(<Select value="" placeholder="Pick one" options={plain} onChange={vi.fn()} searchable />)
    open()
    fireEvent.change(screen.getByPlaceholderText('Search…'), { target: { value: 'BE' } })
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.getByText('Beta')).toBeTruthy()
    fireEvent.change(screen.getByPlaceholderText('Search…'), { target: { value: 'zzz' } })
    expect(screen.getByText('No matches')).toBeTruthy()
    fireEvent.click(screen.getByText('Pick one')) // closes
    fireEvent.click(screen.getByText('Pick one')) // reopens, fresh
    expect((screen.getByPlaceholderText('Search…') as HTMLInputElement).value).toBe('')
  })

  it('searchable: keys that drive an IME conversion stay with the IME (no pick, no move)', () => {
    const onChange = vi.fn()
    const plain = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ]
    render(<Select value="" placeholder="Pick one" options={plain} onChange={onChange} searchable />)
    open()
    const box = screen.getByPlaceholderText('Search…')
    fireEvent.keyDown(box, { key: 'ArrowDown', isComposing: true })
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(box, { key: 'Escape', isComposing: true }) // drops the IME candidate, not the sheet
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('Beta')).toBeTruthy() // still open
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('disabled: does not open', () => {
    render(<Select value="" placeholder="Pick one" options={OPTS} onChange={vi.fn()} disabled />)
    open()
    expect(screen.queryByText('Greek')).toBeNull()
  })

  it('an error replaces the note; Browse calls back', () => {
    const onBrowse = vi.fn()
    const { rerender } = render(
      <Select
        value=""
        placeholder="Pick one"
        options={OPTS}
        onChange={vi.fn()}
        helper="Optional"
        onBrowse={onBrowse}
      />,
    )
    expect(screen.getByText('Optional')).toBeTruthy()
    fireEvent.click(screen.getByTitle('Browse'))
    expect(onBrowse).toHaveBeenCalled()
    rerender(
      <Select value="" placeholder="Pick one" options={OPTS} onChange={vi.fn()} helper="Optional" error="Required" />,
    )
    expect(screen.getByText('Required')).toBeTruthy()
    expect(screen.queryByText('Optional')).toBeNull()
  })

  it('a picked option with a picture shows it in the field', () => {
    const { container } = render(<Select value="pic" placeholder="Pick one" options={OPTS} onChange={vi.fn()} />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,AA==')
  })
})
