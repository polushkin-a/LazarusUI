import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PageStrip } from './pages'

/** Lays the strip out as CSS would at `--vsl-scale: s`: 6·s padding, 34·s cards, 6·s gaps, from the inline start. */
function layOut(s: number, n: number, rtl = false) {
  const width = 12 * s + n * 34 * s + (n - 1) * 6 * s + 40
  const rect = (left: number, w: number) => ({ left, right: left + w, top: 0, bottom: 52, width: w, height: 52 })
  return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (!this.classList.contains('vsl-page-strip__page')) return rect(0, width) as DOMRect
    const i = [...(this.parentElement?.children ?? [])].indexOf(this)
    const start = 6 * s + i * 40 * s
    return rect(rtl ? width - start - 34 * s : start, 34 * s) as DOMRect
  })
}
const centreOf = (s: number, i: number) => 6 * s + i * 40 * s + 17 * s
const dragTo = (card: Element, x: number) => {
  fireEvent.pointerDown(card, { button: 0, clientX: 1 })
  fireEvent.pointerMove(window, { clientX: x })
  fireEvent.pointerUp(window, { clientX: x })
}

afterEach(() => vi.restoreAllMocks())

describe('PageStrip drag', () => {
  for (const s of [0.875, 1, 1.25]) {
    it(`a card dropped on the 8th card lands 8th at --vsl-scale ${s}`, () => {
      layOut(s, 10)
      const onMove = vi.fn()
      render(<PageStrip count={10} page={0} onPageChange={() => {}} onMove={onMove} />)
      const cards = screen.getAllByRole('button', { name: /^Page/ })
      dragTo(cards[0], centreOf(s, 7))
      expect(onMove).toHaveBeenCalledWith(0, 7)
    })
  }

  it('right to left: the slots run from the right edge', () => {
    const s = 1.25
    const width = 12 * s + 10 * 34 * s + 9 * 6 * s + 40
    layOut(s, 10, true)
    const onMove = vi.fn()
    render(
      <div dir="rtl">
        <PageStrip count={10} page={0} onPageChange={() => {}} onMove={onMove} />
      </div>,
    )
    const cards = screen.getAllByRole('button', { name: /^Page/ })
    dragTo(cards[0], width - centreOf(s, 7))
    expect(onMove).toHaveBeenCalledWith(0, 7)
  })

  it('a second pointer has no say; Esc puts the card back, and the click that follows turns no page', () => {
    layOut(1, 10)
    const [onMove, onPageChange] = [vi.fn(), vi.fn()]
    render(<PageStrip count={10} page={0} onPageChange={onPageChange} onMove={onMove} />)
    const cards = screen.getAllByRole('button', { name: /^Page/ })
    const at = (i: number, pointerId = 1) => ({ button: 0, clientX: centreOf(1, i), pointerId })
    fireEvent.pointerDown(cards[0] as Element, at(0))
    fireEvent.pointerMove(window, at(2))
    fireEvent.pointerMove(window, at(7, 2))
    fireEvent.pointerUp(window, at(7, 2))
    expect(onMove).not.toHaveBeenCalled()
    fireEvent.pointerUp(window, at(2))
    expect(onMove.mock.calls).toEqual([[0, 2]])
    fireEvent.pointerDown(cards[0] as Element, at(0))
    fireEvent.pointerMove(window, at(4))
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(false)
    fireEvent.pointerUp(window, at(4))
    fireEvent.click(cards[0] as Element)
    expect([onMove.mock.calls.length, onPageChange.mock.calls.length]).toEqual([1, 0])
    fireEvent.keyDown(cards[0] as Element, { key: 'Enter' })
    fireEvent.click(cards[0] as Element)
    expect(onPageChange).toHaveBeenCalledTimes(1)
  })
})

it('PageStrip: taken away in the middle of a drag, it moves nothing', () => {
  layOut(1, 5)
  const onMove = vi.fn()
  const { unmount } = render(<PageStrip count={5} page={0} onMove={onMove} />)
  fireEvent.pointerDown(screen.getAllByRole('button')[0] as Element, { button: 0, clientX: 1, pointerId: 1 })
  fireEvent.pointerMove(window, { clientX: centreOf(1, 3), pointerId: 1 })
  unmount()
  fireEvent.pointerUp(window, { clientX: centreOf(1, 3), pointerId: 1 })
  expect(onMove).not.toHaveBeenCalled()
})
