import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createToaster, TOAST_EXIT_MS } from './toaster'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
const gone = () => vi.advanceTimersByTime(TOAST_EXIT_MS)

describe('createToaster', () => {
  it('shows up to `max` toasts, oldest first, and the queue moves up as they leave', () => {
    const t = createToaster({ max: 2 })
    const [a] = ['a', 'b', 'c'].map((s) => t.show(s))
    const titles = () => t.get().map((i) => (i.leaving ? `(${i.title})` : i.title))
    expect(titles()).toEqual(['a', 'b'])
    t.close(a as string)
    expect(titles()).toEqual(['(a)', 'b'])
    gone()
    expect(titles()).toEqual(['b', 'c'])
  })

  it('an error stays until it is closed; the rest go after 5 s, or as asked', () => {
    const t = createToaster({ max: 9 })
    t.show('a')
    t.show({ title: 'b', tone: 'crit' })
    t.show({ title: 'c', tone: 'crit', duration: 9 })
    t.show({ title: 'd', duration: null })
    expect(t.get().map((i) => i.duration)).toEqual([5, null, 9, null])
  })

  it('the same id replaces the toast in place, and brings back one on its way out', () => {
    const t = createToaster()
    t.show({ id: 'up', title: 'Uploading', duration: null })
    t.show('other')
    t.close('up')
    t.show({ id: 'up', title: 'Done' })
    gone()
    expect(t.get().map((i) => [i.title, i.version, i.duration, i.leaving])).toEqual([
      ['Done', 1, 5, false],
      ['other', 0, 5, false],
    ])
  })

  it('a toast brought back and closed again gets its whole way out', () => {
    const t = createToaster()
    t.show({ id: 'save', title: 'Old', duration: null })
    t.close('save')
    vi.advanceTimersByTime(TOAST_EXIT_MS / 2)
    t.show({ id: 'save', title: 'New', duration: null })
    t.close('save')
    vi.advanceTimersByTime(TOAST_EXIT_MS / 2) // the first close's time is up, not this one's
    expect(t.get().map((i) => [i.title, i.leaving])).toEqual([['New', true]])
    vi.advanceTimersByTime(TOAST_EXIT_MS / 2)
    expect(t.get()).toEqual([])
  })

  it('a waiting toast closes without a trace; clear closes them all', () => {
    const t = createToaster({ max: 1 })
    t.show('a')
    const b = t.show('b')
    t.show('c')
    t.close(b)
    t.clear()
    expect(t.get().map((i) => [i.title, i.leaving])).toEqual([['a', true]])
    gone()
    expect(t.get()).toEqual([])
  })

  it('tells its listeners about each change, and only then; the list keeps its identity', () => {
    const t = createToaster()
    const fn = vi.fn()
    const off = t.subscribe(fn)
    const a = t.show('a')
    const list = t.get()
    expect([fn.mock.calls.length, t.get() === list]).toEqual([1, true])
    t.close('nobody')
    t.close(a)
    t.close(a)
    expect(fn).toHaveBeenCalledTimes(2)
    gone()
    expect(fn).toHaveBeenCalledTimes(3)
    off()
    t.show('b')
    expect(fn).toHaveBeenCalledTimes(3)
  })
})
