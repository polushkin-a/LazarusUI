// A component drawn as the app's own link: `render`, `renderLink`, and `href` where there is one.
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { type ComponentProps, createRef, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { Breadcrumbs, Button, Card, Fab, IconButton, Link, ListRow, Menu, MenuButton, Pagination } from './index'

const go = vi.fn()
/** What a router's link does: its place in `href`, and a plain click that goes there without a page load. */
function RouterLink({ to, onClick, ...props }: ComponentProps<'a'> & { to: string }) {
  return (
    <a
      {...props}
      href={to}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.ctrlKey || e.metaKey) return
        e.preventDefault()
        go(to)
      }}
    />
  )
}
const links = () => screen.getAllByRole('link').map((a) => [a.getAttribute('href'), a.textContent])
const press = (el: Element, init: object = {}) => {
  go.mockClear()
  fireEvent.click(el, init)
  return go.mock.calls.flat()
}

describe('render', () => {
  it('each component that acts on a press becomes the link, with its own look and content', () => {
    const to = <RouterLink to="/x" />
    const { container } = render(
      <>
        <Button render={to} icon="check" variant="outlined">
          A
        </Button>
        <IconButton render={to} icon="check" title="B" />
        <Fab render={to} label="C" />
        <Card render={to} title="D" />
        <ListRow render={to} title="E" />
        <Link render={to}>F</Link>
        <Menu items={[{ label: 'G', render: to }]} />
      </>,
    )
    expect(container.querySelectorAll('button')).toHaveLength(0)
    const all = [...container.querySelectorAll('a')]
    expect(all.map((a) => [a.textContent, a.className.split(' ')[0]])).toEqual([
      ['A', 'vsl-button'],
      ['', 'vsl-icon-button'],
      ['C', 'vsl-fab'],
      ['D', 'vsl-card__action'],
      ['E', 'vsl-list-row__action'],
      ['F', 'vsl-link'],
      ['G', 'vsl-menu__item'],
    ])
    for (const a of all)
      expect([a.getAttribute('href'), a.hasAttribute('type'), press(a)]).toEqual(['/x', false, ['/x']])
    expect([all[0]?.dataset.variant, all[1]?.getAttribute('aria-label')]).toEqual(['outlined', 'B'])
  })

  it('classes, styles, refs and handlers of both hold; the app’s handler runs first', () => {
    const calls: string[] = []
    const [mine, theirs] = [createRef<HTMLButtonElement>(), createRef<HTMLAnchorElement>()]
    render(
      <Button
        className="a"
        style={{ color: 'red' }}
        ref={mine}
        onClick={() => calls.push('button')}
        render={
          <RouterLink to="/x" className="b" style={{ margin: 1 }} ref={theirs} onClick={() => calls.push('link')} />
        }
      >
        Go
      </Button>,
    )
    const a = screen.getByRole('link')
    expect([...a.classList]).toEqual(['vsl-button', 'a', 'b'])
    expect([a.style.color, a.style.margin]).toEqual(['red', '1px'])
    expect([mine.current, theirs.current]).toEqual([a, a])
    expect([press(a), calls]).toEqual([['/x'], ['link', 'button']])
  })

  it('disabled: it says so, leaves the Tab order and goes nowhere; loading: only goes nowhere', () => {
    const own = vi.fn()
    render(
      <>
        <Button disabled onClick={own} render={<RouterLink to="/x" onClick={own} tabIndex={0} />}>
          A
        </Button>
        <Button loading onClick={own} render={<RouterLink to="/x" onClick={own} />}>
          B
        </Button>
      </>,
    )
    const [a, b] = screen.getAllByRole('link') as [HTMLElement, HTMLElement]
    expect([a.getAttribute('aria-disabled'), a.dataset.disabled, a.tabIndex, a.hasAttribute('disabled')]).toEqual([
      'true',
      'true',
      -1,
      false,
    ])
    expect([b.getAttribute('aria-disabled'), b.tabIndex]).toEqual(['true', 0])
    expect([press(a), press(b), own.mock.calls]).toEqual([[], [], []])
  })

  it('a disabled link that puts another element in its place has no address there either', async () => {
    let go = (_: string) => {}
    function Keyed(props: ComponentProps<'a'>) {
      const [to, set] = useState('/a')
      go = set
      return <a key={to} href={to} {...props} />
    }
    const at = (off: boolean) => (
      <Button disabled={off} render={<Keyed />}>
        A
      </Button>
    )
    const { rerender } = render(at(true))
    const [link] = screen.getAllByRole('link')
    await act(async () => go('/b'))
    expect(screen.getByRole('link')).not.toBe(link)
    expect([screen.getByRole('link').hasAttribute('href'), link?.getAttribute('href')]).toEqual([false, '/a'])
    rerender(at(false))
    expect(links()).toEqual([['/b', 'A']])
  })

  it('a disabled link has no address to open from the browser’s menu, and has it back once it is on', () => {
    const at = (off: boolean, to = '/x') => (
      <>
        <Button disabled={off} render={<RouterLink to={to} />}>
          A
        </Button>
        <Button loading={off} render={<a href={to}>B</a>} />
        <Menu items={[{ label: 'C', disabled: off, render: <RouterLink to={to} /> }]} />
        <Button disabled={off} render={<button type="submit" />}>
          D
        </Button>
      </>
    )
    const { container, rerender } = render(at(true))
    const all = [...container.querySelectorAll('a')]
    const now = () => all.map((a) => [a.getAttribute('href'), a.getAttribute('role')])
    const [a, b, c] = [
      [null, 'link'],
      [null, 'link'],
      [null, 'menuitem'],
    ]
    expect(now()).toEqual([a, b, c])
    // Another render, with another address: still none.
    rerender(at(true, '/y'))
    expect(now()).toEqual([a, b, c])
    rerender(at(false, '/y'))
    expect(now().map(([href]) => href)).toEqual(['/y', '/y', '/y'])
    expect([...container.querySelectorAll('a')]).toEqual(all)
    rerender(at(true, '/y'))
    rerender(at(false, '/z'))
    expect(now().map(([href]) => href)).toEqual(['/z', '/z', '/z'])
    expect(screen.getByRole('button', { name: 'D' })).toBeTruthy()
  })

  it('…also when the link draws itself anew, and in the HTML of a server where the link is a plain one', async () => {
    let move = (_: string) => {}
    function Moving(props: ComponentProps<'a'>) {
      const [to, setTo] = useState('/x')
      move = setTo
      return <RouterLink {...props} to={to} />
    }
    const at = (off: boolean) => (
      <Button disabled={off} render={<Moving />}>
        A
      </Button>
    )
    const { rerender } = render(at(true))
    const link = screen.getByRole('link')
    await act(async () => move('/y'))
    expect(link.getAttribute('href')).toBeNull()
    rerender(at(false))
    expect([link.getAttribute('href'), link.getAttribute('role')]).toEqual(['/y', null])
    // A button of the app's stays one.
    render(<Button disabled render={<Fab icon="add" aria-label="Own" />} />)
    expect(screen.getByRole('button', { name: 'Own' }).getAttribute('role')).toBeNull()
    expect(renderToString(<Button disabled render={<a href="/x">B</a>} />)).not.toContain('href')
  })

  it('…and does not get back one that is gone by then, whoever took it away', async () => {
    let own = (_?: string) => {}
    function Maybe({ to, ...props }: ComponentProps<'a'> & { to?: string }) {
      const [mine, setMine] = useState<string | undefined>('/mine')
      own = setMine
      return <a {...props} href={to === 'mine' ? mine : to} />
    }
    const at = (off: boolean, to?: string) => (
      <Button disabled={off} render={<Maybe to={to} />}>
        A
      </Button>
    )
    const { container, rerender } = render(at(true, '/old'))
    const link = container.querySelector('a') as HTMLElement
    const now = () => link.getAttribute('href')
    rerender(at(false))
    expect([now(), link.getAttribute('role')]).toEqual([null, null])
    // Taken away while it is off, by the app and by the link itself.
    rerender(at(true, '/old'))
    rerender(at(true))
    rerender(at(false))
    expect(now()).toBeNull()
    rerender(at(true, 'mine'))
    await act(async () => own())
    rerender(at(false, 'mine'))
    expect(now()).toBeNull()
    await act(async () => own('/new'))
    expect([now(), Object.hasOwn(link, 'removeAttribute')]).toEqual(['/new', false])
  })

  it('a router link with explicit defaults stays disabled on the server and on the client', () => {
    const ui = (
      <Button disabled render={<RouterLink to="/x" inert={false} aria-disabled={false} />}>
        Off
      </Button>
    )
    const html = renderToString(ui)
    expect(html).toContain('inert=""')
    expect(html).toContain('aria-disabled="true"')
    const { container } = render(ui)
    const link = container.querySelector('a') as HTMLAnchorElement
    expect([link.getAttribute('aria-disabled'), link.hasAttribute('href'), press(link)]).toEqual(['true', false, []])
  })

  it('…and in the HTML of a server, where only the link knows its address, it can’t be used until the page wakes', async () => {
    const ui = (
      <>
        <Button disabled render={<RouterLink to="/x" />}>
          Off
        </Button>
        <Button render={<RouterLink to="/y" />}>On</Button>
      </>
    )
    const place = document.body.appendChild(document.createElement('div'))
    place.innerHTML = renderToString(ui)
    const [off, on] = [...place.querySelectorAll('a')] as HTMLElement[] as [HTMLElement, HTMLElement]
    expect([off.hasAttribute('inert'), on.hasAttribute('inert')]).toEqual([true, false])
    const wrong = vi.fn()
    const root = await act(async () => hydrateRoot(place, ui, { onRecoverableError: wrong }))
    expect([off.hasAttribute('inert'), off.getAttribute('href'), on.getAttribute('href')]).toEqual([false, null, '/y'])
    expect([place.contains(off), wrong.mock.calls]).toEqual([true, []])
    act(() => root.unmount())
    place.remove()
  })

  it('a menu entry closes the menu and goes; a disabled one does neither', () => {
    const off = vi.fn()
    const items = [
      { label: 'A', render: <RouterLink to="/a" /> },
      { label: 'B', render: <RouterLink to="/b" />, disabled: true },
      { label: 'C', onClick: off, disabled: true },
    ]
    render(<MenuButton items={items} trigger={<Button>Open</Button>} />)
    fireEvent.click(screen.getByRole('button'))
    expect(press(screen.getByRole('menuitem', { name: 'B' }))).toEqual([])
    fireEvent.click(screen.getByRole('menuitem', { name: 'C' }))
    expect(off).not.toHaveBeenCalled()
    expect(press(screen.getByRole('menuitem', { name: 'A' }))).toEqual(['/a'])
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Space chooses a menu entry that is a link, unless it is being typed in a search', () => {
    const onClose = vi.fn()
    render(<Menu onClose={onClose} items={[{ label: 'Go to', render: <RouterLink to="/a" /> }]} />)
    const item = screen.getByRole('menuitem')
    go.mockClear()
    item.focus()
    fireEvent.keyDown(item, { key: 'g' })
    fireEvent.keyDown(item, { key: 'o' })
    fireEvent.keyDown(item, { key: ' ' })
    expect([go.mock.calls, onClose.mock.calls.length]).toEqual([[], 0])
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 1000)
    const scrolls = fireEvent.keyDown(item, { key: ' ' })
    vi.restoreAllMocks()
    expect([go.mock.calls, onClose.mock.calls.length, scrolls]).toEqual([[['/a']], 1, false])
  })
})

it('the type of a link is that of its document; a button is no submit button', () => {
  render(
    <>
      <Link href="/a.pdf" type="application/pdf">
        A
      </Link>
      <Button render={<a href="/b">B</a>} />
      <Button>C</Button>
    </>,
  )
  const types = [...screen.getAllByRole('link'), screen.getByRole('button')].map((el) => el.getAttribute('type'))
  expect(types).toEqual(['application/pdf', null, 'button'])
})

it('href: a row and a card are plain links', () => {
  render(
    <>
      <ListRow title="A" href="/a" />
      <Card title="B" href="/b" />
    </>,
  )
  expect(links()).toEqual([
    ['/a', 'A'],
    ['/b', 'B'],
  ])
})

describe('renderLink', () => {
  it('pages are links to their address; the current one is marked, the arrow at the end goes nowhere', () => {
    const onPageChange = vi.fn()
    const pages = (page: number) => (
      <Pagination
        count={3}
        page={page}
        onPageChange={onPageChange}
        renderLink={(p) => <RouterLink to={`?page=${p + 1}`} />}
      />
    )
    const { rerender } = render(pages(0))
    expect(links().map(([href]) => href)).toEqual([null, '?page=1', '?page=2', '?page=3', '?page=2'])
    const link = (name: string) => screen.getByRole('link', { name })
    expect(link('Page 1').getAttribute('aria-current')).toBe('page')
    expect(press(link('Previous page'))).toEqual([])
    expect([press(link('Page 3')), onPageChange.mock.calls]).toEqual([['?page=3'], [[2]]])
    link('Next page').focus()
    rerender(pages(2))
    expect(press(link('Next page'))).toEqual([])
    // The arrow at the end keeps the focus, and has its address again on the way back.
    expect([document.activeElement, link('Next page').getAttribute('href')]).toEqual([link('Next page'), null])
    rerender(pages(1))
    expect(link('Next page').getAttribute('href')).toBe('?page=3')
    rerender(pages(2))
    // Ctrl+click opens a tab: this page stays where it is.
    expect([press(link('Page 1'), { ctrlKey: true }), onPageChange.mock.calls]).toEqual([[], [[2]]])
  })

  it('crumbs before the last are links', () => {
    const onNavigate = vi.fn()
    render(
      <Breadcrumbs path={['A', 'B', 'C']} onNavigate={onNavigate} renderLink={(i) => <RouterLink to={`/${i}`} />} />,
    )
    expect(links()).toEqual([
      ['/0', 'A'],
      ['/1', 'B'],
    ])
    const [a, b] = screen.getAllByRole('link') as [HTMLElement, HTMLElement]
    expect([press(b), onNavigate.mock.calls]).toEqual([['/1'], [[1]]])
    press(a, { metaKey: true })
    expect(onNavigate).toHaveBeenCalledTimes(1)
    const click = createEvent.click(a, { metaKey: true })
    fireEvent(a, click)
    expect(click.defaultPrevented).toBe(false)
  })
})
