// What the choice controls share with the text fields: a label, an error, a hint, `required`, a disabled <fieldset>.
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import {
  Calendar,
  TimePicker,
  Check,
  Combobox,
  ConnectedGroup,
  DropArea,
  getTheme,
  HueSlider,
  IconGrid,
  MultiSelect,
  PathField,
  RadioGroup,
  RangeSlider,
  SecretField,
  Segmented,
  Select,
  Slider,
  Stepper,
  TextField,
  Toggle,
  TreeSelect,
  VesselProvider,
  Fader,
} from '.'

const OPTIONS = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
]
const SECTIONS = [
  { id: 's', name: 'S', icon: 'folder', total: 2, rows: ['a b', 'a_b'].map((path) => ({ path, name: path })) },
]
const data = () => [...new FormData(document.querySelector('form') as HTMLFormElement)]
const q = (s: string) => document.querySelector(s) as HTMLElement

describe('label, error and helper', () => {
  const named: [string, (p: { label?: ReactNode; error?: ReactNode; helper?: ReactNode }) => ReactElement][] = [
    ['radiogroup', (p) => <RadioGroup options={OPTIONS} {...p} />],
    ['radiogroup', (p) => <Segmented options={OPTIONS} {...p} />],
    ['radiogroup', (p) => <ConnectedGroup options={OPTIONS} {...p} />],
    ['radiogroup', (p) => <IconGrid icons={['bolt']} {...p} />],
    ['group', (p) => <MultiSelect options={OPTIONS} {...p} />],
    ['spinbutton', (p) => <Stepper {...p} />],
    ['tree', (p) => <TreeSelect sections={SECTIONS} {...p} />],
  ]
  it.each(named)('%s %#: named by the label, described by the error, which replaces the hint', (role, ui) => {
    const { rerender } = render(ui({ label: 'Colour', helper: 'Any', error: undefined }))
    const el = screen.getByRole(role, { name: 'Colour' })
    expect(screen.getByRole(role, { description: 'Any' })).toBe(el)
    rerender(ui({ label: 'Colour', helper: 'Any', error: 'Pick one' }))
    // The control is the same element: an error that comes up doesn't take the focus away.
    expect(screen.getByRole(role, { name: 'Colour', description: 'Pick one' })).toBe(el)
    expect(screen.queryByText('Any')).toBeNull()
  })

  it.each([
    ['slider', (p: object) => <Slider label="Size" {...p} />],
    ['slider', (p: object) => <Fader label="Size" {...p} />],
    ['group', (p: object) => <RangeSlider label="Size" {...p} />],
    ['checkbox', (p: object) => <Check label="Size" {...p} />],
    ['switch', (p: object) => <Toggle label="Size" {...p} />],
  ] as const)('%s %#: an error describes it', (role, ui) => {
    render(ui({ error: 'Too much' }))
    expect(screen.getByRole(role, { name: 'Size', description: 'Too much' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toBe('Too much')
  })

  it('without any of them the control stands alone; className, layout and ref go to what is outermost', () => {
    const ref = { current: null as HTMLDivElement | null }
    const { rerender } = render(<RadioGroup options={OPTIONS} className="mine" width={200} ref={ref} />)
    expect(ref.current?.className).toBe('vsl-radio-group mine')
    rerender(<RadioGroup options={OPTIONS} className="mine" width={200} id="x" label="L" ref={ref} />)
    expect([ref.current?.className, ref.current?.style.width]).toEqual(['vsl-field mine', '200px'])
    expect(q('#x').getAttribute('role')).toBe('radiogroup')
  })
})

describe('forms', () => {
  it('required: an empty choice stops the submission, and gets the focus', () => {
    render(
      <form>
        <Select label="A" required options={OPTIONS} />
        <RadioGroup label="B" required options={OPTIONS} />
        <MultiSelect label="C" required options={OPTIONS} />
        <Toggle label="D" required />
        <TreeSelect label="E" required sections={SECTIONS} />
        <IconGrid label="F" required icons={['bolt']} />
      </form>,
    )
    const form = q('form') as HTMLFormElement
    const guards = [...form.querySelectorAll<HTMLInputElement>('.vsl-required-check')]
    expect([guards.length, guards.filter((g) => g.checkValidity()).length]).toEqual([6, 0])
    for (const g of guards) {
      act(() => g.focus())
      expect(document.activeElement).not.toBe(g)
      expect(document.activeElement).not.toBe(document.body)
    }
    fireEvent.click(screen.getByRole('radio', { name: 'One' }))
    fireEvent.click(screen.getByRole('switch'))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Two' }))
    expect(guards.map((g) => g.checked)).toEqual([false, true, true, true, false, false])
  })

  it('SecretField submits the secret masked, being typed and after a reset', () => {
    render(
      <form>
        <SecretField label="Key" name="key" defaultValue="abcdef123456" />
      </form>,
    )
    expect(data()).toEqual([['key', 'abcdef123456']])
    expect(screen.getByRole('group', { name: 'Key' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'new' } })
    expect(data()).toEqual([['key', 'new']])
  })

  it('SecretField disabled: nothing to press, nothing submitted', () => {
    render(
      <form>
        <SecretField label="Key" name="key" defaultValue="abcdef123456" disabled />
      </form>,
    )
    expect(data()).toEqual([])
    for (const b of screen.getAllByRole<HTMLButtonElement>('button')) expect(b.disabled).toBe(true)
  })

  it('Fader submits its value', () => {
    render(
      <form>
        <Fader label="V" name="v" defaultValue={40} />
      </form>,
    )
    expect(data()).toEqual([['v', '40']])
  })

  const all = (
    <>
      <Slider aria-label="1" />
      <HueSlider aria-label="2" />
      <Fader label="3" />
      <RangeSlider label="4" />
      <Stepper aria-label="5" />
      <TreeSelect sections={SECTIONS} />
      <Segmented options={OPTIONS} />
      <RadioGroup options={OPTIONS} />
      <ConnectedGroup options={OPTIONS} />
      <MultiSelect options={OPTIONS} />
      <Toggle label="6" />
      <Check label="7" />
      <Select options={OPTIONS} />
      <TextField label="8" />
      <SecretField label="9" />
    </>
  )
  it('<fieldset disabled> switches every control off, and on again', () => {
    const { rerender } = render(<fieldset disabled>{all}</fieldset>)
    const looksOff = () => document.querySelectorAll('[data-disabled]').length
    // RadioGroup fades its options, not itself.
    expect(looksOff()).toBe(14)
    for (const r of screen.getAllByRole<HTMLButtonElement>('radio')) expect(r.disabled).toBe(true)
    for (const s of screen.getAllByRole('slider')) {
      const was = s.getAttribute('aria-valuenow')
      fireEvent.keyDown(s, { key: 'ArrowUp' })
      expect([s.getAttribute('aria-disabled'), s.tabIndex, s.getAttribute('aria-valuenow')]).toEqual(['true', -1, was])
    }
    fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowUp' })
    expect(screen.getByRole('spinbutton').getAttribute('aria-valuenow')).toBe('0')
    fireEvent.click(screen.getByRole('treeitem', { name: 'a b' }))
    expect(screen.getByRole('treeitem', { name: 'a b' }).getAttribute('aria-checked')).toBe('false')
    rerender(<fieldset>{all}</fieldset>)
    return vi.waitFor(() => expect(looksOff()).toBe(0))
  })

  it('a control in the first legend of a disabled fieldset stays on', () => {
    render(
      <fieldset disabled>
        <legend>
          <Slider aria-label="in" />
        </legend>
        <Slider aria-label="out" />
      </fieldset>,
    )
    expect(screen.getAllByRole('slider').map((s) => s.getAttribute('aria-disabled'))).toEqual([null, 'true'])
  })
})

describe('MultiSelect', () => {
  const three = [...OPTIONS, { value: 'three', label: 'Three', disabled: true }]
  it('“Select all” is about the options listed: a choice out of sight stays, a disabled one is left as it is', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={three} defaultValue={['hidden', 'one']} onChange={onChange} />)
    const all = screen.getAllByRole('checkbox')[0] as HTMLElement
    fireEvent.click(all)
    expect(onChange.mock.lastCall).toEqual([['hidden', 'one', 'two']])
    fireEvent.click(all)
    expect(onChange.mock.lastCall).toEqual([['hidden']])
    expect(screen.getByRole<HTMLButtonElement>('checkbox', { name: 'Three' }).disabled).toBe(true)
  })
  it('disabled: no row can be pressed', () => {
    render(<MultiSelect options={three} disabled />)
    for (const r of screen.getAllByRole<HTMLButtonElement>('checkbox')) expect(r.disabled).toBe(true)
  })
})

describe('files', () => {
  const file = (name: string, type = '') => new File(['x'], name, { type })
  const drop = (el: HTMLElement, files: File[]) => fireEvent.drop(el, { dataTransfer: { files } })
  const names = (f: ReturnType<typeof vi.fn>) => f.mock.calls.map(([list]) => list.map((x: File) => x.name))
  it.each([
    ['.png', false, ['a.PNG'], ['b.txt', 'c.png']],
    ['image/*, .txt', true, ['a.PNG', 'b.txt', 'c.png'], []],
    ['text/plain', true, ['b.txt'], ['a.PNG', 'c.png']],
    [undefined, true, ['a.PNG', 'b.txt', 'c.png'], []],
  ] as const)('DropArea accept=%s multiple=%s', (accept, multiple, taken, refused) => {
    const [onFiles, onReject] = [vi.fn(), vi.fn()]
    render(<DropArea {...{ accept, multiple, onFiles, onReject }} />)
    const files = [file('a.PNG', 'image/png'), file('b.txt', 'text/plain'), file('c.png', 'image/png')]
    const told = [[taken], refused.length ? [refused] : []]
    drop(q('.vsl-drop-area'), files)
    expect([names(onFiles), names(onReject)]).toEqual(told)
    // The system's dialog lets a user pick any type, whatever `accept` says.
    onFiles.mockClear()
    onReject.mockClear()
    fireEvent.change(q('input[type=file]'), { target: { files } })
    expect([names(onFiles), names(onReject)]).toEqual(told)
  })
  it('DropArea in a disabled fieldset takes nothing', () => {
    const onFiles = vi.fn()
    render(
      <fieldset disabled>
        <DropArea onFiles={onFiles} />
      </fieldset>,
    )
    drop(q('.vsl-drop-area'), [file('a')])
    expect([onFiles.mock.calls.length, q('.vsl-drop-area').dataset.state]).toEqual([0, 'disabled'])
  })
  it('PathField has a button only with a picker to open', () => {
    const { rerender } = render(<PathField value="" onDropPath={() => {}} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<PathField value="" onBrowse={() => {}} />)
    expect(screen.getByRole('button', { name: 'Browse' })).toBeTruthy()
  })
  it('PathField hands over the file with its name', () => {
    const onDropPath = vi.fn()
    render(<PathField value="" onDropPath={onDropPath} />)
    const f = file('dir')
    drop(q('.vsl-path-field__row'), [f])
    expect(onDropPath).toHaveBeenCalledWith('dir', f)
  })
})

it('TreeSelect: paths that differ only in a space and a `_` keep ids of their own', () => {
  render(<TreeSelect sections={SECTIONS} />)
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(screen.getByRole('treeitem', { name: 'a_b' })).toBeTruthy()
})

it('Select finds with or without accents, and in `sub`, as Combobox does', () => {
  render(<Select searchable defaultOpen options={[{ value: 'e', label: 'Élan', sub: 'Ski' }, ...OPTIONS]} />)
  for (const text of ['elan', 'ski']) {
    fireEvent.change(screen.getByRole('combobox'), { target: { value: text } })
    expect(screen.getAllByRole('option')).toHaveLength(1)
  }
})

it('Combobox shows a value that is no option, as it submits it; not while the options load', () => {
  const { rerender } = render(<Combobox options={OPTIONS} value="xx" />)
  const input = screen.getByRole<HTMLInputElement>('combobox')
  expect(input.value).toBe('xx')
  rerender(<Combobox options={OPTIONS} value="xx" loading />)
  expect(input.value).toBe('')
})

it('IconGrid: an icon may have words of its own', () => {
  const onChange = vi.fn()
  render(<IconGrid icons={['bolt', { name: 'home', label: 'Дом' }]} onChange={onChange} />)
  fireEvent.click(screen.getByRole('radio', { name: 'Дом' }))
  expect(onChange).toHaveBeenCalledWith('home')
  expect(screen.getByRole('radio', { name: 'bolt' })).toBeTruthy()
})

it('numbers follow the locale of the provider', () => {
  render(
    <VesselProvider theme={getTheme('palenight', 'dark')} locale="de">
      <Slider max={5000} defaultValue={1234.5} step={0.5} />
      <Stepper max={5000} defaultValue={1234} />
      <Fader label="V" step={0.5} defaultValue={12.5} />
    </VesselProvider>,
  )
  const said = [...screen.getAllByRole('slider'), screen.getByRole('spinbutton')].map((e) =>
    e.getAttribute('aria-valuetext'),
  )
  expect(said).toEqual(['1.234,5', '12,5%', '1.234'])
})

it('dates and times made on a server without a locale hydrate in a browser with another one', async () => {
  const ui = (
    <>
      <Calendar defaultValue="2026-03-01" />
      <TimePicker defaultValue="14:30" />
    </>
  )
  const time = () => place.querySelector<HTMLInputElement>('.vsl-text-field__input')?.value
  const place = document.createElement('div')
  document.body.append(place)
  place.innerHTML = renderToString(ui)
  expect([time(), place.textContent]).toEqual(['2:30 PM', expect.stringContaining('March 2026')])
  const Real = Intl.DateTimeFormat
  vi.stubGlobal('Intl', {
    ...{ PluralRules: Intl.PluralRules, NumberFormat: Intl.NumberFormat, Collator: Intl.Collator },
    DateTimeFormat: class extends Real {
      constructor(l?: Intl.LocalesArgument, o?: Intl.DateTimeFormatOptions) {
        super(l ?? 'de', o)
      }
    },
  })
  const onRecoverableError = vi.fn()
  const root = await act(async () => hydrateRoot(place, ui, { onRecoverableError }))
  expect(onRecoverableError).not.toHaveBeenCalled()
  expect([time(), place.textContent]).toEqual(['14:30', expect.stringContaining('März 2026')])
  act(() => root.unmount())
  vi.unstubAllGlobals()
  place.remove()
})
