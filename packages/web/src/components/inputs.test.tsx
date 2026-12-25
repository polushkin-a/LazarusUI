import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SearchBar } from './search'
import { SecretField } from './secret'
import { TextArea, TextField } from './textfield'

describe('TextArea', () => {
  it('the counter shows while focused, with the limit when there is one; an error replaces it', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <TextArea label="Notes" value="hello" placeholder="Write" maxLength={20} onChange={onChange} />,
    )
    const area = screen.getByPlaceholderText('Write')
    expect(screen.queryByText('5 / 20')).toBeNull()
    fireEvent.focus(area)
    expect(screen.getByText('5 / 20')).toBeTruthy()
    fireEvent.change(area, { target: { value: 'hello!' } })
    expect(onChange).toHaveBeenCalledWith('hello!')
    rerender(<TextArea value="hello" placeholder="Write" onChange={onChange} />)
    expect(screen.getByText('5')).toBeTruthy()
    fireEvent.blur(area)
    expect(screen.queryByText('5')).toBeNull()
    rerender(<TextArea value="hello" placeholder="Write" error="Too long" onChange={onChange} />)
    expect(screen.getByText('Too long')).toBeTruthy()
  })
})

describe('TextField', () => {
  it('label with the required mark; typing reports', () => {
    const onChange = vi.fn()
    render(<TextField label="Name" required value="" placeholder="Type" onChange={onChange} />)
    expect(screen.getByText('*')).toBeTruthy()
    fireEvent.change(screen.getByPlaceholderText('Type'), { target: { value: 'Bob' } })
    expect(onChange).toHaveBeenCalledWith('Bob')
  })

  it('below the field: the error, else a counter, else the helper', () => {
    const { rerender } = render(<TextField value="abc" helper="Help" onChange={vi.fn()} />)
    expect(screen.getByText('Help')).toBeTruthy()
    rerender(<TextField value="abc" helper="Help" maxLength={10} onChange={vi.fn()} />)
    expect(screen.getByText('3 / 10')).toBeTruthy()
    rerender(<TextField value="abc" helper="Help" maxLength={10} error="Too short" onChange={vi.fn()} />)
    expect(screen.getByText('Too short')).toBeTruthy()
    expect(screen.queryByText('3 / 10')).toBeNull()
  })
})

describe('SecretField', () => {
  it('a saved key is masked — only its first 4 characters show; Remove clears it', () => {
    const onChange = vi.fn()
    render(<SecretField value="abcd1234567890" onChange={onChange} />)
    expect(screen.getByText(/^abcd•+$/)).toBeTruthy()
    expect(screen.queryByText(/1234/)).toBeNull()
    fireEvent.click(screen.getByText('Remove'))
    expect(onChange).toHaveBeenCalledWith('')
  })

  it('a short secret (a PIN, a password) shows none of itself when masked', () => {
    render(<SecretField value="1234" onChange={vi.fn()} />)
    expect(screen.queryByText(/1/)).toBeNull()
    expect(screen.getByText(/^•+$/)).toBeTruthy()
  })

  it('Remove opens the input for the new secret, which stays open as it is typed', () => {
    function Host() {
      const [v, setV] = useState('abcd1234567890')
      return <SecretField value={v} placeholder="Paste the key" onChange={setV} />
    }
    render(<Host />)
    fireEvent.click(screen.getByText('Remove'))
    fireEvent.change(screen.getByPlaceholderText('Paste the key'), { target: { value: 'n' } })
    expect(screen.getByDisplayValue('n')).toBeTruthy()
    expect(screen.queryByText('Edit')).toBeNull()
  })

  it('cleared by the app, it stays open while the new secret is typed', () => {
    const { rerender } = render(<SecretField value="abcd1234567890" placeholder="Paste the key" onChange={vi.fn()} />)
    rerender(<SecretField value="" placeholder="Paste the key" onChange={vi.fn()} />)
    rerender(<SecretField value="n" placeholder="Paste the key" onChange={vi.fn()} />)
    expect(screen.getByDisplayValue('n')).toBeTruthy()
    expect(screen.queryByText('Edit')).toBeNull()
  })

  it('Edit opens a password input; the eye toggles it; leaving with a value masks it again', () => {
    render(<SecretField value="abcd1234" onChange={vi.fn()} />)
    fireEvent.click(screen.getByText('Edit'))
    const input = screen.getByDisplayValue('abcd1234') as HTMLInputElement
    expect(input.type).toBe('password')
    fireEvent.click(screen.getByTitle('Show'))
    expect(input.type).toBe('text')
    fireEvent.click(screen.getByTitle('Hide'))
    expect(input.type).toBe('password')
    fireEvent.blur(input)
    expect(screen.getByText('Edit')).toBeTruthy()
  })

  it('empty: straight to the input, which stays open when left empty', () => {
    const onChange = vi.fn()
    render(<SecretField value="" placeholder="Paste the key" onChange={onChange} />)
    const input = screen.getByPlaceholderText('Paste the key')
    fireEvent.change(input, { target: { value: 'k' } })
    expect(onChange).toHaveBeenCalledWith('k')
    fireEvent.blur(input)
    expect(screen.getByPlaceholderText('Paste the key')).toBeTruthy()
    expect(screen.queryByTitle('Show')).toBeNull() // no eye without a value
  })
})

describe('SearchBar', () => {
  it('match count and Clear appear only while there is a query', () => {
    const onChange = vi.fn()
    const { rerender } = render(<SearchBar value="" matches={3} onChange={onChange} />)
    expect(screen.queryByTitle('Clear')).toBeNull()
    rerender(<SearchBar value="plan" matches={3} onChange={onChange} />)
    expect(screen.getByText('3')).toBeTruthy()
    fireEvent.click(screen.getByTitle('Clear'))
    expect(onChange).toHaveBeenCalledWith('')
  })

  it('Enter that confirms an IME conversion does not submit; a plain Enter does', () => {
    const onSubmit = vi.fn()
    render(<SearchBar defaultValue="とうきょう" onSubmit={onSubmit} />)
    const input = screen.getByRole('searchbox')
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 }) // Safari reports composition this way
    expect(onSubmit).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledWith('とうきょう')
  })
})
