// Avatar, Card, Link, Alert, Accordion.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Accordion } from './accordion'
import { Alert } from './alert'
import { Avatar, AvatarGroup } from './avatar'
import { Button } from './buttons'
import { Card } from './card'
import { Link } from './link'

describe('Avatar', () => {
  it('is an image named by the person and the presence; the letters are not read on their own', () => {
    const { rerender } = render(<Avatar name="Ada Lovelace" status="busy" />)
    expect(screen.getByRole('img', { name: 'Ada Lovelace, Busy' }).textContent).toBe('AL')
    rerender(<Avatar name="Ada Lovelace" status="busy" labels={{ busy: '[ƀüŝý]' }} />)
    expect(screen.getByRole('img', { name: 'Ada Lovelace, [ƀüŝý]' })).toBeTruthy()
  })

  it('without a name, or with aria-hidden, it is decorative; an aria-label wins over the name', () => {
    const { container, rerender } = render(<Avatar />)
    const root = container.firstElementChild as HTMLElement
    expect(screen.queryByRole('img')).toBeNull()
    expect([root.getAttribute('aria-hidden'), !!root.querySelector('.vsl-avatar__icon')]).toEqual(['true', true])
    rerender(<Avatar name="Ada" aria-hidden />)
    expect([screen.queryByRole('img'), container.textContent]).toEqual([null, 'A'])
    rerender(<Avatar name="Ada" aria-label="You" />)
    expect(screen.getByRole('img', { name: 'You' })).toBeTruthy()
  })

  it('a picture that fails gives way to the initials; a new one gets its own try', () => {
    // happy-dom loads no pictures and calls each one complete
    const loading = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false)
    const { container, rerender } = render(<Avatar name="Ada" src="/a.png" />)
    const img = () => container.querySelector('img')
    expect([img()?.getAttribute('src'), container.textContent]).toEqual(['/a.png', ''])
    fireEvent.error(img() as HTMLElement)
    expect([img(), container.textContent]).toEqual([null, 'A'])
    rerender(<Avatar name="Ada" src="/b.png" />)
    expect(img()?.getAttribute('src')).toBe('/b.png')
    loading.mockRestore()
  })

  it('a picture that failed before React took over gives way too, not one that only has no size of its own', async () => {
    const decode = vi.fn().mockRejectedValueOnce(new Error('broken')).mockResolvedValue(undefined)
    HTMLImageElement.prototype.decode = decode
    const done = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    const width = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0)
    const { container, rerender } = render(<Avatar name="Ada" src="/gone.png" />)
    await waitFor(() => expect(container.textContent).toBe('A'))
    rerender(<Avatar name="Ada" src="/sizeless.svg" />)
    await act(async () => {})
    expect([decode.mock.calls.length, container.textContent]).toEqual([2, ''])
    done.mockRestore()
    width.mockRestore()
  })

  it('a group shows `max`, counts the rest and sizes its avatars', () => {
    const people = ['Ada', 'Grace', 'Alan', 'Katherine']
    const { rerender } = render(
      <AvatarGroup max={2} size={30} shape="square" aria-label="Team">
        {people.map((n) => (
          <Avatar key={n} name={n} />
        ))}
      </AvatarGroup>,
    )
    const group = within(screen.getByRole('group', { name: 'Team' }))
    expect(group.getAllByRole('img').map((e) => e.getAttribute('aria-label'))).toEqual(['Ada', 'Grace', '2 more'])
    const ada = screen.getByRole('img', { name: 'Ada' })
    expect(ada.style.getPropertyValue('--vsl-avatar-size')).toContain('30px')
    expect(ada.dataset.shape).toBe('square')
    rerender(
      <AvatarGroup max={2} total={12} labels={{ more: (n) => `ещё ${n}` }}>
        {people.map((n, i) => (
          <Avatar key={n} name={n} size={i ? undefined : 'large'} />
        ))}
      </AvatarGroup>,
    )
    expect(screen.getByRole('img', { name: 'ещё 10' }).textContent).toBe('+10')
    expect(screen.getByRole('img', { name: 'Ada' }).dataset.size).toBe('large')
    rerender(
      <AvatarGroup>
        <Avatar name="Ada" />
      </AvatarGroup>,
    )
    expect(screen.getAllByRole('img')).toHaveLength(1)
  })
})

describe('Card', () => {
  it('a plain card is no control; its title can be a heading', () => {
    render(
      <Card title="Report" headingLevel={2} sub="Today" footer={<Button>Open</Button>}>
        Body
      </Card>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Report' })).toBeTruthy()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Open'])
  })

  it('a pressable card is one button named by its title; its own controls stay apart from it', () => {
    const open = vi.fn()
    const like = vi.fn()
    render(<Card title="Report" sub="Today" onClick={open} right={<Button onClick={like}>Like</Button>} />)
    const card = screen.getByRole('button', { name: 'Report' })
    const inner = screen.getByRole('button', { name: 'Like' })
    expect(card.contains(inner)).toBe(false)
    fireEvent.click(inner)
    expect([open.mock.calls.length, like.mock.calls.length]).toEqual([0, 1])
    fireEvent.click(card)
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('without a title the button takes the aria-label; a plain card with one is a named group', () => {
    const { rerender } = render(<Card aria-label="Photo" media={<span />} onClick={() => {}} />)
    expect(screen.getByRole('button', { name: 'Photo' })).toBeTruthy()
    expect(screen.queryByRole('group')).toBeNull()
    rerender(<Card aria-label="Photo" media={<span />} />)
    expect(screen.getByRole('group', { name: 'Photo' })).toBeTruthy()
  })

  it('with href it is a link; disabled takes the press and the address away', () => {
    const go = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    const { rerender } = render(<Card title="Docs" href="#docs" onClick={go} />)
    fireEvent.click(screen.getByRole('link', { name: 'Docs' }))
    expect([screen.getByRole('link').getAttribute('href'), go.mock.calls.length]).toEqual(['#docs', 1])
    rerender(<Card title="Docs" href="#docs" onClick={go} disabled />)
    const link = screen.getByRole('link', { name: 'Docs' })
    fireEvent.click(link)
    expect([link.getAttribute('href'), link.getAttribute('aria-disabled'), go.mock.calls.length]).toEqual([
      null,
      'true',
      1,
    ])
    rerender(<Card title="Docs" onClick={go} disabled />)
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
  })

  it('a body of 0 is drawn; an absent one leaves no empty box', () => {
    const { container, rerender } = render(<Card title="Visits">{0}</Card>)
    expect(container.querySelector('.vsl-card__body')?.textContent).toBe('0')
    rerender(<Card title="Visits">{false}</Card>)
    expect(container.querySelector('.vsl-card__body')).toBeNull()
  })
})

describe('Link', () => {
  it('is a plain link; external opens a new tab and says so', () => {
    const { rerender } = render(<Link href="/a">Guide</Link>)
    const link = screen.getByRole('link', { name: 'Guide' })
    expect([link.getAttribute('href'), link.getAttribute('target')]).toEqual(['/a', null])
    rerender(
      <Link href="/a" external>
        Guide
      </Link>,
    )
    const out = screen.getByRole('link', { name: 'Guide (opens in a new tab)' })
    expect([out.getAttribute('target'), out.getAttribute('rel')]).toEqual(['_blank', 'noreferrer'])
    rerender(
      <Link href="/a" external labels={{ newTab: '[ñéŵ ţåƀ]' }}>
        Guide
      </Link>,
    )
    expect(screen.getByRole('link', { name: 'Guide [ñéŵ ţåƀ]' })).toBeTruthy()
  })
})

describe('Alert', () => {
  it('crit and warn are read at once, ok and info politely; the caller can change the role', () => {
    const { container, rerender } = render(<Alert tone="crit" title="x" />)
    const role = () => container.firstElementChild?.getAttribute('role')
    const seen = [role()]
    for (const tone of ['warn', 'ok', 'info'] as const) {
      rerender(<Alert tone={tone} title="x" />)
      seen.push(role())
    }
    expect(seen).toEqual(['alert', 'alert', 'status', 'status'])
    rerender(<Alert tone="crit" title="x" role="note" />)
    expect(role()).toBe('note')
  })

  it('action and close report; without them there is no button; icon={null} hides the chip', () => {
    const act = vi.fn()
    const close = vi.fn()
    const { container, rerender } = render(
      <Alert title="x" action={{ label: 'Retry', onClick: act }} onClose={close} labels={{ close: '[Çļöšé]' }} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    fireEvent.click(screen.getByRole('button', { name: '[Çļöšé]' }))
    expect([act.mock.calls.length, close.mock.calls.length]).toEqual([1, 1])
    rerender(<Alert icon={null}>Text</Alert>)
    expect(screen.queryByRole('button')).toBeNull()
    expect([container.querySelector('svg'), container.textContent]).toEqual([null, 'Text'])
  })
})

describe('Accordion', () => {
  const items = [
    { value: 'a b', title: 'One', content: <input aria-label="field" defaultValue="kept" /> },
    { value: 'b', title: 'Two', sub: 'Sub', content: 'Second' },
    { value: 'c', title: 'Three', content: 'Third', disabled: true },
  ]
  const head = (name: string | RegExp) => screen.getByRole('button', { name })
  const open = () =>
    screen
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-expanded') === 'true')
      .map((b) => b.textContent)

  it('opens one at a time, and closes the open one on a second press', () => {
    const onChange = vi.fn()
    render(<Accordion items={items} defaultValue={['a b']} onChange={onChange} />)
    expect(open()).toEqual(['One'])
    fireEvent.click(head(/Two/))
    expect(open()).toEqual(['TwoSub'])
    fireEvent.click(head(/Two/))
    expect(open()).toEqual([])
    fireEvent.click(head('Three'))
    expect(onChange.mock.calls).toEqual([[['b']], [[]]])
  })

  it('multiple keeps several open; controlled follows the parent', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Accordion items={items} multiple value={['a b']} onChange={onChange} />)
    fireEvent.click(head(/Two/))
    expect([onChange.mock.calls[0], open()]).toEqual([[['a b', 'b']], ['One']])
    rerender(<Accordion items={items} multiple value={['a b', 'b']} onChange={onChange} />)
    expect(open()).toEqual(['One', 'TwoSub'])
  })

  it('headers are headings that control a named region; a closed one is inert but mounted', () => {
    const { container, rerender } = render(<Accordion items={items} headingLevel={4} defaultValue={['a b']} />)
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(3)
    const panel = document.getElementById(head('One').getAttribute('aria-controls') as string) as HTMLElement
    expect([panel.getAttribute('role'), panel.getAttribute('aria-labelledby')]).toEqual(['region', head('One').id])
    const field = container.querySelector('input') as HTMLInputElement
    field.value = 'typed'
    expect(panel.inert).toBe(false)
    fireEvent.click(head('One'))
    expect([panel.inert, container.querySelector('input')?.value]).toEqual([true, 'typed'])
    rerender(<Accordion items={Array.from({ length: 7 }, (_, i) => ({ value: `${i}`, title: `${i}`, content: i }))} />)
    expect(container.querySelector('[role="region"]')).toBeNull()
  })
})
