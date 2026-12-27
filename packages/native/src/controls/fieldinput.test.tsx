// What a caller sets on the text input inside a field: `inputProps` and `inputRef`.
import { fireEvent, render, screen } from '@testing-library/react'
import { createRef, type Ref, StrictMode } from 'react'
import type { TextInputInstance } from 'react-native'
import { expect, it, vi } from 'vitest'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { DateRangePicker } from './daterangepicker'
import { TimePicker } from './timepicker'
import type { InputAccess } from './fieldbox'
import { FieldText } from './fields'
import { TextArea, TextField } from './inputs'
import { SearchBar } from './search'
import { SecretField } from './secret'
import { NumberField } from './numberfield'
import { Stepper } from './stepper'

const no = () => {}
const FIELDS: [string, (p: InputAccess) => React.ReactElement][] = [
  ['TextField', (p) => <TextField value="a" onChange={no} {...p} />],
  [
    'TextArea',
    ({ inputProps, inputRef }) => (
      <TextArea value="a" onChange={no} textareaProps={inputProps} textareaRef={inputRef} />
    ),
  ],
  ['SecretField', (p) => <SecretField value="a" defaultEditing onChange={no} {...p} />],
  ['SearchBar', (p) => <SearchBar value="a" onChange={no} {...p} />],
  ['NumberField', (p) => <NumberField {...p} />],
  ['Combobox', (p) => <Combobox options={[]} {...p} />],
  ['DatePicker', (p) => <DatePicker {...p} />],
  ['TimePicker', (p) => <TimePicker {...p} />],
  [
    'DateRangePicker, its first half',
    ({ inputProps, inputRef }) => <DateRangePicker fromProps={{ ...inputProps, ref: inputRef }} />,
  ],
  ['FieldText', ({ inputProps, inputRef }) => <FieldText value="a" inputProps={inputProps} ref={inputRef} />],
]

it.each(FIELDS)('%s: props, handlers and a ref reach the input', (_, draw) => {
  const calls: string[] = []
  const inputRef = createRef<TextInputInstance>()
  const { container } = render(
    draw({
      inputRef,
      inputProps: {
        testID: 'input',
        autoComplete: 'email',
        inputMode: 'email',
        onFocus: () => calls.push('focus'),
        onBlur: () => calls.push('blur'),
        onChangeText: (v) => calls.push(v),
        style: { letterSpacing: 3 },
      },
    }),
  )
  const input = container.querySelector('input, textarea') as HTMLInputElement
  expect(inputRef.current).toBe(input)
  expect([input.dataset.testid, input.getAttribute('autocomplete'), input.inputMode]).toEqual([
    'input',
    'email',
    'email',
  ])
  expect(input.style.letterSpacing).toBe('3px')
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: 'b' } })
  fireEvent.blur(input)
  expect(calls).toEqual(['focus', 'b', 'blur'])
})

it('the field keeps what is its own: its handlers, its style, its disabled state', () => {
  const onChange = vi.fn()
  const { rerender } = render(
    <TextField label="E-mail" value="a" onChange={onChange} inputProps={{ onChangeText: no, style: { opacity: 1 } }} />,
  )
  const input = () => screen.getByLabelText('E-mail') as HTMLInputElement
  fireEvent.change(input(), { target: { value: 'ab' } })
  expect(onChange).toHaveBeenCalledWith('ab')
  expect(input().style.fontSize).toBe('14px')
  expect(input().readOnly).toBe(false)
  rerender(<TextField label="E-mail" value="a" onChange={onChange} inputProps={{ editable: false }} />)
  expect(input().readOnly).toBe(true)
  rerender(<TextField label="E-mail" value="a" onChange={onChange} disabled inputProps={{ editable: true }} />)
  expect(input().readOnly).toBe(true)
})

it('a callback ref gets the input and is told when it goes, with or without a cleanup of its own', () => {
  const seen: unknown[] = []
  const cleanup = vi.fn()
  const draw = (inputRef: Ref<TextInputInstance>) => (
    <StrictMode>
      <TextField value="" onChange={no} inputRef={inputRef} />
    </StrictMode>
  )
  const { unmount } = render(draw((el) => void seen.push(!!el)))
  unmount()
  expect(seen.at(-1)).toBe(false)
  const other = render(draw(() => cleanup))
  const before = cleanup.mock.calls.length
  other.unmount()
  expect(cleanup).toHaveBeenCalledTimes(before + 1)
})

it('Stepper: a decimal comma is a decimal point', () => {
  const onChange = vi.fn()
  render(<Stepper value={5} aria-label="Gap" onChange={onChange} />)
  const typeIn = (text: string) => {
    fireEvent.click(screen.getByLabelText('Gap'))
    const input = screen.getByLabelText('Gap')
    fireEvent.change(input, { target: { value: text } })
    fireEvent.blur(input)
  }
  typeIn('7,5')
  typeIn('x')
  typeIn('')
  expect(onChange.mock.calls).toEqual([[7.5]])
})
