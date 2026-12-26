// What the controls share: state of their own, the frame of a field (label, error, helper), disabled and read-only.
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { I18nManager } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { Breadcrumbs } from './breadcrumbs'
import { Button, Fab } from './buttons'
import { Check, MultiSelect } from './check'
import { Chip } from './chip'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { FieldText } from './fields'
import { ConnectedGroup, ScrollableTabs } from './groups'
import { IconGrid } from './icongrid'
import { TextArea, TextField } from './inputs'
import { Segmented, Tabs } from './nav'
import { NumberField } from './numberfield'
import { RadioGroup } from './radio'
import { SearchBar } from './search'
import { SecretField } from './secret'
import { Select } from './select'
import { Slider } from './slider'
import { Stepper } from './stepper'
import { ListRow } from './surfaces'
import { Switch, Toggle } from './switch'
import { TreeSelect } from './tree'

const opts = [
  { value: 'a', label: 'One' },
  { value: 'b', label: 'Two' },
]
const rtl = (on: boolean) => Object.assign(I18nManager, { isRTL: on })
afterEach(() => void rtl(false))
const on = (e: HTMLElement) => ['checked', 'selected', 'pressed'].some((k) => e.getAttribute(`aria-${k}`) === 'true')

describe('left to themselves, controls keep their own state', () => {
  it('a choice of one: the first option, `defaultValue`, or nothing for radios', () => {
    const cases: [ReactElement, ReactElement, string, boolean][] = [
      [<Segmented key="1" options={opts} />, <Segmented key="2" options={opts} defaultValue="b" />, 'radio', true],
      [
        <ConnectedGroup key="1" options={opts} />,
        <ConnectedGroup key="2" options={opts} defaultValue="b" />,
        'radio',
        true,
      ],
      [<Tabs key="1" options={opts} />, <Tabs key="2" options={opts} defaultValue="b" />, 'tab', true],
      [
        <ScrollableTabs key="1" options={opts} />,
        <ScrollableTabs key="2" options={opts} defaultValue="b" />,
        'tab',
        true,
      ],
      [<RadioGroup key="1" options={opts} />, <RadioGroup key="2" options={opts} defaultValue="b" />, 'radio', false],
    ]
    for (const [plain, given, role, first] of cases) {
      const { unmount } = render(plain)
      const state = () => screen.getAllByRole(role).map(on)
      expect(state()).toEqual([first, false])
      fireEvent.click(screen.getAllByRole(role)[1])
      expect(state()).toEqual([false, true])
      unmount()
      const other = render(given)
      expect(state()).toEqual([false, true])
      other.unmount()
    }
  })

  it('on or off: Toggle, Switch, Check, Chip', () => {
    for (const el of [
      <Toggle key="t" label="Wi-Fi" />,
      <Switch key="s" />,
      <Check key="c" label="Agree" />,
      <Chip key="h" label="New" defaultSelected={false} />,
    ]) {
      const { unmount, container } = render(el)
      const it = container.querySelector('[aria-checked], [aria-pressed]') as HTMLElement
      expect(on(it)).toBe(false)
      fireEvent.click(it)
      expect(on(it)).toBe(true)
      unmount()
    }
  })

  it('a text: TextField, TextArea, SearchBar, FieldText, SecretField', () => {
    for (const el of [
      <TextField key="t" />,
      <TextArea key="a" />,
      <SearchBar key="s" />,
      <FieldText key="f" />,
      <SecretField key="p" />,
    ]) {
      const { unmount, container } = render(el)
      const input = container.querySelector('input, textarea') as HTMLInputElement
      fireEvent.change(input, { target: { value: 'typed' } })
      expect(input.value).toBe('typed')
      unmount()
    }
  })

  it('Select, Stepper, MultiSelect, IconGrid', () => {
    render(<Select options={opts} placeholder="Pick" />)
    fireEvent.click(screen.getByRole('combobox', { name: 'Pick' }))
    fireEvent.click(screen.getByText('Two'))
    expect(screen.getByRole('combobox', { name: 'Pick, Two' })).toBeTruthy()

    const onStep = vi.fn()
    render(<Stepper defaultValue={9} max={10} step={3} onChange={onStep} labels={{ increase: 'More' }} />)
    fireEvent.click(screen.getByRole('button', { name: 'More' }))
    expect(onStep.mock.calls).toEqual([[10]])
    expect(screen.getByText('10')).toBeTruthy()

    const onMulti = vi.fn()
    render(<MultiSelect options={opts} defaultValue={['gone']} onChange={onMulti} />)
    fireEvent.click(screen.getByText('One'))
    fireEvent.click(screen.getAllByRole('checkbox')[0]) // all
    fireEvent.click(screen.getAllByRole('checkbox')[0]) // none of those listed
    expect(onMulti.mock.calls).toEqual([[['gone', 'a']], [['gone', 'a', 'b']], [['gone']]])

    const { container } = render(<IconGrid icons={['mic', { name: 'home', label: 'Main page' }]} />)
    layout(container.querySelector('[role="radiogroup"]') as HTMLElement, 400, 100, true)
    fireEvent.click(screen.getByRole('radio', { name: 'Main page' }))
    expect(on(screen.getByRole('radio', { name: 'Main page' }))).toBe(true)
  })
})

describe('the frame of a field', () => {
  const each = (extra: object) => [
    <RadioGroup key="r" options={opts} {...extra} />,
    <Segmented key="s" options={opts} {...extra} />,
    <ConnectedGroup key="c" options={opts} {...extra} />,
    <MultiSelect key="m" options={opts} {...extra} />,
    <IconGrid key="i" icons={['mic']} {...extra} />,
    <TreeSelect key="t" sections={[]} {...extra} />,
    <Stepper key="n" {...extra} />,
    <Select key="e" options={opts} {...extra} />,
    <TextArea key="a" {...extra} />,
    <SecretField key="p" {...extra} />,
  ]
  it('a label names the control, an error stands in for the helper and is read out with it', () => {
    for (const el of each({ label: 'Unit', helper: 'Any', error: 'Pick one' })) {
      const { unmount, container } = render(el)
      expect(screen.getAllByText('Unit').length).toBeGreaterThan(0)
      expect(screen.queryByText('Any')).toBeNull()
      expect(screen.getByText('Pick one').getAttribute('aria-live')).toBe('polite')
      expect(
        [...container.querySelectorAll('[aria-label]')].some((e) => /^Unit/.test(e.getAttribute('aria-label') ?? '')),
      ).toBe(true)
      unmount()
    }
  })

  it('an error that comes and goes keeps the control; without a frame nothing is wrapped around it', () => {
    const { rerender, container } = render(<Stepper testID="s" error={undefined} />)
    const button = screen.getAllByRole('button')[0]
    rerender(<Stepper testID="s" error="Too many" />)
    expect(screen.getAllByRole('button')[0]).toBe(button)
    expect(screen.getByTestId('s').contains(screen.getByText('Too many'))).toBe(true)
    rerender(<Stepper key="2" testID="s" />)
    expect(container.firstElementChild).toBe(screen.getByTestId('s'))
    expect(screen.getAllByRole('button')[0].parentElement).toBe(screen.getByTestId('s'))
  })

  it('Toggle and Check take an error, sliders a helper', () => {
    render(
      <>
        <Toggle label="Terms" error="Needed" />
        <Check label="Agree" helper="Read it first" />
        <Slider aria-label="Speed" helper="Per second" />
      </>,
    )
    for (const text of ['Needed', 'Read it first', 'Per second']) expect(screen.getByText(text)).toBeTruthy()
  })
})

describe('disabled and read-only', () => {
  it('a disabled group takes no press, on any of its rows', () => {
    const onChange = vi.fn()
    render(
      <>
        <RadioGroup disabled options={opts} onChange={onChange} />
        <MultiSelect disabled options={opts} onChange={onChange} />
        <TreeSelect
          disabled
          defaultExpanded={['s']}
          sections={[{ id: 's', name: 'S', icon: 'mic', total: 1, rows: [{ path: 'p', name: 'Row' }] }]}
          onChange={onChange}
        />
        <Check disabled label="Agree" onChange={onChange} />
        <Fab disabled title="Add" onClick={onChange} />
      </>,
    )
    for (const r of [...screen.getAllByRole('radio'), ...screen.getAllByRole('checkbox')]) fireEvent.click(r)
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('checkbox', { name: 'Row' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('MultiSelect: a disabled option keeps its state when all the others flip', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={[...opts, { value: 'c', label: 'Three', disabled: true }]} onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    fireEvent.click(screen.getByText('Three'))
    expect(onChange.mock.calls).toEqual([[['a', 'b']]])
  })

  it('a read-only field shows its value and can’t be changed', () => {
    render(
      <>
        <TextField readOnly value="text" />
        <TextArea readOnly value="area" />
        <NumberField readOnly value={5} />
        <DatePicker readOnly value="2026-03-01" locale="en" />
        <Combobox readOnly options={opts} value="a" />
        <FieldText readOnly value="plain" />
      </>,
    )
    const inputs = [...document.querySelectorAll('input, textarea')] as HTMLInputElement[]
    expect(inputs).toHaveLength(6)
    for (const i of inputs) expect(i.readOnly).toBe(true)
    for (const b of screen.getAllByRole('button')) expect(b.getAttribute('aria-disabled')).toBe('true')
    fireEvent.focus(inputs[4])
    expect(screen.queryByText('Two')).toBeNull()
  })
})

describe('more of what the web has', () => {
  it('Chip: ✕ is a button of its own, named after the chip', () => {
    const [onRemove, onSelectedChange] = [vi.fn(), vi.fn()]
    render(<Chip label="Rock" selected onRemove={onRemove} onSelectedChange={onSelectedChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Rock' }))
    expect([onRemove.mock.calls.length, onSelectedChange.mock.calls.length]).toEqual([1, 0])
    fireEvent.click(screen.getByText('Rock'))
    expect(onSelectedChange.mock.calls).toEqual([[false]])
  })

  it('Select: the search looks in the second line too, without accents', () => {
    render(<Select searchable defaultOpen options={[...opts, { value: 'c', label: 'Third', sub: 'São Paulo' }]} />)
    fireEvent.change(document.querySelector('input') as HTMLInputElement, { target: { value: 'sao' } })
    expect([screen.queryByText('One'), screen.queryByText('Third')]).toEqual([null, expect.anything()])
  })

  it('SearchBar: onSubmit gets the query', () => {
    const onSubmit = vi.fn()
    render(<SearchBar defaultValue="cats" onSubmit={onSubmit} />)
    fireEvent.keyDown(document.querySelector('input') as HTMLInputElement, { key: 'Enter' })
    expect(onSubmit.mock.calls).toEqual([['cats']])
  })

  it('Combobox: while options load, leaving the field keeps the value', () => {
    const onChange = vi.fn()
    render(<Combobox options={[]} value="x" loading onChange={onChange} />)
    const input = document.querySelector('input') as HTMLInputElement
    fireEvent.focus(input)
    fireEvent.blur(input)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('Stepper: a value typed and written your own way', () => {
    const onChange = vi.fn()
    render(
      <Stepper value={90} max={200} format={(v) => `${v / 60} h`} parse={(s) => Number(s) * 60} {...{ onChange }} />,
    )
    fireEvent.click(screen.getByText('1.5 h'))
    const input = document.querySelector('input') as HTMLInputElement
    fireEvent.change(input, { target: { value: '2' } })
    fireEvent.blur(input)
    expect(onChange.mock.calls).toEqual([[120]])
  })

  it('Button: an icon at the end', () => {
    const { container } = render(<Button iconEnd="chevron_right">Next</Button>)
    expect(container.querySelector('svg')?.previousElementSibling?.textContent).toBe('Next')
  })
})

describe('right to left', () => {
  const paths = (el: ReactElement) => {
    const { container, unmount } = render(el)
    const d = [...container.querySelectorAll('path')].map((p) => p.getAttribute('d'))
    unmount()
    return d
  }
  it('the chevrons that point along the reading direction turn', () => {
    for (const el of [
      <ListRow key="l" title="Row" chevron />,
      <Breadcrumbs key="b" path={['A', 'B']} onBack={() => {}} />,
    ]) {
      const ltr = paths(el)
      rtl(true)
      expect(paths(el)).not.toEqual(ltr)
      rtl(false)
    }
  })

  it('ScrollableTabs: the arrow at the start leads back, whichever side that is', () => {
    const arrows = () => {
      const { container, unmount } = render(<ScrollableTabs options={opts} />)
      const scroll = (container.querySelector('[role="tablist"]') as HTMLElement).firstElementChild as HTMLElement
      layout(scroll, 100, 38)
      layout(scroll.firstElementChild as HTMLElement, 300, 38)
      const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
      unmount()
      return names
    }
    expect(arrows()).toEqual(['Scroll forward'])
    rtl(true)
    // At its left edge, a right-to-left row is at its end.
    expect(arrows()).toEqual(['Scroll back'])
  })
})
