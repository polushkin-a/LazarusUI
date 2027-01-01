// State a component keeps itself, and the frame, form and size props the fields share.
import { fireEvent, render, screen } from '@testing-library/react'
import { createToaster } from '@unspoken/vessel-ui-core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Avatar,
  AvatarGroup,
  Combobox,
  FloatingTabBar,
  GridCanvas,
  Menu,
  PageDots,
  PageStrip,
  PathField,
  SearchBar,
  SecretField,
  ShortcutRecorder,
  TextArea,
  TextField,
  ToastRegion,
  TreeSelect,
} from '../index'

afterEach(() => void vi.restoreAllMocks())
const button = (name: string) => screen.getByRole('button', { name })
const current = () => screen.getAllByRole('button').findIndex((b) => b.getAttribute('aria-current') === 'page')

describe('own state', () => {
  it('page dots', () => {
    const onPageChange = vi.fn()
    render(<PageDots count={3} defaultPage={1} landscape onPageChange={onPageChange} data-testid="dots" />)
    expect(current()).toBe(1)
    fireEvent.click(button('Page 3'))
    expect(current()).toBe(2)
    expect(onPageChange.mock.calls).toEqual([[2]])
    expect(screen.getByTestId('dots').hasAttribute('data-landscape')).toBe(true)
  })

  it('a page strip', () => {
    render(<PageStrip count={2} />)
    expect(current()).toBe(0)
    fireEvent.click(button('Page 2'))
    expect(current()).toBe(1)
  })

  it('a floating tab bar', () => {
    const onChange = vi.fn()
    const options = ['Home', 'Files'].map((label) => ({ value: label, label, icon: 'home' }))
    render(<FloatingTabBar options={options} onChange={onChange} />)
    const chosen = () => screen.getAllByRole('tab').map((t) => t.getAttribute('aria-selected'))
    expect(chosen()).toEqual(['true', 'false'])
    fireEvent.click(screen.getByRole('tab', { name: 'Files' }))
    expect(chosen()).toEqual(['false', 'true'])
    expect(onChange.mock.calls).toEqual([['Files']])
  })

  it('a shortcut recorder', () => {
    const onChange = vi.fn()
    const { container } = render(<ShortcutRecorder onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.keyDown(document.activeElement as Element, { key: 'k', code: 'KeyK', ctrlKey: true })
    expect(onChange.mock.calls).toEqual([[['Ctrl', 'K']]])
    expect(container.textContent).toContain('Ctrl+K')
    fireEvent.click(button('Clear'))
    expect(container.textContent).not.toContain('Ctrl')
  })

  it('a grid: a held tile goes to one empty page past the last, and no further', () => {
    const onPageChange = vi.fn()
    render(
      <GridCanvas
        items={[{ key: 'a', x: 0, y: 0, w: 1, h: 1 }]}
        onChange={() => {}}
        cell={50}
        cols={2}
        rows={2}
        onPageChange={onPageChange}
        allowedSizes={() => [[1, 1]]}
        renderTile={(w) => w.key}
      />,
    )
    const tile = () => screen.getByRole('group', { name: /^a,/ })
    tile().focus()
    fireEvent.keyDown(tile(), { key: ' ' })
    fireEvent.keyDown(tile(), { key: 'PageDown' })
    fireEvent.keyDown(tile(), { key: 'PageDown' })
    expect(onPageChange.mock.calls).toEqual([[1]])
    expect(tile()).toBeTruthy()
  })
})

describe('Menu', () => {
  it('closes before the item runs; two items may share a name', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const order: string[] = []
    const item = { label: 'Same', onClick: () => order.push('item') }
    render(<Menu items={[item, { divider: true }, item, { ...item, id: 'x' }]} onClose={() => order.push('close')} />)
    fireEvent.click(screen.getAllByRole('menuitem')[1] as Element)
    expect(order).toEqual(['close', 'item'])
    expect(screen.getAllByRole('separator')).toHaveLength(1)
    expect(error).not.toHaveBeenCalled()
  })
})

it('a section of a tree counts the items it has, unless told of more', () => {
  const section = { id: 's', name: 'S', icon: 'home', rows: [{ path: 'a', name: 'A' }] }
  const { rerender } = render(<TreeSelect sections={[section]} value={['a']} />)
  expect(screen.getByText('1/1')).toBeTruthy()
  rerender(<TreeSelect sections={[{ ...section, total: 9 }]} value={['a']} />)
  expect(screen.getByText('1/9')).toBeTruthy()
})

describe('SearchBar', () => {
  it('goes into a form under its name, has a size, and can be off', () => {
    const { container, rerender } = render(
      <form>
        <SearchBar name="q" defaultValue="cats" size="small" />
      </form>,
    )
    const form = container.querySelector('form') as HTMLFormElement
    const root = screen.getByRole('search')
    expect(new FormData(form).get('q')).toBe('cats')
    expect(root.style.getPropertyValue('--vsl-search-height')).toContain('36px')
    rerender(
      <form>
        <SearchBar name="q" defaultValue="cats" disabled />
      </form>,
    )
    expect(root.style.getPropertyValue('--vsl-search-height')).toBe('')
    expect(new FormData(form).get('q')).toBeNull()
    expect((button('Clear') as HTMLButtonElement).disabled).toBe(true)
  })

  it('is off in a disabled fieldset', () => {
    render(
      <fieldset disabled>
        <SearchBar />
      </fieldset>,
    )
    expect(screen.getByRole('search').hasAttribute('data-disabled')).toBe(true)
  })
})

describe('PathField', () => {
  it('stands in the frame of a field and in a form', () => {
    const { container } = render(
      <form>
        <PathField
          value="/a/b"
          label="Folder"
          helper="Any"
          required
          name="dir"
          aria-describedby="more"
          onBrowse={vi.fn()}
        />
      </form>,
    )
    const group = screen.getByRole('group', { name: /Folder/ })
    expect(new FormData(container.querySelector('form') as HTMLFormElement).get('dir')).toBe('/a/b')
    const described = (group.getAttribute('aria-describedby') ?? '').split(' ')
    expect(described[0]).toBe('more')
    expect(document.getElementById(described[1] as string)?.textContent).toBe('Any')
    // the button says which path it changes
    const [path] = (button('Browse').getAttribute('aria-describedby') ?? '').split(' ')
    expect(document.getElementById(path as string)?.textContent).toBe('/a/b')
  })

  it('an empty required one holds the form back', () => {
    const { container } = render(
      <form>
        <PathField value="" label="Folder" required />
      </form>,
    )
    expect((container.querySelector('form') as HTMLFormElement).checkValidity()).toBe(false)
  })

  it('off, it takes no drop and no press', () => {
    const [onBrowse, onDropPath] = [vi.fn(), vi.fn()]
    const { container } = render(<PathField value="/a" disabled dragOver onBrowse={onBrowse} onDropPath={onDropPath} />)
    fireEvent.click(button('Browse'))
    fireEvent.drop(container.querySelector('.vsl-path-field__row') as Element, {
      dataTransfer: { files: [new File([''], 'x')] },
    })
    expect(onBrowse).not.toHaveBeenCalled()
    expect(onDropPath).not.toHaveBeenCalled()
    expect(screen.getByText('/a')).toBeTruthy()
  })
})

it('a description of the caller’s stands with that of the field', () => {
  const mine = { 'aria-describedby': 'mine' }
  render(
    <>
      <TextField label="1" error="Wrong" inputProps={mine} />
      <TextArea label="2" helper="Hint" textareaProps={mine} />
      <SecretField label="3" value="" onChange={() => {}} defaultEditing error="Wrong" inputProps={mine} />
      <Combobox label="4" options={[]} error="Wrong" inputProps={mine} />
      <TextField label="5" inputProps={mine} />
    </>,
  )
  const said = [...document.querySelectorAll('input:not([type="hidden"]), textarea')].map((el) =>
    (el.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => (id === 'mine' ? id : document.getElementById(id)?.textContent)),
  )
  expect(said).toEqual([['mine', 'Wrong'], ['mine', 'Hint'], ['mine', 'Wrong'], ['mine', 'Wrong'], ['mine']])
})

it('the ring of avatars and the distance of toasts are props', () => {
  const toaster = createToaster()
  const { container } = render(
    <>
      <Avatar name="A" ring="red" />
      <AvatarGroup ring="blue">
        <Avatar name="B" />
      </AvatarGroup>
      <ToastRegion toaster={toaster} inset={40} />
    </>,
  )
  const v = (sel: string, name: string) => (container.querySelector(sel) as HTMLElement).style.getPropertyValue(name)
  expect(v('.vsl-avatar', '--vsl-avatar-ring')).toBe('red')
  expect(v('.vsl-avatar-group', '--vsl-avatar-ring')).toBe('blue')
  expect(v('.vsl-toast-region', '--vsl-toast-region-inset')).toBe('40px')
})
