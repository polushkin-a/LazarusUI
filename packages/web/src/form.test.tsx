// Our controls in a <form>: what they submit, what a reset puts back, what stops an unfinished one.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { cloneElement, createRef, type ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Check } from './components/check'
import { Combobox } from './components/combobox'
import { ConnectedGroup } from './components/connectedgroup'
import { DatePicker } from './components/datepicker'
import { DateRangePicker } from './components/daterangepicker'
import { TimePicker } from './components/timepicker'
import { IconGrid } from './components/icongrid'
import { MultiSelect } from './components/multiselect'
import { NumberField } from './components/numberfield'
import { RadioGroup } from './components/radio'
import { RangeSlider } from './components/rangeslider'
import { SearchBar } from './components/search'
import { SecretField } from './components/secret'
import { Segmented } from './components/segmented'
import { Select } from './components/select'
import { HueSlider, Slider } from './components/slider'
import { Stepper } from './components/stepper'
import { TextArea, TextField } from './components/textfield'
import { Toggle } from './components/toggle'
import { TreeSelect } from './components/tree'
import { FormValue } from './form'

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
]
const sections = [{ id: 's', name: 'Section', icon: 'folder', total: 1, rows: [{ path: 'r', name: 'Row' }] }]
const press = (role: string, name?: string | RegExp) => fireEvent.click(screen.getByRole(role, { name }))
const key = (role: string, k: string, at = 0) =>
  fireEvent.keyDown(screen.getAllByRole(role)[at] as HTMLElement, { key: k })
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })

const data = () => [...new FormData(document.querySelector('form') as HTMLFormElement)].map(([, v]) => v).join()
const reset = () => {
  act(() => (document.querySelector('form') as HTMLFormElement).reset())
  act(() => vi.runAllTimers())
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** name · the control · a change by the user · what it submits before and after it */
const CONTROLS: [string, ReactElement, () => void, string, string][] = [
  ['Toggle', <Toggle key="" name="x" label="T" />, () => press('switch'), '', 'on'],
  ['Check', <Check key="" name="x" label="C" defaultOn />, () => press('checkbox'), 'on', ''],
  ['Segmented', <Segmented key="" name="x" options={options} />, () => press('radio', 'Beta'), 'a', 'b'],
  ['RadioGroup', <RadioGroup key="" name="x" options={options} />, () => press('radio', 'Beta'), '', 'b'],
  ['ConnectedGroup', <ConnectedGroup key="" name="x" options={options} />, () => press('radio', 'Beta'), 'a', 'b'],
  [
    'IconGrid',
    <IconGrid key="" name="x" icons={['add', 'close']} defaultValue="add" />,
    () => press('radio', 'close'),
    'add',
    'close',
  ],
  ['MultiSelect', <MultiSelect key="" name="x" options={options} />, () => press('checkbox', /Beta/), '', 'b'],
  [
    'TreeSelect',
    <TreeSelect key="" name="x" sections={sections} />,
    () => fireEvent.click(document.querySelector('.vsl-tree-select__box') as HTMLElement),
    '',
    'r',
  ],
  ['Slider', <Slider key="" name="x" defaultValue={3} />, () => key('slider', 'ArrowRight'), '3', '4'],
  ['HueSlider', <HueSlider key="" name="x" defaultValue={3} />, () => key('slider', 'ArrowRight'), '3', '4'],
  ['RangeSlider', <RangeSlider key="" name="x" defaultValue={[2, 8]} />, () => key('slider', 'End', 1), '2,8', '2,100'],
  ['Stepper', <Stepper key="" name="x" defaultValue={3} />, () => press('button', 'Increase'), '3', '4'],
  [
    'TimePicker',
    <TimePicker key="" name="x" defaultValue="09:00" locale="en-US" defaultOpen />,
    () => press('option', /10:00 AM/),
    '09:00',
    '10:00',
  ],
  [
    'DateRangePicker',
    <DateRangePicker key="" name="x" defaultValue={['2026-03-05', '2026-03-09']} locale="en" defaultOpen />,
    () => {
      press('button', /12, 2026/)
      press('button', /10, 2026/)
    },
    '2026-03-05,2026-03-09',
    '2026-03-10,2026-03-12',
  ],
  [
    'Select',
    <Select key="" name="x" options={options} defaultValue="a" placeholder="p" />,
    () => {
      press('button', 'Alpha')
      press('option', 'Beta')
    },
    'a',
    'b',
  ],
  [
    'Combobox',
    <Combobox key="" name="x" options={options} defaultValue="a" />,
    () => {
      fireEvent.click(screen.getByRole('combobox'))
      press('option', 'Beta')
    },
    'a',
    'b',
  ],
  [
    'NumberField (a number not yet taken)',
    <NumberField key="" name="x" defaultValue={3} locale="en" />,
    () => type(screen.getByRole('spinbutton'), '1,5'),
    '3',
    '1.5',
  ],
  ['TextField', <TextField key="" name="x" defaultValue="a" />, () => type(screen.getByRole('textbox'), 'b'), 'a', 'b'],
  ['TextArea', <TextArea key="" name="x" defaultValue="a" />, () => type(screen.getByRole('textbox'), 'b'), 'a', 'b'],
  [
    'SearchBar',
    <SearchBar key="" defaultValue="a" inputProps={{ name: 'x' }} />,
    () => type(screen.getByRole('searchbox'), 'b'),
    'a',
    'b',
  ],
]

describe('a form reset', () => {
  it.each(CONTROLS)('%s goes back to its start value', (_, control, change, before, after) => {
    render(<form>{control}</form>)
    expect(data()).toBe(before)
    change()
    expect(data()).toBe(after)
    reset()
    expect(data()).toBe(before)
  })

  it('the hidden inputs stay inside the control: it is one element in the layout of an app', () => {
    // A required Check is the one that has to put its native checkbox next to the button.
    for (const [name, control] of CONTROLS) {
      const { container, unmount } = render(control)
      expect(container.children.length, name).toBe(1)
      unmount()
    }
    const { container } = render(<DatePicker name="x" />)
    expect(container.children.length).toBe(1)
  })

  it('DatePicker drops a text that was no date, and its message', () => {
    render(
      <form>
        <DatePicker name="x" label="Day" defaultValue="2026-03-05" locale="en" />
      </form>,
    )
    const input = screen.getByRole('textbox') as HTMLInputElement
    const shown = input.value
    type(input, 'soon')
    fireEvent.blur(input)
    expect([data(), screen.queryByText('Not a date') !== null]).toEqual(['', true])
    reset()
    expect([data(), input.value, screen.queryByText('Not a date')]).toEqual(['2026-03-05', shown, null])
  })

  it('a controlled secret stays masked: its value is the owner’s, and so not cleared', () => {
    render(
      <form>
        <SecretField name="x" value="abcd1234567890" onChange={() => {}} />
      </form>,
    )
    reset()
    expect([data(), document.querySelector('.vsl-secret-field__input')]).toEqual(['abcd1234567890', null])
  })

  it('a controlled value stays with its owner; a prevented reset and that of another form change nothing', () => {
    const onChange = vi.fn()
    render(
      <>
        <form>
          <Toggle name="x" label="Mine" on onChange={onChange} />
          <Toggle name="x" label="Own" value="own" />
        </form>
        <form id="other" />
      </>,
    )
    press('switch', 'Own')
    act(() => (document.getElementById('other') as HTMLFormElement).reset())
    act(() => vi.runAllTimers())
    expect(data()).toBe('on,own')
    const stop = (e: Event) => e.preventDefault()
    window.addEventListener('reset', stop)
    reset()
    window.removeEventListener('reset', stop)
    expect(data()).toBe('on,own')
    reset()
    expect(data()).toBe('on')
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('a required Check', () => {
  const valid = () => (document.querySelector('form') as HTMLFormElement).checkValidity()

  it('holds the form until it is on; a reset puts that back', () => {
    render(
      <form>
        <Check name="x" label="I agree" required />
      </form>,
    )
    expect(valid()).toBe(false)
    press('checkbox', 'I agree')
    expect([valid(), data()]).toEqual([true, 'on'])
    reset()
    expect([valid(), data()]).toEqual([false, ''])
  })

  it('a controlled one stays in step through a reset; disabled, it holds nothing', () => {
    const form = (on: boolean, disabled = false) => (
      <form>
        <Check label="I agree" required on={on} disabled={disabled} onChange={() => {}} />
      </form>
    )
    const { rerender } = render(form(false))
    rerender(form(true))
    reset()
    expect(valid()).toBe(true)
    rerender(form(false, true))
    expect(valid()).toBe(true)
  })

  it('the browser sends the focus to the button it stands for', () => {
    const { container } = render(<Check label="I agree" required />)
    ;(container.querySelector('.vsl-required-check') as HTMLElement).focus()
    expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'I agree' }))
  })
})

describe('a text that can’t be read', () => {
  const form = () => document.querySelector('form') as HTMLFormElement
  const inputs = () => screen.getAllByRole('textbox') as HTMLInputElement[]
  const enter = (text: string, i = 0) => {
    type(inputs()[i] as HTMLInputElement, text)
    fireEvent.blur(inputs()[i] as HTMLInputElement)
  }
  const says = () => inputs().map((input) => input.validationMessage)
  const cases: [string, ReactElement, string, string, string][] = [
    ['TimePicker', <TimePicker key="" name="x" locale="en-GB" required />, '25:00', 'Not a time', '09:30'],
    ['DatePicker', <DatePicker key="" name="x" locale="en-GB" required />, '2026-02-31', 'Not a date', '2026-02-28'],
    // …and in a field that may be empty: what stands in it would be lost without a word.
    ['DatePicker, optional', <DatePicker key="" name="x" locale="en-GB" />, 'soon', 'Not a date', '2026-02-28'],
  ]
  it.each(cases)('%s: holds the form and says why, until it is put right or reset', (_, control, bad, why, good) => {
    const ref = createRef<HTMLInputElement>()
    render(<form>{cloneElement(control as ReactElement<{ inputRef: typeof ref }>, { inputRef: ref })}</form>)
    expect(ref.current).toBe(inputs()[0])
    enter(bad)
    expect([form().checkValidity(), says(), data()]).toEqual([false, [why], ''])
    enter(good)
    expect([form().checkValidity(), says(), data()]).toEqual([true, [''], good])
    enter(bad)
    reset()
    expect(says()[0]).not.toBe(why)
  })

  it('DateRangePicker: the end that is at fault holds the form', () => {
    const own = createRef<HTMLInputElement>()
    render(
      <form>
        <DateRangePicker name="x" locale="en-GB" required fromProps={{ ref: own }} />
      </form>,
    )
    expect(own.current).toBe(inputs()[0])
    enter('2026-02-31')
    enter('2026-03-20', 1)
    expect([form().checkValidity(), says()]).toEqual([false, ['Not a date', '']])
    enter('2026-03-25')
    expect([form().checkValidity(), says()[0]]).toEqual([false, expect.stringMatching(/./)])
    enter('2026-03-01')
    expect([form().checkValidity(), says(), data()]).toEqual([true, ['', ''], '2026-03-01,2026-03-20'])
  })

  it.each(cases)('%s: sent while it is typed, the form has the text of now', (_, control, bad, why, good) => {
    const sent = vi.fn((e: Event) => {
      e.preventDefault()
      return data()
    })
    render(<form ref={(el) => el?.addEventListener('submit', sent)}>{control}</form>)
    const input = inputs()[0] as HTMLInputElement
    enter(good)
    type(input, bad)
    form().requestSubmit()
    expect([sent.mock.calls.length, says(), data()]).toEqual([0, [why], ''])
    // The user is told when the text is read.
    expect(screen.queryByText(why)).toBeNull()
    type(input, good)
    form().requestSubmit()
    expect(sent.mock.results.map((r) => r.value)).toEqual([good])
    type(input, bad)
    fireEvent.blur(input)
    expect(screen.getByText(why)).toBeTruthy()
  })

  it('DateRangePicker, sent while an end is typed: the same', () => {
    render(
      <form>
        <DateRangePicker name="x" locale="en-GB" defaultValue={['2026-03-01', '2026-03-05']} />
      </form>,
    )
    type(inputs()[1] as HTMLInputElement, '2026-02-31')
    expect([form().checkValidity(), says(), data()]).toEqual([false, ['', 'Not a date'], '2026-03-01,'])
    type(inputs()[1] as HTMLInputElement, '2026-03-09')
    expect([form().checkValidity(), says(), data()]).toEqual([true, ['', ''], '2026-03-01,2026-03-09'])
  })

  it('a value that new limits leave out holds the form, and is not lost', () => {
    const at = (day?: string) => (
      <form>
        <DateRangePicker name="x" locale="en-GB" isDayDisabled={(d) => d === day} />
        <DatePicker name="x" locale="en-GB" min={day} defaultValue="2026-03-01" />
      </form>
    )
    const { rerender } = render(at())
    enter('2026-03-10')
    enter('2026-03-12', 1)
    rerender(at('2026-03-11'))
    const [, blocked, late] = says()
    expect([form().checkValidity(), !!blocked, !!late, data()]).toEqual([
      false,
      true,
      true,
      '2026-03-10,2026-03-12,2026-03-01',
    ])
    rerender(at('2026-02-01'))
    expect([form().checkValidity(), says()]).toEqual([true, ['', '', '']])
  })

  it('a message of the app’s own is not the field’s to give', () => {
    render(
      <form>
        <DatePicker name="x" locale="en-GB" error="Taken" defaultValue="2026-03-01" />
      </form>,
    )
    expect(form().checkValidity()).toBe(true)
  })
})

describe('a required field whose text stands for no value', () => {
  const required: [string, ReactElement, string, string][] = [
    ['DatePicker', <DatePicker key="" name="x" required defaultValue="2026-03-10" locale="en-GB" />, ' ', '11/03/2026'],
    ['TimePicker', <TimePicker key="" name="x" required defaultValue="10:00" locale="en-GB" />, ' ', '11:00'],
    ['Combobox', <Combobox key="" name="x" required defaultValue="a" options={options} />, ' ', 'Beta'],
    ['Combobox, selected', <Combobox key="" name="x" required defaultValue="a" options={options} />, 'xyz', 'Beta'],
    ['NumberField, filled', <NumberField key="" name="x" required defaultValue={12} />, 'abc', '2'],
    ['Combobox, empty', <Combobox key="" name="x" required options={options} />, 'xyz', 'Beta'],
    ['NumberField', <NumberField key="" name="x" required defaultValue={1} />, ' ', '2'],
    ['NumberField, empty', <NumberField key="" name="x" required />, 'abc', '2'],
    [
      'DateRangePicker',
      <DateRangePicker key="" name="x" required defaultValue={['2026-03-10', '2026-03-12']} locale="en-GB" />,
      ' ',
      '11/03/2026',
    ],
  ]
  it.each(required)('%s: the form is not sent, and is once it has one', (_, control, bad, good) => {
    const sent = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(<form onSubmit={sent}>{control}</form>)
    const input = document.querySelector('.vsl-text-field__input') as HTMLInputElement
    const send = () => act(() => (document.querySelector('form') as HTMLFormElement).requestSubmit())
    type(input, bad)
    send()
    expect([sent.mock.calls.length, !!input.validationMessage]).toEqual([0, true])
    type(input, good)
    send()
    expect([sent.mock.calls.length, input.validationMessage]).toEqual([1, ''])
  })
})

it.each([
  ['NumberField', <NumberField key="" name="x" required defaultValue={12} />, '12', 'Not a number'],
  ['Combobox', <Combobox key="" name="x" required options={options} defaultValue="a" />, 'a', 'No matches'],
] as const)(
  '%s keeps invalid required text through Enter and blur until corrected or cancelled',
  (_, field, was, says) => {
    render(<form>{field}</form>)
    const input = document.querySelector('.vsl-text-field__input') as HTMLInputElement
    type(input, 'xyz')
    expect(data()).toBe('')
    fireEvent.keyDown(input, { key: 'Enter' })
    fireEvent.blur(input)
    expect([input.value, input.checkValidity(), data()]).toEqual(['xyz', false, ''])
    // It says so, but not while the next text is typed.
    const said = () => [
      input.getAttribute('aria-invalid'),
      input.closest('.vsl-text-field')?.lastElementChild?.textContent === says,
    ]
    expect([...said(), input.validationMessage]).toEqual(['true', true, says])
    type(input, 'xy')
    expect(said()).toEqual([null, false])
    fireEvent.blur(input)
    expect(said()).toEqual(['true', true])
    fireEvent.keyDown(input, { key: 'Escape' })
    expect([input.checkValidity(), data(), ...said()]).toEqual([true, was, null, false])
  },
)

it('Combobox: a text whose options are still on their way is no error yet', () => {
  const combo = (loading: boolean) => <Combobox required label="c" options={options} filter={false} loading={loading} />
  const { rerender } = render(combo(true))
  const input = screen.getByRole('combobox')
  type(input, 'xyz')
  fireEvent.blur(input)
  expect(input.getAttribute('aria-invalid')).toBeNull()
  rerender(combo(false))
  expect(input.getAttribute('aria-invalid')).toBe('true')
})

it('Stepper: a reset while a number is typed takes back that too', () => {
  const onChange = vi.fn()
  render(
    <form>
      <Stepper name="x" defaultValue={3} onChange={onChange} />
    </form>,
  )
  press('button', 'Increase')
  press('spinbutton')
  const input = screen.getByRole('textbox') as HTMLInputElement
  type(input, '17')
  reset()
  expect([input.value, data()]).toEqual(['3', '3'])
  fireEvent.blur(input)
  expect([data(), onChange.mock.calls]).toEqual(['3', [[4]]])
})

it('Combobox and Stepper: sent while a text is typed, the form has what it stands for', () => {
  render(
    <form>
      <Combobox name="x" options={options} defaultValue="a" />
    </form>,
  )
  const typed = (role: string, text: string) => {
    type(screen.getByRole(role), text)
    return data()
  }
  expect([typed('combobox', 'beta'), typed('combobox', 'xyz'), typed('combobox', ' ')]).toEqual(['b', 'a', ''])
  cleanup()
  render(
    <form>
      <Stepper name="x" defaultValue={3} max={50} />
    </form>,
  )
  press('spinbutton')
  const texts = ['12', '99', 'x', '', '7']
  expect(texts.map((text) => typed('textbox', text))).toEqual(['12', '50', '3', '3', '7'])
  key('textbox', 'Escape')
  expect(data()).toBe('3')
})

it.each([
  ['date', <DatePicker key="" name="x" defaultValue="2023-02-29" />],
  ['time', <TimePicker key="" name="x" defaultValue="14:03:77" />],
  ['range', <DateRangePicker key="" name="x" defaultValue={['2026-03-09', '2026-03-04']} />],
] as const)('an invalid initial %s stops the form until corrected', (_, control) => {
  const { container } = render(<form>{control}</form>)
  expect(container.querySelector('form')?.checkValidity()).toBe(false)
})

it('the minute submitted is also the minute checked against the disabled times', () => {
  render(
    <form>
      <TimePicker name="x" defaultValue="14:30:45" isTimeDisabled={(t) => t === '14:30'} />
    </form>,
  )
  expect(data()).toBe('14:30')
  expect((document.querySelector('form') as HTMLFormElement).checkValidity()).toBe(false)
})

it('a time given with its seconds is submitted as it is shown', () => {
  render(
    <form>
      <TimePicker name="x" locale="en-GB" defaultValue="14:30:45" />
    </form>,
  )
  expect([(screen.getByRole('textbox') as HTMLInputElement).value, data()]).toEqual(['14:30', '14:30'])
})

it('FormValue: repeated values each submit', () => {
  render(
    <form>
      <FormValue name="v" value={['a', 'a']} />
    </form>,
  )
  expect(data()).toBe('a,a')
})
