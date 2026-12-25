// What a real finger, a second one and a Esc do to a drag. (A browser's own part in it, scrolling, is in
// scripts/visual/gestures.mjs.)
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { GridCanvas, RangeSlider, Slider, VolumeFader } from '.'

const box = { left: 0, right: 100, width: 100, top: 0, bottom: 40, height: 40, x: 0, y: 0, toJSON: () => ({}) }
const at = (x: number, more = {}) => ({ clientX: x, clientY: 20, button: 0, pointerId: 1, ...more })
const finger = (x: number, more = {}) => at(x, { pointerType: 'touch', ...more })
const track = (c: string) => {
  const el = document.querySelector(c) as HTMLElement
  el.getBoundingClientRect = () => box
  return el
}

it('a finger on a slider: nothing until it moves along the track; a tap sets the value; a scroll sets none', () => {
  const [onChange, onChangeEnd] = [vi.fn(), vi.fn()]
  render(<Slider defaultValue={30} onChange={onChange} onChangeEnd={onChangeEnd} />)
  const el = track('.vsl-slider__track')
  fireEvent.pointerDown(el, finger(80))
  fireEvent.pointerMove(el, finger(82))
  fireEvent.pointerCancel(el, finger(82)) // the browser scrolls
  expect([onChange.mock.calls, onChangeEnd.mock.calls]).toEqual([[], []])
  fireEvent.pointerDown(el, finger(80))
  fireEvent.pointerUp(el, finger(80))
  expect([onChange.mock.calls, onChangeEnd.mock.calls]).toEqual([[[80]], [[80]]])
  fireEvent.pointerDown(el, finger(80))
  fireEvent.pointerMove(el, finger(60))
  fireEvent.pointerMove(el, finger(50))
  expect([onChange.mock.calls, onChangeEnd.mock.calls]).toEqual([[[80], [60], [50]], [[80]]])
  fireEvent.pointerUp(el, finger(50))
  expect(onChangeEnd.mock.lastCall).toEqual([50])
})

it('a second pointer neither moves a slider nor ends its drag', () => {
  const [onChange, onChangeEnd] = [vi.fn(), vi.fn()]
  render(<VolumeFader label="Volume" min={0} max={100} step={1} defaultValue={10} {...{ onChange, onChangeEnd }} />)
  const el = track('.vsl-volume-fader__track')
  fireEvent.pointerDown(el, at(20))
  fireEvent.pointerDown(el, at(90, { pointerId: 2 }))
  fireEvent.pointerMove(el, at(95, { pointerId: 2 }))
  fireEvent.pointerUp(el, at(95, { pointerId: 2 }))
  fireEvent.pointerMove(el, at(40))
  expect([onChange.mock.calls, onChangeEnd.mock.calls]).toEqual([[[20], [40]], []])
  fireEvent.pointerUp(el, at(40))
  expect(onChangeEnd.mock.calls).toEqual([[40]])
})

it('a finger keeps the end of a range it took, however soon its next move comes', () => {
  const onChange = vi.fn()
  render(<RangeSlider defaultValue={[20, 60]} onChange={onChange} />)
  const el = track('.vsl-range__track')
  fireEvent.pointerDown(el, finger(45))
  act(() => {
    fireEvent.pointerMove(el, finger(35))
    fireEvent.pointerMove(el, finger(22)) // nearer to the other end, and nothing is drawn in between
  })
  expect(onChange.mock.lastCall).toEqual([[20, 22]])
})

it('a drag that ends where it began, a key at the end and a read-only slider report nothing', () => {
  const [onChange, onChangeEnd] = [vi.fn(), vi.fn()]
  const { rerender } = render(<Slider defaultValue={100} {...{ onChange, onChangeEnd }} />)
  const el = track('.vsl-slider__track')
  fireEvent.pointerDown(el, at(50))
  fireEvent.pointerMove(el, at(100))
  fireEvent.pointerUp(el, at(100))
  fireEvent.keyDown(el, { key: 'ArrowRight' })
  expect([onChange.mock.calls, onChangeEnd.mock.calls]).toEqual([[[50], [100]], []])
  fireEvent.keyDown(el, { key: 'Home' })
  expect(onChangeEnd.mock.calls).toEqual([[0]])
  rerender(<Slider defaultValue={100} readOnly {...{ onChange, onChangeEnd }} />)
  fireEvent.keyDown(el, { key: 'End' })
  fireEvent.pointerDown(el, at(50))
  expect([onChange.mock.calls.length, el.tabIndex, el.getAttribute('aria-readonly')]).toEqual([3, 0, 'true'])
})

it('a slider switched off under a finger lets go, and works again when switched on', () => {
  const onChange = vi.fn()
  const { rerender } = render(<Slider defaultValue={0} onChange={onChange} />)
  const el = track('.vsl-slider__track')
  fireEvent.pointerDown(el, at(50))
  rerender(<Slider defaultValue={0} disabled onChange={onChange} />)
  expect(document.querySelector('[data-dragging]')).toBeNull()
  rerender(<Slider defaultValue={0} onChange={onChange} />)
  fireEvent.pointerDown(el, at(70))
  expect(onChange.mock.calls).toEqual([[50], [70]])
})

it('RangeSlider: onChangeEnd once a drag or a key is over', () => {
  const [onChange, onChangeEnd] = [vi.fn(), vi.fn()]
  render(<RangeSlider defaultValue={[20, 60]} {...{ onChange, onChangeEnd }} />)
  const el = track('.vsl-range__track')
  fireEvent.pointerDown(el, at(70))
  fireEvent.pointerMove(el, at(80))
  expect(onChangeEnd).not.toHaveBeenCalled()
  fireEvent.pointerUp(el, at(80))
  fireEvent.keyDown(screen.getAllByRole('slider')[0] as HTMLElement, { key: 'ArrowRight' })
  expect(onChangeEnd.mock.calls).toEqual([[[20, 80]], [[21, 80]]])
})

const grid = (more = {}) => {
  const [onChange, onSelect, onDragActiveChange] = [vi.fn(), vi.fn(), vi.fn()]
  render(
    <GridCanvas
      items={[{ key: 'a', type: 'x', x: 0, y: 0, w: 1, h: 1 }]}
      {...{ onChange, onSelect, onDragActiveChange, ...more }}
      cell={80}
      gap={10}
      cols={4}
      rows={2}
      page={0}
      maxPage={0}
      onPageChange={() => {}}
      allowedSizes={() => [[1, 1]]}
      renderTile={() => null}
    />,
  )
  const send = (type: string, x: number, pointerId = 1, pointerType = 'mouse') =>
    act(
      () =>
        void window.dispatchEvent(
          new PointerEvent(type, { clientX: x, clientY: 10, pointerId, pointerType, button: 0 }),
        ),
    )
  const press = (more = {}) =>
    fireEvent.pointerDown(document.querySelector('[data-key="a"]') as HTMLElement, {
      ...{ clientX: 10, clientY: 10, button: 0, pointerId: 1, ...more },
    })
  return { onChange, onSelect, onDragActiveChange, send, press }
}

it('grid: a second pointer neither moves nor drops the lifted tile', () => {
  const g = grid()
  g.press()
  g.send('pointermove', 30)
  g.send('pointermove', 100)
  g.send('pointermove', 280, 2)
  g.send('pointerup', 280, 2)
  g.send('pointercancel', 280, 2)
  expect(g.onDragActiveChange.mock.calls).toEqual([[true, 'a']])
  g.send('pointerup', 100)
  expect(g.onChange.mock.calls[0]?.[0][0]).toMatchObject({ key: 'a', x: 1, y: 0 })
})

it('grid: Esc puts the lifted tile back, and stays with the drag', () => {
  const g = grid()
  const heard = vi.fn()
  document.addEventListener('keydown', heard)
  g.press()
  g.send('pointermove', 100)
  const ok = fireEvent.keyDown(document.body, { key: 'Escape' })
  g.send('pointerup', 100)
  document.removeEventListener('keydown', heard)
  expect([ok, heard.mock.calls.length, g.onChange.mock.calls.length]).toEqual([false, 0, 0])
  expect(g.onDragActiveChange).toHaveBeenLastCalledWith(false)
})

it('grid: a finger that moves at once scrolls; one that holds lifts, and its moves no longer scroll', () => {
  vi.useFakeTimers()
  try {
    const g = grid()
    const tile = document.querySelector('[data-key="a"]') as HTMLElement
    const touchMove = () => tile.dispatchEvent(new Event('touchmove', { bubbles: true, cancelable: true }))
    g.press({ pointerType: 'touch' })
    g.send('pointermove', 100, 1, 'touch')
    act(() => void vi.advanceTimersByTime(600))
    g.send('pointercancel', 100, 1, 'touch')
    expect([g.onDragActiveChange.mock.calls, g.onSelect.mock.calls, touchMove()]).toEqual([[], [], true])
    g.press({ pointerType: 'touch' })
    act(() => void vi.advanceTimersByTime(400))
    expect([g.onDragActiveChange.mock.calls, touchMove()]).toEqual([[[true, 'a']], false])
    g.send('pointermove', 100, 1, 'touch')
    g.send('pointerup', 100, 1, 'touch')
    expect(g.onChange).toHaveBeenCalledTimes(1)
  } finally {
    vi.useRealTimers()
  }
})

it('grid: takes className, style, a ref and attributes, and keeps its own size', () => {
  const ref = { current: null as HTMLDivElement | null }
  const down = vi.fn()
  grid({ className: 'mine', style: { opacity: 0.5 }, margin: 4, ref, 'data-x': '1', onPointerDown: down })
  const el = ref.current as HTMLDivElement
  expect([el.className, el.style.opacity, el.style.margin, el.dataset.x]).toEqual([
    'vsl-grid-canvas mine',
    '0.5',
    '4px',
    '1',
  ])
  expect(el.style.getPropertyValue('--_w')).toBe('350px')
  fireEvent.pointerDown(el)
  expect(down).toHaveBeenCalled()
})

it('RangeSlider: a finger takes the handle it came down on, however far it is by the first move', () => {
  const onChange = vi.fn()
  render(<RangeSlider defaultValue={[20, 60]} onChange={onChange} />)
  const el = track('.vsl-range__track')
  fireEvent.pointerDown(el, finger(58))
  fireEvent.pointerMove(el, finger(25))
  expect(onChange.mock.calls).toEqual([[[20, 25]]])
})
