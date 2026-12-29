import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { Combobox } from './combobox'
import { DropArea, PathField } from './files'
import { TextArea, TextField } from './inputs'
import { SearchBar } from './search'
import { SecretField } from './secret'
import { Select } from './select'
import { ShortcutRecorder } from './shortcut'
import { Stepper } from './stepper'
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
    const { rerender } = render(<TextArea label="Notes" maxLength={20} value="Hello" onChange={onChange} />)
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
    render(<SecretField label="API key" value="abcd1234" helper="Stored on this device" onChange={onChange} />)
    expect(screen.queryByText(/abcd/)).toBeNull() // a short secret shows none of itself
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onChange).toHaveBeenCalledWith('')
    cleanup()
    render(<SecretField label="API key" value="abcd1234" helper="Stored on this device" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    const input = screen.getByLabelText('API key')
    type(input, 'xyz')
    expect(onChange).toHaveBeenLastCalledWith('xyz')
    fireEvent.click(screen.getByRole('button', { name: 'Show' }))
    expect(screen.getByRole('button', { name: 'Hide' })).toBeTruthy()
  })
  it('removed, it opens for the new secret, which stays in the input as it is typed', () => {
    function Host() {
      const [v, setV] = useState('sk-abcdef123456')
      return <SecretField label="Key" value={v} onChange={setV} />
    }
    render(<Host />)
    expect(screen.getByText(/^sk-a•+$/)).toBeTruthy() // a long one shows its head
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    type(screen.getByLabelText('Key'), 'n')
    expect(screen.getByLabelText('Key')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })
  it('cleared by the app, it stays open while the new secret is typed', () => {
    const { rerender } = render(<SecretField label="Key" value="sk-abcdef123456" onChange={() => {}} />)
    rerender(<SecretField label="Key" value="" onChange={() => {}} />)
    rerender(<SecretField label="Key" value="n" onChange={() => {}} />)
    expect(screen.getByLabelText('Key')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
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
    render(<SearchBar value="mi" matches={3} labels={{ clear: 'Leeren' }} onChange={onChange} />)
    type(screen.getByLabelText('Search'), 'mic')
    expect(onChange).toHaveBeenCalledWith('mic')
    fireEvent.click(screen.getByRole('button', { name: 'Leeren' }))
    expect(onChange).toHaveBeenLastCalledWith('')
  })

  it('the stepper steps without float noise; disabled, neither its buttons nor a screen reader move it', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Stepper aria-label="Gain" value={0.2} min={0} max={1} step={0.1} onChange={onChange} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }))
    expect(onChange).toHaveBeenLastCalledWith(0.3)
    onChange.mockClear()
    rerender(<Stepper aria-label="Gain" value={0.2} min={0} max={1} step={0.1} disabled onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }))
    const adj = screen.getAllByLabelText('Gain').find((e) => e.getAttribute('aria-valuenow')) as HTMLElement
    const props = Object.entries(adj).find(([k]) => k.startsWith('__reactProps'))?.[1] as {
      onAccessibilityAction?: (e: { nativeEvent: { actionName: string } }) => void
    }
    props.onAccessibilityAction?.({ nativeEvent: { actionName: 'increment' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('the stepper steps within its range and reads its value', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Stepper aria-label="Cell" value={50} min={40} max={60} step={5} suffix=" px" onChange={onChange} />,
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
    render(
      <Select
        aria-label="Device"
        placeholder="Pick one"
        value="a"
        options={options}
        onChange={onChange}
        helper="Note"
      />,
    )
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
  it('options without a group show beside the grouped ones', () => {
    const onChange = vi.fn()
    render(
      <Select placeholder="Pick" value="" options={[{ value: 'x', label: 'Loose' }, ...options]} onChange={onChange} />,
    )
    fireEvent.click(screen.getByRole('combobox'))
    fireEvent.click(screen.getByText('Loose'))
    expect(onChange).toHaveBeenCalledWith('x')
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

describe('a long list of options', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ value: `${i}`, label: `Option ${i}` }))
  const grouped = many.map((o, i) => ({ ...o, group: i < 20 ? 'First' : 'Second' }))
  const scrolls = () => {
    const to = vi.fn()
    // react-native-web scrolls the node itself
    HTMLElement.prototype.scroll = function (this: HTMLElement, o: ScrollToOptions) {
      to(o.top)
    } as HTMLElement['scroll']
    return to
  }
  const row = (name: string) => screen.getByRole('option', { name })

  it('scrolls inside its sheet, and opens with the chosen option in sight', () => {
    const to = scrolls()
    render(<Select placeholder="Pick" value="30" options={many} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('combobox'))
    const list = row('Option 0').parentElement?.parentElement as HTMLElement
    expect([list.style.maxHeight, getComputedStyle(list).overflowY]).toEqual(['310px', 'auto'])
    layout(row('Option 30'), 300, 40, false, 1260)
    expect(to.mock.calls).toEqual([[1260 - (310 - 40) / 2]])
    // Laid out again (the text grew, the window turned): the list stays where the user has it.
    layout(row('Option 30'), 300, 60, false, 1800)
    expect(to).toHaveBeenCalledTimes(1)
  })

  it('counts the group the option is in, whichever is laid out first; one already in sight moves nothing', () => {
    const to = scrolls()
    const { unmount } = render(<Combobox label="Pick" value="25" options={grouped} />)
    fireEvent.focus(screen.getByRole('combobox'))
    layout(row('Option 25'), 300, 40, false, 240)
    expect(to).not.toHaveBeenCalled()
    layout(row('Option 25').parentElement as HTMLElement, 300, 900, false, 870)
    expect(to.mock.calls).toEqual([[870 + 240 - 135]])
    unmount()
    render(<Select placeholder="Pick" value="2" options={many} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('combobox'))
    layout(row('Option 2'), 300, 40, false, 84)
    expect(to).toHaveBeenCalledTimes(1)
  })
})

describe('TreeSelect', () => {
  it('the first section is open; a row checks; a header counts and selects all', () => {
    const onChange = vi.fn()
    render(
      <TreeSelect
        onChange={onChange}
        sections={[
          {
            id: 'docs',
            name: 'Documents',
            icon: 'folder',
            total: 3,
            rows: [
              { path: 'docs/notes', name: 'Notes', value: '12 KB' },
              { path: 'docs/plan', name: 'Plan', value: '3 MB', crit: true, group: 'Shared' },
              { path: 'docs/draft', name: 'Draft', warn: true, group: 'Shared' },
            ],
          },
          { id: 'photos', name: 'Photos', icon: 'image', total: 1, rows: [{ path: 'photos/beach', name: 'Beach' }] },
          { id: 'off', name: 'Archive', icon: 'storage', total: 0, rows: [], disabled: true },
        ]}
      />,
    )
    const notes = screen.getByRole('checkbox', { name: 'Notes' })
    expect(notes.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(notes)
    expect(screen.getByRole('checkbox', { name: 'Notes' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('checkbox', { name: 'Beach' })).toBeNull()
    fireEvent.click(screen.getByText('Photos'))
    expect(screen.getByRole('checkbox', { name: 'Beach' })).toBeTruthy()
    const docs = () => screen.getByRole('button', { name: /^Documents/ })
    expect([docs().getAttribute('aria-label'), screen.getByText('1/3')]).toEqual([
      'Documents, 1 of 3',
      expect.anything(),
    ])
    // The box before the name: all of them, then none.
    const tick = () => fireEvent.click(docs().querySelector('[tabindex]') as Element)
    tick()
    expect([docs().getAttribute('aria-label'), docs().getAttribute('aria-expanded')]).toEqual([
      'Documents, 3 of 3',
      'true',
    ])
    tick()
    expect(onChange.mock.calls).toEqual([[['docs/notes']], [['docs/notes', 'docs/plan', 'docs/draft']], [[]]])
  })
})

describe('TreeSelect value', () => {
  const sections = [
    {
      id: 'docs',
      name: 'Documents',
      icon: 'folder',
      total: 2,
      rows: [
        { path: 'docs/notes', name: 'Notes' },
        { path: 'docs/draft', name: 'Draft', group: 'Shared' },
      ],
    },
  ]
  const ticked = (name: string) => screen.getByRole('checkbox', { name }).getAttribute('aria-checked')

  it('uncontrolled: starts from defaultValue and reports every ticked path', () => {
    const onChange = vi.fn()
    render(
      <TreeSelect
        sections={sections}
        defaultValue={['docs/draft']}
        defaultExpanded={['docs', 'docs/Shared']}
        onChange={onChange}
      />,
    )
    expect(ticked('Draft')).toBe('true')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Notes' }))
    expect(onChange).toHaveBeenLastCalledWith(['docs/draft', 'docs/notes'])
    expect(ticked('Notes')).toBe('true')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Draft' }))
    expect(onChange).toHaveBeenLastCalledWith(['docs/notes'])
  })

  it('controlled: shows the value it is given, whatever is pressed', () => {
    const onChange = vi.fn()
    const { rerender } = render(<TreeSelect sections={sections} value={[]} onChange={onChange} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Notes' }))
    expect(onChange).toHaveBeenCalledWith(['docs/notes'])
    expect(ticked('Notes')).toBe('false')
    rerender(<TreeSelect sections={sections} value={['docs/notes']} onChange={onChange} />)
    expect(ticked('Notes')).toBe('true')
  })

  it('a section that holds only some of its items is never all ticked', () => {
    const some = [{ ...sections[0], total: 3 }] as typeof sections
    render(<TreeSelect sections={some} value={['docs/notes', 'docs/draft']} />)
    // react-native-web writes a button's `checked` state as aria-pressed.
    expect(screen.getByRole('button', { name: /^Documents/ }).getAttribute('aria-pressed')).toBe('mixed')
  })
})

describe('TreeSelect texts', () => {
  it('the warning, the header count and the select-all action take translations', () => {
    render(
      <TreeSelect
        labels={{ warn: 'Требует внимания', selectAll: 'Выбрать все', count: (n, of) => `${n} из ${of}` }}
        sections={[
          {
            id: 'docs',
            name: 'Documents',
            icon: 'folder',
            total: 1,
            rows: [{ path: 'docs/draft', name: 'Draft', warn: true }],
          },
        ]}
      />,
    )
    expect(screen.getByText('Требует внимания')).toBeTruthy()
    expect(screen.queryByText('Needs attention')).toBeNull()
    const head = screen.getByLabelText('Documents, 0 из 1')
    // react-native-web keeps accessibilityActions off the DOM: read them from the Pressable's fiber.
    type Fiber = { memoizedProps?: { accessibilityActions?: { name: string; label?: string }[] }; return?: Fiber }
    let f = Object.entries(head).find(([k]) => k.startsWith('__reactFiber'))?.[1] as Fiber | undefined
    while (f && !f.memoizedProps?.accessibilityActions) f = f.return
    expect(f?.memoizedProps?.accessibilityActions?.find((a) => a.name === 'selectAll')?.label).toBe('Выбрать все')
  })
})

describe('TreeSelect, disabled section', () => {
  it('a disabled section neither opens nor ticks — by press, its box or a screen reader', () => {
    render(
      <TreeSelect
        sections={[
          {
            id: 'off',
            name: 'Archive',
            icon: 'storage',
            total: 1,
            rows: [{ path: 'd.r', name: 'Read' }],
            disabled: true,
          },
        ]}
      />,
    )
    expect(screen.queryByRole('checkbox', { name: 'Read' })).toBeNull()
    const head = screen.getByLabelText('Archive, 0 of 1')
    const props = Object.entries(head).find(([k]) => k.startsWith('__reactProps'))?.[1] as {
      onAccessibilityAction?: (e: { nativeEvent: { actionName: string } }) => void
    }
    act(() => props.onAccessibilityAction?.({ nativeEvent: { actionName: 'selectAll' } }))
    act(() => props.onAccessibilityAction?.({ nativeEvent: { actionName: 'activate' } }))
    for (const el of head.querySelectorAll('[tabindex], [role="button"]')) fireEvent.click(el)
    expect(screen.getByLabelText('Archive, 0 of 1')).toBeTruthy()
    expect(screen.queryByRole('checkbox', { name: 'Read' })).toBeNull()
  })
})

it('TreeSelect: a disabled first section is closed; switched on, it is open', () => {
  const tree = (disabled: boolean) => (
    <TreeSelect
      sections={[{ id: 's', name: 'Archive', icon: 'storage', total: 1, rows: [{ path: 'r', name: 'Row' }], disabled }]}
    />
  )
  const { rerender } = render(tree(true))
  expect(screen.queryByRole('checkbox', { name: 'Row' })).toBeNull()
  rerender(tree(false))
  expect(screen.getByRole('checkbox', { name: 'Row' })).toBeTruthy()
})

describe('PathField and DropArea', () => {
  it('a path field shows its value or placeholder, browses, and says when something is over it', () => {
    const onBrowse = vi.fn()
    const { rerender } = render(<PathField value="" onBrowse={onBrowse} error="Not found" />)
    expect(screen.getByText('Choose a folder')).toBeTruthy()
    expect(screen.getByText('Not found')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Browse' }))
    expect(onBrowse).toHaveBeenCalled()
    rerender(<PathField value="C:/Games" dragOver labels={{ drop: 'Here!' }} />)
    expect(screen.getByText('Here!')).toBeTruthy()
    // no picker to open, no button
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('a drop area in each state: its title, progress and press', () => {
    const onClick = vi.fn()
    const seen = (['idle', 'over', 'uploading', 'success', 'error', 'disabled'] as const).map((state) => {
      onClick.mockClear()
      const { container, unmount } = render(<DropArea state={state} progress={0.4} onClick={onClick} />)
      const zone = screen.getByRole('button')
      fireEvent.click(zone)
      const says = [zone.getAttribute('aria-label'), container.textContent, zone.getAttribute('aria-busy')]
      unmount()
      return [state, ...says, onClick.mock.calls.length]
    })
    expect(seen).toEqual([
      ['idle', 'Drop files here', 'Drop files hereor browse', 'false', 1],
      ['over', 'Release to drop', 'Release to drop', 'false', 1],
      ['uploading', 'Drop files here', 'Drop files here40%', 'true', 0],
      ['success', 'Drop files here', 'Drop files here', 'false', 1],
      ['error', 'Drop files here', 'Drop files here', 'false', 1],
      ['disabled', 'Drop files here', 'Drop files here', 'false', 0],
    ])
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
    rerender(<ShortcutRecorder combo={['Ctrl', 'K']} conflict="Used by Screenshot" onChange={onChange} />)
    expect(screen.getByText('Used by Screenshot')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenLastCalledWith([])
    fireEvent.click(screen.getByRole('button', { name: 'Re-record' }))
    expect(screen.getByText('Listening… press a combo')).toBeTruthy()
  })
  it('records the key, not its shifted character; a modifier let go leaves the hint', () => {
    const onChange = vi.fn()
    render(<ShortcutRecorder combo={[]} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    fireEvent.keyDown(document, { key: 'Shift', code: 'ShiftLeft', shiftKey: true })
    expect(screen.getByText('Shift')).toBeTruthy()
    fireEvent.keyUp(document, { key: 'Shift', code: 'ShiftLeft' })
    expect(screen.queryByText('Shift')).toBeNull()
    fireEvent.keyDown(document, { key: '!', code: 'Digit1', ctrlKey: true, shiftKey: true })
    expect(onChange).toHaveBeenCalledWith(['Ctrl', 'Shift', '1'])
  })
  it('disabled: no recording', () => {
    const onChange = vi.fn()
    render(<ShortcutRecorder combo={[]} disabled onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    expect(screen.queryByText('Listening… press a combo')).toBeNull()
  })
})
