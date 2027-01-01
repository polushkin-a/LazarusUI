// Avatar, Card, Link, Alert, Accordion.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Linking, Platform, Text } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { layout } from '../../vite/layout'
import { Accordion } from './accordion'
import { Alert } from './alert'
import { Avatar, AvatarGroup } from './avatar'
import { Button } from './buttons'
import { Card } from './card'
import { Link } from './link'
import { TextField } from './inputs'
import { SearchBar } from './search'
import { linkProps } from './linking'
import { Dialog } from './dialog'
import { Tooltip } from './tooltip'

const t = getTheme('palenight', 'dark')

describe('Avatar', () => {
  it('is an image named by the person and the presence; decorative without a name', () => {
    const { container, rerender } = render(<Avatar name="Ada Lovelace" status="online" />)
    expect(screen.getByRole('img', { name: 'Ada Lovelace, Online' }).textContent).toBe('AL')
    rerender(<Avatar status="online" labels={{ online: '[öñļîñé]' }} />)
    expect(screen.getByRole('img', { name: '[öñļîñé]' })).toBeTruthy()
    for (const el of [<Avatar key="1" />, <Avatar key="2" name="Ada" aria-hidden />]) {
      rerender(el)
      expect([screen.queryByRole('img'), container.firstElementChild?.getAttribute('aria-hidden')]).toEqual([
        null,
        'true',
      ])
    }
  })

  it('sizes and shapes: presets, points, square', () => {
    const { container, rerender } = render(<Avatar name="A" size="small" />)
    const box = () => {
      const s = (container.firstElementChild as HTMLElement).style
      return [s.width, s.borderTopLeftRadius]
    }
    expect(box()).toEqual(['28px', '14px'])
    rerender(<Avatar name="A" size={100} shape="square" />)
    expect(box()).toEqual(['100px', '30px'])
  })

  it('a group shows `max`, counts the rest and sizes its avatars', () => {
    render(
      <AvatarGroup max={2} total={9} size="large" labels={{ more: (n) => `ещё ${n}` }}>
        <Avatar name="Ada" />
        <Avatar name="Grace" size="small" />
        <Avatar name="Alan" />
      </AvatarGroup>,
    )
    expect(screen.getAllByRole('img').map((e) => [e.getAttribute('aria-label'), e.style.width])).toEqual([
      ['Ada', '56px'],
      ['Grace', '28px'],
      ['ещё 7', '56px'],
    ])
  })
})

describe('Card', () => {
  it('a pressable card is one button named by its title; its own controls take their own presses', () => {
    const open = vi.fn()
    const like = vi.fn()
    render(<Card title="Report" onClick={open} footer={<Button onClick={like}>Like</Button>} />)
    const card = screen.getByRole('button', { name: 'Report' })
    expect(card.contains(screen.getByRole('button', { name: 'Like' }))).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Like' }))
    expect([open.mock.calls.length, like.mock.calls.length]).toEqual([0, 1])
    fireEvent.click(card)
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('presses on the heading and the picture reach the card: only its own controls stand in the way', () => {
    const { container } = render(
      <Card
        title="Report"
        media={<Text>pic</Text>}
        right={<Text>r</Text>}
        footer={<Text>f</Text>}
        onClick={() => {}}
      />,
    )
    // react-native-web turns these style-sheet values into classes; written inline, `box-none` would do nothing
    for (const e of container.querySelectorAll('[style*="box-none"]')) throw new Error(e.outerHTML)
    expect(container.querySelectorAll('.r-pointerEvents-12vffkv, .r-12vffkv').length).toBe(2)
  })

  it('text made of parts stands in a <Text>, views stay as they are; an absent body leaves no box', () => {
    const { container, rerender } = render(<Card title="x">{7} visits</Card>)
    const body = () => (container.firstElementChild as HTMLElement).lastElementChild as HTMLElement
    expect([body().textContent, (body().firstElementChild as HTMLElement).style.fontSize]).toEqual(['7 visits', '14px'])
    rerender(<Card media={<Text>pic</Text>}>{false}</Card>)
    expect(body().style.borderBottomLeftRadius).toBe('21px')
  })

  it('lights up under the pointer, by variant; a plain card does not', () => {
    const { container, rerender } = render(<Card title="x" variant="outlined" onClick={() => {}} />)
    const root = () => (container.firstElementChild as HTMLElement).style.backgroundColor
    expect(root()).not.toBe(rgb(t.s2))
    fireEvent.mouseEnter(screen.getByRole('button'))
    fireEvent.pointerEnter(screen.getByRole('button'), { pointerType: 'mouse' })
    expect(root()).toBe(rgb(t.s2))
    rerender(<Card title="x" />)
    expect([screen.queryByRole('button'), root()]).toEqual([null, rgb(t.s2)])
  })

  it('disabled: no press; with href it is a link that lost its address', () => {
    const open = vi.fn()
    const { rerender } = render(<Card title="Docs" href="#docs" />)
    expect(screen.getByRole('link', { name: 'Docs' }).getAttribute('href')).toBe('#docs')
    rerender(<Card title="Docs" href="#docs" disabled onClick={open} />)
    const link = screen.getByRole('link', { name: 'Docs' })
    fireEvent.click(link)
    expect([link.getAttribute('href'), link.getAttribute('aria-disabled'), open.mock.calls.length]).toEqual([
      null,
      'true',
      0,
    ])
  })
})
const rgb = (hex: string) => {
  const el = document.createElement('div')
  render(<Text style={{ backgroundColor: hex }}>probe</Text>, { container: document.body.appendChild(el) })
  return (el.firstElementChild as HTMLElement).style.backgroundColor
}

describe('Link', () => {
  const os = Platform.OS
  afterEach(() => {
    ;(Platform as { OS: string }).OS = os
    vi.restoreAllMocks()
  })

  it('in the browser it is a real link; external opens a new tab and says so', () => {
    const { rerender } = render(<Link href="/a">Guide</Link>)
    expect(screen.getByRole('link', { name: 'Guide' }).getAttribute('href')).toBe('/a')
    rerender(
      <Link href="/a" external labels={{ browser: '[ñéŵ]' }}>
        Guide
      </Link>,
    )
    const link = screen.getByRole('link', { name: 'Guide [ñéŵ]' })
    expect([link.getAttribute('target'), link.getAttribute('rel')]).toEqual(['_blank', 'noreferrer'])
  })

  it('takes the font around it, or its own with `size`', () => {
    const { container, rerender } = render(<Link href="/a">Guide</Link>)
    const font = () => {
      const s = (container.firstElementChild as HTMLElement).style
      return [s.fontSize, !!s.fontFamily]
    }
    expect(font()).toEqual(['', false])
    rerender(
      <Link href="/a" size={18}>
        Guide
      </Link>,
    )
    expect(font()).toEqual(['18px', true])
  })

  it('on a phone a press opens the URL, unless onClick prevents it; a failure is logged, not thrown', async () => {
    ;(Platform as { OS: string }).OS = 'ios'
    const open = vi.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
    const press = (onClick?: Parameters<typeof linkProps>[2], e: object = {}) =>
      linkProps('https://a.b', false, onClick).onPress?.(e as never)
    press()
    expect(open).toHaveBeenCalledWith('https://a.b')
    const e = { defaultPrevented: false, preventDefault: () => (e.defaultPrevented = true) }
    press((ev) => ev.preventDefault(), e)
    expect(open).toHaveBeenCalledTimes(1)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    open.mockRejectedValueOnce(new Error('no app'))
    await act(async () => press())
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('Alert', () => {
  it('crit is an alert, info is polite; action and close report', () => {
    const go = vi.fn()
    const close = vi.fn()
    const { container, rerender } = render(
      <Alert
        tone="crit"
        title="x"
        action={{ label: 'Retry', onClick: go }}
        onClose={close}
        labels={{ close: '[Çļöšé]' }}
      >
        Text
      </Alert>,
    )
    expect(screen.getByRole('alert').getAttribute('aria-live')).toBe('assertive')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    fireEvent.click(screen.getByRole('button', { name: '[Çļöšé]' }))
    expect([go.mock.calls.length, close.mock.calls.length]).toEqual([1, 1])
    rerender(<Alert title="x" icon={null} />)
    expect([screen.queryByRole('alert'), screen.queryByRole('button'), container.querySelector('svg')]).toEqual([
      null,
      null,
      null,
    ])
    expect(container.firstElementChild?.getAttribute('aria-live')).toBe('polite')
  })
})

describe('Accordion', () => {
  const items = [
    { value: 'a', title: 'One', content: 'First' },
    { value: 'b', title: 'Two', sub: 'Sub', content: 'Second' },
    { value: 'c', title: 'Three', content: 'Third', disabled: true },
  ]
  const head = (name: string) => screen.getByRole('button', { name })
  const open = () =>
    screen
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-expanded') === 'true')
      .map((b) => b.getAttribute('aria-label'))

  it('opens one at a time, or several with `multiple`', () => {
    const onChange = vi.fn()
    const { unmount } = render(<Accordion items={items} defaultValue={['a']} onChange={onChange} />)
    fireEvent.click(head('Two, Sub'))
    expect(open()).toEqual(['Two, Sub'])
    fireEvent.click(head('Three'))
    fireEvent.click(head('Two, Sub'))
    expect([open(), onChange.mock.calls]).toEqual([[], [[['b']], [[]]]])
    unmount()
    render(<Accordion items={items} multiple defaultValue={['a']} />)
    fireEvent.click(head('Two, Sub'))
    expect(open()).toEqual(['One', 'Two, Sub'])
  })

  it('opens to the height of its content; closed content is hidden and takes no room', () => {
    vi.useFakeTimers()
    try {
      render(<Accordion items={items} />)
      const clip = head('One').nextElementSibling as HTMLElement
      const body = clip.firstElementChild as HTMLElement
      const inner = body.firstElementChild as HTMLElement
      expect([clip.style.height, clip.getAttribute('aria-hidden'), inner.style.display]).toEqual([
        '0px',
        'true',
        'none',
      ])
      fireEvent.click(head('One'))
      expect(inner.style.display).toBe('flex')
      layout(body, 300, 80)
      act(() => vi.advanceTimersByTime(1000))
      expect([clip.style.height, clip.getAttribute('aria-hidden')]).toEqual(['80px', null])
      layout(body, 300, 120)
      expect(clip.style.height).toBe('120px')
      // at rest nothing is cut off; it clips again as soon as it moves
      expect(clip.style.overflowX || clip.style.overflow).toBe('visible')
      fireEvent.click(head('One'))
      expect(clip.style.overflowX || clip.style.overflow).toBe('hidden')
      act(() => vi.advanceTimersByTime(1000))
      expect([clip.style.height, inner.style.display]).toEqual(['0px', 'none'])
    } finally {
      vi.useRealTimers()
    }
  })
})

it('wrappers that only take touches are no tab stops', () => {
  const { container } = render(
    <>
      <TextField value="" onChange={() => {}} label="Name" />
      <SearchBar value="" onChange={() => {}} />
      <Tooltip label="x">
        <Text>x</Text>
      </Tooltip>
      <Dialog open inline title="x" />
    </>,
  )
  const stops = [...container.querySelectorAll<HTMLElement>('[tabindex="0"]')]
  expect(stops.filter((e) => !e.getAttribute('role') && e.tagName === 'DIV')).toEqual([])
})
