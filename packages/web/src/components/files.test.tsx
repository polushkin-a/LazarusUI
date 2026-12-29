import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DropArea, PathField } from './files'

const fileList = (name: string) => {
  const f = new File(['x'], name)
  return Object.assign([f], { item: (i: number) => (i === 0 ? f : null) }) as unknown as FileList
}
/** Fires a drag event with a dataTransfer and reports whether the zone took it (called preventDefault). */
const drag = (el: Element, type: 'dragOver' | 'drop', files = fileList('a.zip')) => {
  const ev = createEvent[type](el, { dataTransfer: { files } })
  fireEvent(el, ev)
  return ev.defaultPrevented
}

describe('DropArea', () => {
  it('a zone whose look comes from outside still takes a drop (else the browser opens the file)', () => {
    for (const state of ['idle', 'success', 'error', 'over'] as const) {
      const onFiles = vi.fn()
      const { container, unmount } = render(<DropArea state={state} onFiles={onFiles} />)
      const zone = container.firstElementChild as HTMLElement
      expect(drag(zone, 'dragOver')).toBe(true)
      expect(drag(zone, 'drop')).toBe(true)
      expect(onFiles).toHaveBeenCalledTimes(1)
      unmount()
    }
  })

  it('disabled and uploading zones refuse drops, and don’t leave the file to the browser, which would open it', () => {
    for (const state of ['disabled', 'uploading'] as const) {
      const onFiles = vi.fn()
      const { container, unmount } = render(<DropArea state={state} onFiles={onFiles} />)
      const zone = container.firstElementChild as HTMLElement
      const over = createEvent.dragOver(zone, { dataTransfer: { dropEffect: 'copy' } })
      fireEvent(zone, over)
      expect([over.defaultPrevented, (over as DragEvent).dataTransfer?.dropEffect]).toEqual([true, 'none'])
      expect([drag(zone, 'drop'), zone.dataset.state]).toEqual([true, state])
      expect(onFiles).not.toHaveBeenCalled()
      unmount()
    }
  })

  it('a drag over an uncontrolled (or `idle`) zone shows the drop state', () => {
    const { container } = render(<DropArea state="idle" onFiles={() => {}} />)
    const zone = container.firstElementChild as HTMLElement
    drag(zone, 'dragOver')
    expect(zone.getAttribute('data-state')).toBe('over')
    expect(screen.getByText('Release to drop')).toBeTruthy()
  })
})

it('a disabled PathField refuses a drop; one that takes none leaves it to the page', () => {
  const onDropPath = vi.fn()
  const row = (field: React.ReactElement) => render(field).container.querySelector('.vsl-path-field__row') as Element
  const off = row(<PathField value="" onDropPath={onDropPath} disabled />)
  expect([drag(off, 'dragOver'), drag(off, 'drop'), onDropPath.mock.calls]).toEqual([true, true, []])
  const on = row(<PathField value="" onDropPath={onDropPath} />)
  expect([drag(on, 'drop'), onDropPath.mock.calls[0]?.[0]]).toEqual([true, 'a.zip'])
  expect(drag(row(<PathField value="" />), 'dragOver')).toBe(false)
})
