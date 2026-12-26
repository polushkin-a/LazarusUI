import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StatusDot } from './badge'
import { Breadcrumbs } from './breadcrumbs'
import { Chip } from './chip'
import { Combobox } from './combobox'
import { FloatingTabBar } from './floatbar'
import { Menu } from './menu'
import { MultiSelect } from './multiselect'
import { Note } from './note'
import { NumberField } from './numberfield'
import { PageStrip } from './pages'
import { Progress, WaveProgress } from './progress'
import { SearchBar } from './search'
import { SecretField } from './secret'
import { Segmented } from './segmented'
import { Select } from './select'
import { Slider } from './slider'
import { Stepper } from './stepper'
import { TextArea, TextField } from './textfield'

describe('accessible names', () => {
  it('progress bars are named by default and by label', () => {
    render(<Progress value={0.4} />)
    expect(screen.getByRole('progressbar', { name: 'Progress' })).toBeTruthy()
    render(<Progress aria-label="Upload" />)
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
    render(<Chip label="Pop" labels={{ remove: (name) => `Drop ${name}` }} onRemove={() => {}} />)
    expect(screen.getByRole('button', { name: 'Drop Pop' })).toBeTruthy()
  })

  it('MultiSelect: "Select all" is a tri-state checkbox; inner boxes are hidden', () => {
    const items = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ]
    const { container } = render(<MultiSelect options={items} value={['a']} onChange={() => {}} />)
    const all = screen.getByRole('checkbox', { name: /Select all/ })
    expect(all.getAttribute('aria-checked')).toBe('mixed')
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(container.querySelectorAll('[role="checkbox"] [role="checkbox"]:not([aria-hidden="true"])')).toHaveLength(0)
  })
})

describe('semantics and focus', () => {
  it('Menu: Escape and activation call onClose; a disabled item is focusable but inert', () => {
    const onClose = vi.fn()
    const cut = vi.fn()
    render(<Menu onClose={onClose} items={[{ label: 'Copy' }, { label: 'Cut', disabled: true, onClick: cut }]} />)
    const [copy, dis] = screen.getAllByRole('menuitem')
    fireEvent.click(dis)
    expect(cut).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(copy, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(copy)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('SearchBar: Clear hands focus back to the field', () => {
    render(<SearchBar defaultValue="abc" />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  })

  it('PageStrip: the current page is marked, and Alt+→ moves the focused page', () => {
    const onMove = vi.fn()
    render(<PageStrip count={3} page={1} onPageChange={() => {}} onMove={onMove} />)
    const cards = screen.getAllByRole('button', { name: /^Page/ })
    expect(cards[1].getAttribute('aria-current')).toBe('page')
    fireEvent.keyDown(cards[0], { key: 'ArrowRight', altKey: true })
    expect(onMove).toHaveBeenCalledWith(0, 1)
    fireEvent.keyDown(cards[2], { key: 'ArrowRight', altKey: true })
    expect(onMove).toHaveBeenCalledTimes(1) // already last
  })

  it('FloatingTabBar: a tablist with a named, selected tab', () => {
    const onChange = vi.fn()
    const items = [
      { value: 'a', label: 'Home', icon: 'home' },
      { value: 'b', label: 'Settings', icon: 'settings' },
    ]
    render(<FloatingTabBar options={items} value="a" onChange={onChange} />)
    const tab = screen.getByRole('tab', { name: 'Settings' })
    expect(tab.getAttribute('aria-selected')).toBe('false')
    fireEvent.keyDown(screen.getByRole('tab', { selected: true }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('Breadcrumbs: an ordered list; the current crumb and the "…" are not buttons', () => {
    render(<Breadcrumbs path={['A', 'B', 'C', 'D']} collapse canBack={false} onBack={() => {}} onNavigate={() => {}} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['', 'A'])
    expect(screen.getByRole('button', { name: 'Back' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('Segmented: a visible label stays the name; the tooltip names icon-only segments', () => {
    render(
      <Segmented
        options={[
          { value: 'a', label: 'List', title: 'Show as a list' },
          { value: 'b', icon: 'grid_view', title: 'Grid' },
        ]}
        defaultValue="a"
      />,
    )
    expect(screen.getByRole('radio', { name: 'List' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Grid' })).toBeTruthy()
  })

  it('Note and StatusDot are static unless told otherwise', () => {
    render(<Note tone="crit">Broken</Note>)
    expect(screen.getByRole('note')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    render(<StatusDot>Online</StatusDot>)
    expect(screen.queryByRole('status')).toBeNull()
  })
})

it('`aria-label` names the control of a field without a visible label, not the box around it', () => {
  const no = () => {}
  const options = [{ value: 'a', label: 'One' }]
  render(
    <>
      <TextField aria-label="[Đéļåý]" />
      <TextArea aria-label="[Ŕéþļý]" />
      <Combobox aria-label="[Çîţý]" options={options} />
      <NumberField aria-label="[Åɱöüñţ]" />
      <SecretField aria-label="[Ķéý]" value="" onChange={no} />
      <Select aria-label="[Šîžé]" options={options} value="a" onChange={no} />
    </>,
  )
  const tags = ['[Đéļåý]', '[Ŕéþļý]', '[Çîţý]', '[Åɱöüñţ]', '[Ķéý]'].map((n) => screen.getByLabelText(n).tagName)
  expect(tags).toEqual(['INPUT', 'TEXTAREA', 'INPUT', 'INPUT', 'INPUT'])
  // As with a label: the name, then the value.
  fireEvent.click(screen.getByRole('button', { name: '[Šîžé], One' }))
  expect(screen.getByRole('listbox', { name: '[Šîžé]' })).toBeTruthy()
})
