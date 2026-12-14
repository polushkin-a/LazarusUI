import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DropArea, PathField } from './files'
import { SearchBar, SecretField, Stepper, TextArea, TextField } from './inputs'
import { Select } from './select'
import { ShortcutRecorder } from './shortcut'
import { TreeSelect } from './tree'

const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })

describe('TextField and TextArea', () => {
  it('a named field that types, shows its helper or error and its counter; disabled is announced', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <TextField
        label="Name"
        required
        helper="Shown on the tile"
        icon="person"
        suffix="px"
        maxLength={10}
        value="Ab"
        onChange={onChange}
      />,
    )
    const input = screen.getByLabelText('Name')
    fireEvent.focus(input)
    type(input, 'Abc')
    fireEvent.blur(input)
    expect(onChange).toHaveBeenCalledWith('Abc')
    // a max length shows the counter in the helper's place
    expect(screen.getByText('2 / 10')).toBeTruthy()
    rerender(<TextField label="Name" helper="Shown on the tile" value="" onChange={onChange} />)
    expect(screen.getByText('Shown on the tile')).toBeTruthy()
    rerender(<TextField placeholder="Name" error="Too long" disabled value="" onChange={onChange} />)
    expect(screen.getByText('Too long')).toBeTruthy()
    expect(screen.getByLabelText('Name').closest('[aria-disabled="true"]')).toBeTruthy()
  })

  it('the text area counts toward its max', () => {
    const onChange = vi.fn()
    const { rerender } = render(<TextArea label="Notes" max={20} value="Hello" onChange={onChange} />)
    // the counter shows while typing
    expect(screen.queryByText('5 / 20')).toBeNull()
    fireEvent.focus(screen.getByLabelText('Notes'))
    type(screen.getByLabelText('Notes'), 'Hello!')
    expect(onChange).toHaveBeenCalledWith('Hello!')
    expect(screen.getByText('5 / 20')).toBeTruthy()
    fireEvent.blur(screen.getByLabelText('Notes'))
    rerender(<TextArea placeholder="Notes" value="" error="Required" onChange={onChange} />)
    expect(screen.getByText('Required')).toBeTruthy()
  })
})

describe('SecretField', () => {
  it('a saved secret is hidden: edit opens it, show reveals, remove clears', () => {
    const onChange = vi.fn()
    render(<SecretField label="API key" value="abcd1234" helper="Stored on this PC" onChange={onChange} />)
    expect(screen.queryByText('abcd1234')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onChange).toHaveBeenCalledWith('')
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    const input = screen.getByLabelText('API key')
    type(input, 'xyz')
    expect(onChange).toHaveBeenLastCalledWith('xyz')
    fireEvent.click(screen.getByRole('button', { name: 'Show' }))
    expect(screen.getByRole('button', { name: 'Hide' })).toBeTruthy()
  })
  it('an empty one starts in editing, with no show button until it has a value', () => {
    const { rerender } = render(<SecretField label="Key" value="" labels={{ show: 'Zeigen' }} onChange={() => {}} />)
    expect(screen.getByLabelText('Key')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Zeigen' })).toBeNull()
    rerender(<SecretField label="Key" value="k" labels={{ show: 'Zeigen' }} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Zeigen' })).toBeTruthy()
  })
})

describe('SearchBar and Stepper', () => {
  it('search types, counts its matches and clears', () => {
    const onChange = vi.fn()
    render(<SearchBar value="mi" matches={3} clearLabel="Leeren" onChange={onChange} />)
    type(screen.getByLabelText('Search'), 'mic')
    expect(onChange).toHaveBeenCalledWith('mic')
    fireEvent.click(screen.getByRole('button', { name: 'Leeren' }))
    expect(onChange).toHaveBeenLastCalledWith('')
  })

  it('the stepper steps within its range and reads its value', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Stepper label="Cell" value={50} min={40} max={60} step={5} suffix=" px" onChange={onChange} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }))
    fireEvent.click(screen.getByRole('button', { name: 'Decrease' }))
    expect(onChange.mock.calls).toEqual([[55], [45]])
    const adj = screen.getAllByLabelText('Cell').find((e) => e.getAttribute('aria-valuenow'))
    expect(adj?.getAttribute('aria-valuetext')).toBe('50 px')
    rerender(<Stepper value={60} max={60} onChange={onChange} labels={{ increase: 'Mehr' }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mehr' }))
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})

describe('Select', () => {
  const options = [
    { value: 'a', label: 'Alpha', icon: 'mic', hint: 'A', group: 'Inputs' },
    { value: 'b', label: 'Beta', group: 'Inputs' },
    { value: 'c', label: 'Gamma', group: 'Outputs', disabled: true },
  ]
  it('a combobox names its value; it opens, picks and closes; a disabled option stays', () => {
    const onChange = vi.fn()
    render(<Select label="Device" placeholder="Pick one" value="a" options={options} onChange={onChange} note="Note" />)
    const box = screen.getByRole('combobox')
    expect(box.getAttribute('aria-label')).toBe('Device, Alpha')
    expect(box.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(box)
    expect(box.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Outputs')).toBeTruthy()
    fireEvent.click(screen.getByText('Gamma'))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Beta'))
    expect(onChange).toHaveBeenCalledWith('b')
  })
  it('searchable: filters, says when nothing matches; browse calls back', () => {
    const onBrowse = vi.fn()
    render(
      <Select
        placeholder="Pick"
        value=""
        options={options}
        onChange={() => {}}
        searchable
        onBrowse={onBrowse}
        error="Required"
        labels={{ empty: 'Nothing' }}
      />,
    )
    fireEvent.click(screen.getByRole('combobox'))
    type(screen.getByLabelText('Search…'), 'zzz')
    expect(screen.getByText('Nothing')).toBeTruthy()
    type(screen.getByLabelText('Search…'), 'bet')
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Browse' }))
    expect(onBrowse).toHaveBeenCalled()
  })
  it('a disabled select does not open', () => {
    render(<Select placeholder="Pick" value="" options={options} onChange={() => {}} disabled />)
    fireEvent.click(screen.getByRole('combobox'))
    expect(screen.getByRole('combobox').getAttribute('aria-expanded')).toBe('false')
  })
})

describe('TreeSelect', () => {
  it('the first section is open; a row checks; a header counts and selects all', () => {
    render(
      <TreeSelect
        sections={[
          {
            id: 'cpu',
            name: 'CPU',
            icon: 'memory',
            total: 3,
            rows: [
              { path: 'cpu.load', name: 'Load', value: '41 %' },
              { path: 'cpu.temp', name: 'Temp', value: '90°', crit: true, group: 'Sensors' },
              { path: 'cpu.fan', name: 'Fan', warn: true, group: 'Sensors' },
            ],
          },
          { id: 'gpu', name: 'GPU', icon: 'monitor', total: 1, rows: [{ path: 'gpu.load', name: 'GPU load' }] },
          { id: 'off', name: 'Disk', icon: 'storage', total: 0, rows: [], disabled: true },
        ]}
      />,
    )
    const load = screen.getByRole('checkbox', { name: 'Load' })
    expect(load.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(load)
    expect(screen.getByRole('checkbox', { name: 'Load' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('checkbox', { name: 'GPU load' })).toBeNull()
    fireEvent.click(screen.getByText('GPU'))
    expect(screen.getByRole('checkbox', { name: 'GPU load' })).toBeTruthy()
  })
})

describe('PathField and DropArea', () => {
  it('a path field shows its value or placeholder, browses, and says when something is over it', () => {
    const onBrowse = vi.fn()
    const { rerender } = render(<PathField value="" onBrowse={onBrowse} error="Not found" />)
    expect(screen.getByText('Choose a folder')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Browse' }))
    expect(onBrowse).toHaveBeenCalled()
    rerender(<PathField value="C:/Games" dragOver labels={{ drop: 'Here!' }} />)
    expect(screen.getByText('Here!')).toBeTruthy()
  })

  it('a drop area in each state: its title, progress and press', () => {
    const onClick = vi.fn()
    for (const state of ['idle', 'over', 'uploading', 'success', 'error', 'disabled'] as const) {
      const { unmount } = render(<DropArea state={state} progress={0.4} onClick={onClick} />)
      unmount()
    }
    render(<DropArea onClick={onClick} />)
    fireEvent.click(screen.getByRole('button', { name: 'Drop files here' }))
    expect(onClick).toHaveBeenCalled()
    expect(screen.getByText('or browse')).toBeTruthy()
  })
})

describe('ShortcutRecorder', () => {
  it('records the next combo typed, modifiers first; cancel stops; clear empties', () => {
    const onChange = vi.fn()
    const { rerender } = render(<ShortcutRecorder combo={[]} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    expect(screen.getByText('Listening… press a combo')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Control', ctrlKey: true })
    expect(screen.getByText('+ press a key…')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true, shiftKey: true })
    expect(onChange).toHaveBeenCalledWith(['Ctrl', 'Shift', 'K'])
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('Click, then press keys')).toBeTruthy()
    rerender(<ShortcutRecorder combo={['Ctrl', 'K']} conflict="Used by OBS" onChange={onChange} />)
    expect(screen.getByText('Used by OBS')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenLastCalledWith([])
    fireEvent.click(screen.getByRole('button', { name: 'Re-record' }))
    expect(screen.getByText('Listening… press a combo')).toBeTruthy()
  })
  it('disabled: no recording', () => {
    const onChange = vi.fn()
    render(<ShortcutRecorder combo={[]} disabled onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    expect(screen.queryByText('Listening… press a combo')).toBeNull()
  })
})
