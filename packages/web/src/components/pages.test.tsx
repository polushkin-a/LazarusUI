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
})
