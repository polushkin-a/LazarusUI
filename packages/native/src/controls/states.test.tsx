// Sizes and states as the design draws them, through react-native-web.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { getTheme } from '@unspoken/vessel-ui-core'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Button, Fab, IconButton } from './buttons'
import { Badge } from './feedback'
import { Loader } from './loader'
import { FloatingTabBar } from './floatbar'
import { Breadcrumbs } from './breadcrumbs'
import { Chip } from './chip'
import { Segmented } from './nav'
import { RadioGroup } from './radio'
import { PageStrip } from './pages'

const t = getTheme('palenight', 'dark')
const none = () => {}
const css = (el: Element) => getComputedStyle(el)
/** A theme colour the way react-native-web writes it. */
const paint = (c: string) => `rgba(${[1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)).join(', ')}, 1.00)`
const bg = (el: Element) => css(el).backgroundColor
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())
/** Presses and holds: Pressable takes a moment to tell a press from a scroll. */
const hold = (el: Element) => {
  fireEvent.mouseDown(el, { button: 0 })
  act(() => void vi.advanceTimersByTime(200))
}
const release = (el: Element) => act(() => void fireEvent.mouseUp(el, { button: 0 }))
const hover = (el: Element) => fireEvent.pointerEnter(el, { pointerType: 'mouse' })

it('outlined and text buttons turn s2 under the pointer, s3 while pressed', () => {
  render(
    <>
      <Button t={t} variant="outlined">
        Line
      </Button>
      <Button t={t} variant="text">
        Bare
      </Button>
    </>,
  )
  for (const name of ['Line', 'Bare']) {
    const b = screen.getByRole('button', { name })
    hover(b)
    expect(bg(b), name).toBe(paint(t.s2))
    hold(b)
    expect(bg(b), name).toBe(paint(t.s3))
    release(b)
  }
})

it('a pressed icon button draws its glyph in `on`, selected or not', () => {
  const { container } = render(
    <>
      <IconButton t={t} icon="add" title="A" />
      <IconButton t={t} icon="add" title="B" selected />
    </>,
  )
  const fill = (i: number) => container.querySelectorAll('path')[i]?.getAttribute('fill')
  expect([fill(0), fill(1)]).toEqual([t.onVar, t.onPc])
  screen.getAllByRole('button').forEach((b, i) => {
    hold(b)
    expect(fill(i)).toBe(t.on)
    release(b)
  })
})

it('a hovered radio ring and back button fill s3', () => {
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ]
  render(
    <>
      <RadioGroup t={t} options={options} value="a" onChange={none} />
      <Breadcrumbs t={t} path={['Home', 'Files']} onBack={none} />
    </>,
  )
  const [on, off] = screen.getAllByRole('radio') as [HTMLElement, HTMLElement]
  hover(on)
  hover(off)
  expect(bg(on.firstElementChild as Element)).not.toBe(paint(t.s3))
  expect(bg(off.firstElementChild as Element)).toBe(paint(t.s3))
  const back = screen.getByRole('button', { name: 'Back' })
  expect(bg(back)).toBe(paint(t.s2))
  hover(back)
  expect(bg(back)).toBe(paint(t.s3))
})

it('a chosen radio card is ringed outside, so its content does not move', () => {
  render(<RadioGroup t={t} cards options={[{ value: 'a', label: 'A' }]} value="a" onChange={none} />)
  const card = screen.getByRole('radio')
  const s = css(card)
  expect([s.paddingLeft, Number.parseFloat(s.borderLeftWidth) || 0]).toEqual(['12px', 0])
  expect(s.boxShadow).toContain('0 0 0 2px')
})

it('radio cards and page cards leave the outline to the browser: it is the keyboard focus ring', () => {
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ]
  render(
    <>
      <RadioGroup t={t} cards options={options} value="a" onChange={none} />
      <PageStrip t={t} count={2} page={0} onPageChange={none} />
    </>,
  )
  const cards = [...screen.getAllByRole('radio'), ...screen.getAllByRole('button')]
  expect(cards).toHaveLength(4)
  for (const c of cards) expect(['', 'medium', 'none']).toContain(css(c).outlineStyle || css(c).outlineWidth)
})

it('an outlined button is no wider than a filled one: its line comes out of the padding', () => {
  render(
    <>
      <Button t={t}>Fill</Button>
      <Button t={t} variant="outlined">
        Line
      </Button>
      <Button t={t} variant="outlined" disabled>
        Off
      </Button>
    </>,
  )
  const side = (name: string) => {
    const s = css(screen.getByRole('button', { name }))
    return Number.parseFloat(s.paddingLeft) + (Number.parseFloat(s.borderLeftWidth) || 0)
  }
  expect([side('Fill'), side('Line'), side('Off')]).toEqual([22, 22, 22])
})

it('a chip keeps its label in place when selecting drops the outline', () => {
  const { rerender } = render(<Chip t={t} label="Work" selected={false} onClick={none} />)
  const side = () => {
    const s = css(screen.getByRole('button'))
    return Number.parseFloat(s.paddingLeft) + (Number.parseFloat(s.borderLeftWidth) || 0)
  }
  expect(side()).toBe(14)
  rerender(<Chip t={t} label="Work" selected onClick={none} />)
  expect(side()).toBe(14)
})

it('a FAB is flat', () => {
  render(<Fab t={t} title="New" />)
  expect(['', 'none']).toContain(css(screen.getByRole('button')).boxShadow)
})

it('a segmented control is 36 tall with icons alone, 40 with a label, or as told', () => {
  const icons = [
    { value: 'a', icon: 'view_list', title: 'List' },
    { value: 'b', icon: 'view_agenda', title: 'Agenda' },
  ]
  const { rerender } = render(<Segmented t={t} options={icons} value="a" onChange={none} />)
  const h = () => css(screen.getByRole('radiogroup')).minHeight
  expect(h()).toBe('36px')
  rerender(<Segmented t={t} options={[...icons, { value: 'c', label: 'All' }]} value="a" onChange={none} />)
  expect(h()).toBe('40px')
  rerender(<Segmented t={t} options={icons} value="a" onChange={none} size={48} />)
  expect(h()).toBe('48px')
})

it('the floating bar is s3, a hovered tab s2 with its colour unchanged', () => {
  const options = [
    { value: 'a', label: 'A', icon: 'home' },
    { value: 'b', label: 'B', icon: 'home' },
  ]
  render(<FloatingTabBar t={t} options={options} value="a" onChange={none} />)
  expect(bg(screen.getByRole('tablist'))).toBe(paint(t.s3))
  const tab = screen.getByRole('tab', { name: 'B' })
  hover(tab)
  expect(bg(tab)).toBe(paint(t.s2))
  expect(tab.querySelector('path')?.getAttribute('fill')).toBe(t.onVar)
})

it('the loader is 20, or 26 on its tile, always in the primary colour', () => {
  const { container, rerender } = render(<Loader t={t} />)
  const svg = () => container.querySelector('svg') as SVGElement
  const look = () => [svg().getAttribute('width'), svg().querySelector('path')?.getAttribute('fill')]
  expect(look()).toEqual(['20', t.primary])
  rerender(<Loader t={t} container />)
  expect(look()).toEqual(['26', t.primary])
  rerender(<Loader t={t} container size={18} />)
  expect(look()).toEqual(['18', t.primary])
})

it('a mono badge has the 10 padding of a counter', () => {
  render(
    <Badge t={t} mono>
      v1.4
    </Badge>,
  )
  expect(css(screen.getByText('v1.4').parentElement as Element).paddingLeft).toBe('10px')
})
