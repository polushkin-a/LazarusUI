import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { UI_ICONS } from '@unspoken/vessel-ui-core/internal'
import { layout } from '../../vite/layout'
import { Check, MultiSelect } from './check'
import { FieldLabel, FieldText, Note } from './fields'
import { IconGrid } from './icongrid'
import { Switch, Toggle } from './switch'

const t = getTheme('palenight', 'dark')
/** A theme colour the way react-native-web writes it. */
const paint = (c: string) => `rgba(${[1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)).join(', ')}, 1.00)`

describe('FieldLabel, FieldText, Note, Check', () => {
  it('a label with its kind; the text field types; notes in each tone; the check box in each state', () => {
    const onChangeText = vi.fn()
    render(
      <>
        <FieldLabel label="Name" kind="text" />
        <FieldText value="" placeholder="Type" onChangeText={onChangeText} />
        <Note>Plain</Note>
        <Note tone="warn" icon="warning">
          Careful
        </Note>
        <Note tone="ok">Done</Note>
        <Check t={t} on testID="on" />
        <Check t={t} on={false} mixed testID="mixed" />
        <Check t={t} on={false} testID="off" />
        <Check t={t} on={false} required testID="required" />
      </>,
    )
    expect(screen.getByText('Name')).toBeTruthy()
    expect(screen.getByText('text')).toBeTruthy()
    const input = screen.getByPlaceholderText('Type')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Hi' } })
    fireEvent.blur(input)
    expect(onChangeText).toHaveBeenCalledWith('Hi')
    for (const n of ['Plain', 'Careful', 'Done']) expect(screen.getByText(n)).toBeTruthy()
    const box = (id: string) => {
      const e = screen.getByTestId(id)
      const s = getComputedStyle(e)
      const line = Number.parseFloat(s.borderTopWidth) ? s.borderTopColor : null
      return [e.querySelector('path')?.getAttribute('d'), line]
    }
    expect(['on', 'mixed', 'off', 'required'].map(box)).toEqual([
      [UI_ICONS.check_bold, null],
      [UI_ICONS.remove_bold, null],
      [undefined, paint(t.onVar)],
      [undefined, paint(t.crit)],
    ])
  })
})

describe('Switch and Toggle', () => {
  it('a switch flips; a toggle row is one named switch; disabled ones stay', () => {
    const onValueChange = vi.fn()
    const onChange = vi.fn()
    render(
      <>
        <Switch on={false} onChange={onValueChange} />
        <Toggle label="Wi-Fi" sub="Home" on onChange={onChange} card />
        <Toggle label="Off" on={false} disabled onChange={onChange} />
      </>,
    )
    const sw = screen.getAllByRole('switch')
    expect(sw.map((s) => s.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false'])
    expect(sw[1].getAttribute('aria-label')).toBe('Wi-Fi, Home')
    fireEvent.click(sw[0])
    fireEvent.click(sw[1])
    fireEvent.click(sw[2])
    expect(onValueChange).toHaveBeenCalledWith(true)
    expect(onChange.mock.calls).toEqual([[false]])
    expect(sw[2].getAttribute('aria-disabled')).toBe('true')
  })
})

describe('MultiSelect', () => {
  const options = [
    { value: 'a', label: 'Alpha', sub: 'first' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ]
  it('"Select all" is mixed for some, selects all, then clears; a row flips', () => {
    const onChange = vi.fn()
    const { rerender } = render(<MultiSelect options={options} value={['a']} onChange={onChange} />)
    const boxes = screen.getAllByRole('checkbox')
    expect(boxes[0].getAttribute('aria-checked')).toBe('mixed')
    expect(screen.getByText('1 / 3')).toBeTruthy()
    fireEvent.click(boxes[0])
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b', 'c'])
    fireEvent.click(boxes[1])
    expect(onChange).toHaveBeenLastCalledWith([])
    fireEvent.click(boxes[2])
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b'])
    rerender(
      <MultiSelect
        options={options}
        value={['a', 'b', 'c']}
        labels={{ all: 'Alle', count: (on, of) => `${on} von ${of}` }}
        onChange={onChange}
      />,
    )
    expect(screen.getAllByRole('checkbox')[0].getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('Alle')).toBeTruthy()
    expect(screen.getByText('3 von 3')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})

describe('IconGrid', () => {
  it('one icon is checked; a press picks one; disabled icons and the image cell', () => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    const onUpload = vi.fn()
    const { container } = render(
      <IconGrid
        icons={['mic', 'tune', 'bolt']}
        value="tune"
        disabledIcons={['bolt']}
        onChange={onChange}
        onUpload={onUpload}
        image={{ src: 'data:image/png;base64,AA', title: 'App icon', selected: false, onSelect }}
      />,
    )
    // The grid measures itself before it lays the cells out.
    const grid = container.querySelector('[role="radiogroup"] > div') as HTMLElement
    layout(grid, 320, 200)
    // Six in a row, with a hair to spare for a width the browser rounded up.
    const cell = Number.parseFloat(screen.getByRole('radio', { name: 'mic' }).style.width)
    expect(cell * 6 + 8 * 5).toBeLessThan(319.5)
    expect(cell * 6 + 8 * 5).toBeGreaterThan(318)
    {
      const tune = screen.getByRole('radio', { name: 'tune' })
      expect(tune.getAttribute('aria-checked')).toBe('true')
      fireEvent.click(screen.getByRole('radio', { name: 'mic' }))
      fireEvent.click(screen.getByRole('radio', { name: 'bolt' }))
      expect(onChange.mock.calls).toEqual([['mic']])
      fireEvent.click(screen.getByRole('radio', { name: 'App icon' }))
      expect(onSelect).toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Custom image or emoji' }))
      expect(onUpload).toHaveBeenCalled()
    }
  })
})
