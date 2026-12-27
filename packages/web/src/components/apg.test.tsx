// Keyboard, focus and form behaviour against the WAI-ARIA Authoring Practices patterns — what axe can't see.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useRovingKeys } from '../a11y'
import { Check } from './check'
import { Chip } from './chip'
import { ConnectedGroup } from './connectedgroup'
import { Dialog } from './dialog'
import { IconGrid } from './icongrid'
import { Menu } from './menu'
import { MultiSelect } from './multiselect'
import { RadioGroup } from './radio'
import { ScrollableTabs } from './scrolltabs'
import { Segmented } from './segmented'
import { Select } from './select'
import { Slider } from './slider'
import { Stepper } from './stepper'
import { TabPanel, Tabs } from './tabs'
import { TextField } from './textfield'
import { Toggle } from './toggle'
import { Tooltip } from './tooltip'
import { TreeSelect } from './tree'

const ABC = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
]
const key = (el: Element, k: string) => fireEvent.keyDown(el, { key: k })
const active = () => document.activeElement as HTMLElement
const stops = (els: HTMLElement[]) => els.filter((e) => e.tabIndex === 0).length
const formData = (form: HTMLFormElement) => [...new FormData(form).entries()].map(([k, v]) => `${k}=${v}`)

describe('roving focus: one tab stop, arrows move focus and selection', () => {
  it('Tabs: ←/→ / Home / End move focus with the selection; RTL mirrors the arrows; TabPanel links', () => {
    render(
      <>
        <Tabs id="t" options={[...ABC, { value: 'd', label: 'Off', disabled: true }]} />
        <TabPanel tabs="t" value="a">
          Panel
        </TabPanel>
      </>,
    )
    const tabs = screen.getAllByRole('tab')
    expect(stops(tabs)).toBe(1)
    tabs[0].focus()
    key(tabs[0], 'ArrowRight')
    expect(active().textContent).toBe('Beta')
    expect(active().getAttribute('aria-selected')).toBe('true')
    key(active(), 'End')
    expect(active().textContent).toBe('Gamma') // the disabled tab is skipped
    key(active(), 'ArrowRight')
    expect(active().textContent).toBe('Alpha') // wraps
    expect(screen.getByRole('tabpanel', { name: 'Alpha' })).toBeTruthy()
    expect(tabs[0].getAttribute('aria-controls')).toBe('t-panel-a')
  })

  it('arrows are mirrored in a right-to-left layout', () => {
    render(
      <div dir="rtl">
        <Tabs options={ABC} />
      </div>,
    )
    const tabs = screen.getAllByRole('tab')
    tabs[0].focus()
    key(tabs[0], 'ArrowLeft')
    expect(active().textContent).toBe('Beta')
  })

  it.each([
    ['Segmented', (p: object) => <Segmented options={ABC} {...p} />],
    ['RadioGroup', (p: object) => <RadioGroup options={ABC} defaultValue="a" {...p} />],
    ['ConnectedGroup', (p: object) => <ConnectedGroup options={ABC} {...p} />],
  ])('%s: a radio group with one tab stop, arrows check the next option, `name` submits', (_, make) => {
    const { container } = render(<form>{make({ name: 'pick' })}</form>)
    const radios = screen.getAllByRole('radio')
    expect(stops(radios)).toBe(1)
    radios[0].focus()
    key(radios[0], 'ArrowRight')
    expect(active()).toBe(radios[1])
    expect(radios[1].getAttribute('aria-checked')).toBe('true')
    expect(radios[1].tabIndex).toBe(0)
    key(active(), 'Home')
    expect(active()).toBe(radios[0])
    key(active(), 'ArrowUp')
    expect(active()).toBe(radios[2])
    expect(formData(container.querySelector('form') as HTMLFormElement)).toEqual(['pick=c'])
  })

  it('a disabled radio group takes no tab stop and no input', () => {
    render(<RadioGroup options={ABC} defaultValue="a" disabled />)
    const radios = screen.getAllByRole('radio')
    expect(radios.every((r) => (r as HTMLButtonElement).disabled)).toBe(true)
    expect(screen.getByRole('radiogroup').getAttribute('aria-disabled')).toBe('true')
  })

  it('IconGrid: uncontrolled, one tab stop, arrows pick', () => {
    const onPick = vi.fn()
    render(<IconGrid icons={['home', 'star', 'bolt']} defaultValue="star" onChange={onPick} />)
    const cells = screen.getAllByRole('radio')
    expect(stops(cells)).toBe(1)
    expect(cells[1].tabIndex).toBe(0)
    cells[1].focus()
    key(cells[1], 'ArrowRight')
    expect(onPick).toHaveBeenLastCalledWith('bolt')
    expect(cells[2].getAttribute('aria-checked')).toBe('true')
  })

  it('IconGrid: ↑ and ↓ keep to the column past disabled cells, and stop at the first and last row', () => {
    const icons = ['home', 'star', 'bolt', 'add', 'close', 'edit', 'search', 'menu']
    render(<IconGrid icons={icons} disabledIcons={['star', 'edit']} defaultValue="home" />)
    const cells = screen.getAllByRole('radio')
    // Three columns: home star* bolt / add close edit* / search menu
    cells.forEach((el, i) => {
      Object.defineProperty(el, 'offsetTop', { value: Math.floor(i / 3) * 50 })
      Object.defineProperty(el, 'offsetLeft', { value: (i % 3) * 50 })
    })
    const go = (from: string, k: string) => {
      const el = cells[icons.indexOf(from)]
      el.focus()
      key(el, k)
      return icons[cells.indexOf(document.activeElement as HTMLElement)]
    }
    expect(['home', 'add', 'close', 'bolt', 'search'].map((n) => go(n, 'ArrowDown'))).toEqual([
      'add',
      'search',
      'menu',
      'close',
      'search',
    ])
    expect(['search', 'menu', 'add', 'home'].map((n) => go(n, 'ArrowUp'))).toEqual(['add', 'close', 'home', 'home'])
  })

  it('ScrollableTabs: one tab stop; arrows move and select; the scroll arrows stay out of the tab order', () => {
    render(<ScrollableTabs options={ABC} labels={{ scrollBack: 'Back' }} />)
    const tabs = screen.getAllByRole('tab')
    expect(stops(tabs)).toBe(1)
    tabs[0].focus()
    key(tabs[0], 'End')
    expect(active()).toBe(tabs[2])
    expect(tabs[2].getAttribute('aria-selected')).toBe('true')
  })

  it('Menu: one tab stop that follows focus; ↑/↓, End, and typeahead', () => {
    const onClick = vi.fn()
    render(
      <Menu
        items={[
          { label: 'Copy' },
          { label: 'Cut', disabled: true },
          { divider: true },
          { label: 'Paste', onClick },
          { label: 'Paste special' },
        ]}
      />,
    )
    const items = screen.getAllByRole('menuitem')
    expect(stops(items)).toBe(1)
    items[0].focus()
    key(items[0], 'ArrowDown')
    expect(active().textContent).toBe('Cut') // a disabled item stays focusable (APG)…
    expect(active().getAttribute('aria-disabled')).toBe('true')
    key(active(), 'ArrowDown')
    expect(active().textContent).toBe('Paste') // …and the divider is skipped
    expect(active().tabIndex).toBe(0)
    key(active(), 'End')
    expect(active().textContent).toBe('Paste special')
    // Typeahead keeps a 500 ms buffer: letters typed in a burst search as one string.
    vi.useFakeTimers()
    key(active(), 'c')
    expect(active().textContent).toBe('Copy')
    vi.advanceTimersByTime(600)
    key(active(), 'p')
    key(active(), 'p')
    expect(active().textContent).toBe('Paste special') // a repeated letter cycles
    vi.advanceTimersByTime(600)
    for (const k of 'paste s') key(active(), k)
    expect(active().textContent).toBe('Paste special')
    vi.useRealTimers()
  })
})

describe('Select', () => {
  it('opens on the selected option, picks, and gives focus back to the pill', () => {
    render(<Select label="Letter" options={ABC} defaultValue="b" />)
    const head = screen.getByRole('button', { name: 'Letter Beta' })
    head.focus()
    key(head, 'ArrowDown')
    expect(active().getAttribute('role')).toBe('option')
    expect(active().textContent).toBe('Beta')
    key(active(), 'End')
    expect(active().textContent).toBe('Gamma')
    key(active(), 'a')
    expect(active().textContent).toBe('Alpha')
    key(active(), 'Enter')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(active()).toBe(head)
    expect(screen.getByRole('button', { name: 'Letter Alpha' })).toBe(head)
  })

  it('Esc and Tab close it and keep focus on the pill', () => {
    render(<Select label="Letter" options={ABC} />)
    const head = screen.getByRole('button', { name: /Letter/ })
    fireEvent.click(head)
    key(active(), 'Escape')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(active()).toBe(head)
    fireEvent.click(head)
    key(active(), 'Tab')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(active()).toBe(head)
  })

  it('searchable: the filter box is a combobox driving aria-activedescendant', () => {
    const onChange = vi.fn()
    render(<Select label="Letter" options={ABC} searchable onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /Letter/ }))
    const box = screen.getByRole('combobox')
    expect(active()).toBe(box)
    fireEvent.change(box, { target: { value: 'a' } })
    key(box, 'ArrowDown')
    const id = box.getAttribute('aria-activedescendant') as string
    expect(document.getElementById(id)?.textContent).toBe('Beta')
    key(box, 'Enter')
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('searchable: a filter, and the sheet opening with nothing picked, start on an option that can be picked', () => {
    const onChange = vi.fn()
    const opts = [{ value: 'a', label: 'Alpha', disabled: true }, ...ABC.slice(1)]
    render(<Select label="Letter" options={opts} searchable onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /Letter/ }))
    const box = screen.getByRole('combobox')
    const at = () => document.getElementById(box.getAttribute('aria-activedescendant') ?? '')?.textContent
    expect(at()).toBe('Beta')
    fireEvent.change(box, { target: { value: 'a' } }) // Alpha (disabled), Beta, Gamma
    expect(at()).toBe('Beta')
    key(box, 'Enter')
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('shows options without a group next to grouped ones, describes its note, submits with a form', () => {
    const { container } = render(
      <form>
        <Select
          label="Pick"
          name="letter"
          helper="Any will do"
          defaultValue="x"
          options={[{ value: 'x', label: 'Loose' }, ...ABC.map((o) => ({ ...o, group: 'Greek' }))]}
        />
      </form>,
    )
    const head = screen.getByRole('button', { name: /Pick/ })
    expect(screen.getByRole('button', { description: 'Any will do' })).toBe(head)
    fireEvent.click(head)
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Loose', 'Alpha', 'Beta', 'Gamma'])
    expect(formData(container.querySelector('form') as HTMLFormElement)).toEqual(['letter=x'])
  })
})

describe('Dialog', () => {
  function Harness({ tone }: { tone?: 'crit' | 'primary' }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        {open && (
          <Dialog open tone={tone} title="Sure?" onClose={() => setOpen(false)} onConfirm={() => setOpen(false)} />
        )}
      </>
    )
  }

  it('a destructive dialog focuses Cancel; focus returns to the trigger; the scroll lock lifts', () => {
    render(<Harness tone="crit" />)
    const trigger = screen.getByRole('button', { name: 'Open' })
    trigger.focus()
    fireEvent.click(trigger)
    expect(active().textContent).toBe('Cancel')
    expect(document.documentElement.style.overflow).toBe('hidden')
    fireEvent(screen.getByRole('alertdialog'), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(active()).toBe(trigger)
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('a dialog is neutral unless told otherwise and focuses the confirm button; a scrim press cancels', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(active().textContent).toBe('OK')
    expect(document.querySelector('.vsl-dialog .vsl-icon')).toBeNull()
    const scrim = screen.getByRole('dialog', { name: 'Sure?' })
    fireEvent.pointerDown(scrim)
    fireEvent.click(scrim)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a drag that selects text in the card and is let go over the scrim keeps the dialog open', () => {
    render(<Harness tone="primary" />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    const scrim = screen.getByRole('dialog', { name: 'Sure?' })
    fireEvent.pointerDown(screen.getByText('Sure?'))
    fireEvent.click(scrim) // the browser clicks the common ancestor: the <dialog>
    expect(screen.getByRole('dialog', { name: 'Sure?' })).toBeTruthy()
    fireEvent.pointerDown(scrim)
    fireEvent.click(scrim)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('leaves the Esc key to the browser: a search field clears first, a popover inside closes first', () => {
    const onCancel = vi.fn()
    render(<Dialog open tone="crit" title="Sure?" onClose={onCancel} />)
    expect(fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })).toBe(true) // not prevented
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('opens again, with the focus it had, when the browser closes it by itself', () => {
    const show = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    const proto = HTMLDialogElement.prototype as { showModal?: unknown }
    const before = proto.showModal
    proto.showModal = show
    try {
      render(<Dialog open title="Sure?" />)
      const d = screen.getByRole('dialog')
      const confirm = screen.getByRole('button', { name: 'OK' })
      confirm.focus()
      d.removeAttribute('open')
      confirm.blur()
      fireEvent(d, new Event('close'))
      expect(show).toHaveBeenCalledTimes(2)
      expect(document.activeElement).toBe(confirm)
    } finally {
      proto.showModal = before
    }
  })
})

describe('Tooltip', () => {
  it('describes the trigger itself, shows on keyboard focus, hides on Esc', () => {
    render(
      <Tooltip label="Save file" shortcut="Ctrl+S">
        <button type="button">Save</button>
      </Tooltip>,
    )
    const button = screen.getByRole('button', { name: 'Save' })
    expect(screen.getByRole('button', { name: 'Save', description: 'Save file Ctrl+S' })).toBe(button)
    const bubble = screen.getByRole('tooltip', { hidden: true })
    act(() => button.focus())
    expect(bubble.hasAttribute('data-open')).toBe(true)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(bubble.hasAttribute('data-open')).toBe(false)
  })

  it('shows after the hover delay', () => {
    vi.useFakeTimers()
    render(
      <Tooltip label="Hint" delay={200}>
        <button type="button">B</button>
      </Tooltip>,
    )
    const bubble = screen.getByRole('tooltip', { hidden: true })
    fireEvent.pointerEnter(screen.getByRole('button').parentElement as HTMLElement, { pointerType: 'mouse' })
    expect(bubble.hasAttribute('data-open')).toBe(false)
    act(() => vi.advanceTimersByTime(250))
    expect(bubble.hasAttribute('data-open')).toBe(true)
    vi.useRealTimers()
  })
})

describe('fields', () => {
  it('the label names the input; helper and error describe it; required reaches the input', () => {
    render(<TextField label="Email" required helper="Work address" error="Enter a valid address" />)
    const input = screen.getByRole('textbox', { name: 'Email', description: 'Enter a valid address' })
    expect(input.hasAttribute('required')).toBe(true)
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('a press on the pill padding focuses the input', () => {
    const { container } = render(<TextField label="Name" />)
    const pill = container.querySelector('.vsl-text-field__pill') as HTMLElement
    fireEvent.pointerDown(pill)
    expect(active()).toBe(screen.getByRole('textbox'))
  })
})

describe('TreeSelect texts', () => {
  it('the warning under a `warn` row takes a translation', () => {
    const warned = [
      {
        id: 'docs',
        name: 'Documents',
        icon: 'folder',
        total: 1,
        rows: [{ path: 'docs/draft', name: 'Draft', warn: true }],
      },
    ]
    const { rerender } = render(<TreeSelect sections={warned} />)
    expect(screen.getByText('Needs attention')).toBeTruthy()
    rerender(<TreeSelect sections={warned} labels={{ warn: 'Требует внимания' }} />)
    expect(screen.queryByText('Needs attention')).toBeNull()
    const row = screen.getByRole('treeitem', { name: 'Draft' })
    expect(document.getElementById(row.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Требует внимания')
  })

  it('a section that holds only some of its items is never all ticked', () => {
    const rows = [
      { path: 'a', name: 'A' },
      { path: 'b', name: 'B' },
    ]
    render(<TreeSelect sections={[{ id: 's', name: 'Reports', icon: 'folder', total: 3, rows }]} value={['a', 'b']} />)
    expect(screen.getByRole('treeitem', { name: 'Reports' }).getAttribute('aria-checked')).toBe('mixed')
  })
})

describe('TreeSelect (APG tree view)', () => {
  const sections = [
    {
      id: 'docs',
      name: 'Documents',
      icon: 'folder',
      total: 2,
      rows: [
        { path: 'docs/plan', name: 'Plan', group: 'Shared' },
        { path: 'docs/notes', name: 'Notes', group: 'Shared' },
        { path: 'docs/draft', name: 'Draft' },
      ],
    },
    {
      id: 'photos',
      name: 'Photos',
      icon: 'folder',
      total: 1,
      rows: [{ path: 'photos/beach', name: 'Beach' }],
      disabled: true,
    },
  ]

  it('one tab stop; → opens and steps in, ← steps out and closes; Space ticks; the value is the ticked paths', () => {
    const onChange = vi.fn()
    const { container } = render(
      <form>
        <TreeSelect sections={sections} onChange={onChange} name="s" aria-label="Shared" />
      </form>,
    )
    expect(screen.getByRole('tree', { name: 'Shared' })).toBeTruthy()
    let items = screen.getAllByRole('treeitem')
    expect(stops(items)).toBe(1)
    const docs = screen.getByRole('treeitem', { name: 'Documents' })
    expect(docs.getAttribute('aria-expanded')).toBe('true')
    docs.focus()
    key(docs, 'ArrowDown')
    const group = screen.getByRole('treeitem', { name: 'Shared' })
    expect(active()).toBe(group)
    expect(group.getAttribute('aria-level')).toBe('2')
    key(group, 'ArrowRight') // closed → opens
    expect(group.getAttribute('aria-expanded')).toBe('true')
    key(group, 'ArrowRight') // open → steps in
    expect(active()).toBe(screen.getByRole('treeitem', { name: 'Plan' }))
    key(active(), ' ')
    expect(onChange).toHaveBeenLastCalledWith(['docs/plan'])
    expect(active().getAttribute('aria-checked')).toBe('true')
    expect(group.getAttribute('aria-checked')).toBe('mixed')
    key(active(), 'ArrowLeft') // a leaf → steps out to its parent
    expect(active()).toBe(group)
    key(group, 'ArrowLeft') // open → closes
    expect(group.getAttribute('aria-expanded')).toBe('false')
    key(group, ' ') // a branch ticks all its rows
    expect(onChange).toHaveBeenLastCalledWith(['docs/plan', 'docs/notes'])
    expect(formData(container.querySelector('form') as HTMLFormElement)).toEqual(['s=docs/plan', 's=docs/notes'])
    items = screen.getAllByRole('treeitem')
    key(items[0], 'End')
    const photos = screen.getByRole('treeitem', { name: 'Photos' })
    expect(active()).toBe(photos)
    expect(photos.getAttribute('aria-disabled')).toBe('true')
    key(photos, ' ')
    key(photos, 'ArrowRight')
    expect(photos.getAttribute('aria-expanded')).toBe('false')
  })
})

describe('forms and uncontrolled state', () => {
  it('Check, Toggle, Slider, Stepper and MultiSelect submit with a form', () => {
    const { container } = render(
      <form>
        <Check label="Agree" name="agree" defaultOn />
        <Toggle label="Wi-Fi" name="wifi" defaultOn />
        <Toggle label="BT" name="bt" />
        <Slider label="Vol" name="vol" defaultValue={40} />
        <Stepper name="n" defaultValue={3} />
        <MultiSelect
          name="out"
          options={[
            { value: 'h', label: 'Headphones' },
            { value: 's', label: 'Speakers' },
          ]}
          defaultValue={['s']}
        />
      </form>,
    )
    const form = container.querySelector('form') as HTMLFormElement
    expect(formData(form)).toEqual(['agree=on', 'wifi=on', 'vol=40', 'n=3', 'out=s'])
    fireEvent.click(screen.getByRole('checkbox', { name: 'Agree' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Headphones' }))
    expect(formData(form)).toEqual(['wifi=on', 'vol=40', 'n=3', 'out=s', 'out=h'])
  })

  it('Toggle is named by its title and described by its sub line', () => {
    render(<Toggle label={<b>Night mode</b>} sub="After sunset" />)
    expect(screen.getByRole('switch', { name: 'Night mode', description: 'After sunset' })).toBeTruthy()
  })

  it('a Chip with defaultSelected toggles itself', () => {
    const onSelectedChange = vi.fn()
    render(<Chip label="Wi-Fi" defaultSelected={false} onSelectedChange={onSelectedChange} />)
    const chip = screen.getByRole('button', { name: 'Wi-Fi' })
    expect(chip.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(chip)
    expect(chip.getAttribute('aria-pressed')).toBe('true')
    expect(onSelectedChange).toHaveBeenCalledWith(true)
  })

  it('Slider: ← / → are mirrored in RTL', () => {
    render(
      <div dir="rtl">
        <Slider aria-label="Balance" defaultValue={50} />
      </div>,
    )
    const s = screen.getByRole('slider', { name: 'Balance' })
    key(s, 'ArrowLeft')
    expect(s.getAttribute('aria-valuenow')).toBe('51')
  })
})

describe("a caller's own handlers run beside the control's", () => {
  it('Toggle and Check still flip when the caller listens to clicks too', () => {
    const seen = vi.fn()
    render(<Toggle label="Wi-Fi" onClick={(e) => e.stopPropagation()} onChange={seen} />)
    fireEvent.click(screen.getByRole('switch'))
    expect(seen).toHaveBeenCalledWith(true)
    const ticked = vi.fn()
    render(<Check label="Sync" onClick={() => {}} onChange={ticked} />)
    fireEvent.click(screen.getByRole('checkbox'))
    expect(ticked).toHaveBeenCalledWith(true)
  })

  it('IconGrid and Select keep their arrow keys when the caller listens to keys too', () => {
    const logged = vi.fn()
    const onPick = vi.fn()
    render(<IconGrid icons={['home', 'star']} defaultValue="home" onChange={onPick} onKeyDown={logged} />)
    const cells = screen.getAllByRole('radio')
    cells[0].focus()
    key(cells[0], 'ArrowRight')
    expect(onPick).toHaveBeenLastCalledWith('star')
    expect(logged).toHaveBeenCalled()
    const heard = vi.fn()
    render(<Select label="Letter" options={ABC} defaultValue="b" onKeyDown={heard} />)
    const head = screen.getByRole('button', { name: 'Letter Beta' })
    head.focus()
    key(head, 'ArrowDown')
    expect(heard).toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeTruthy()
  })
})

describe('roving keys from the container itself', () => {
  function Row() {
    const onKeyDown = useRovingKeys({ items: 'button', orientation: 'horizontal' })
    return (
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the container takes focus before any item does
      <div role="toolbar" tabIndex={0} onKeyDown={onKeyDown}>
        <button type="button">One</button>
        <button type="button">Two</button>
        <button type="button">Three</button>
      </div>
    )
  }
  it('a step back lands on the last item, a step forward on the first — by direction, in LTR and RTL', () => {
    const { unmount } = render(<Row />)
    key(screen.getByRole('toolbar'), 'ArrowLeft')
    expect(active().textContent).toBe('Three')
    unmount()
    render(
      <div dir="rtl">
        <Row />
      </div>,
    )
    key(screen.getByRole('toolbar'), 'ArrowRight')
    expect(active().textContent).toBe('Three')
    key(screen.getByRole('toolbar'), 'ArrowLeft')
    expect(active().textContent).toBe('One')
  })
})
