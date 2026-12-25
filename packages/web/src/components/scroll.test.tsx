// Tabs that scroll sideways, the empty state and the bare field parts.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState } from './emptystate'
import { FieldLabel, FieldText } from './fieldlabel'
import { ScrollableTabs } from './scrolltabs'

describe('ScrollableTabs', () => {
  const options = ['a', 'b', 'c'].map((value) => ({ value, label: value, off: value === 'c' }))
  /** 600 px of tabs in a place of 200, scrolled to `at`. */
  const setup = (dir: 'ltr' | 'rtl' = 'ltr') => {
    render(
      <div dir={dir}>
        <ScrollableTabs options={options} step={100} />
      </div>,
    )
    const strip = screen.getByRole('tablist')
    Object.defineProperties(strip, {
      scrollWidth: { value: 600 },
      clientWidth: { value: 200 },
      scrollLeft: { value: 0, writable: true },
    })
    const scrollBy = vi.fn()
    strip.scrollBy = scrollBy
    const scrollTo = (x: number) => {
      strip.scrollLeft = x
      fireEvent.scroll(strip)
    }
    return { strip, scrollBy, scrollTo }
  }
  const arrow = (name: string) => screen.queryByRole('button', { name })

  it('has an arrow at each end that hides more tabs, and an arrow scrolls by `step`', () => {
    const { scrollBy, scrollTo } = setup()
    scrollTo(0)
    expect(arrow('Scroll back')).toBeNull()
    fireEvent.click(arrow('Scroll forward') as HTMLElement)
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 100, behavior: 'smooth' })
    scrollTo(200)
    fireEvent.click(arrow('Scroll back') as HTMLElement)
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -100, behavior: 'smooth' })
    scrollTo(400)
    expect(arrow('Scroll forward')).toBeNull()
  })

  it('from right to left the way forward is to the left', () => {
    const { scrollBy, scrollTo } = setup('rtl')
    scrollTo(-200)
    fireEvent.click(arrow('Scroll forward') as HTMLElement)
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -100, behavior: 'smooth' })
  })

  it('a wheel scrolls it sideways, and the page once it can’t go on', () => {
    const { strip } = setup()
    const wheel = (deltaY: number, deltaX = 0) => {
      const e = new WheelEvent('wheel', { deltaY, deltaX, cancelable: true })
      act(() => void strip.dispatchEvent(e))
      return e.defaultPrevented
    }
    expect(wheel(-50)).toBe(false) // at the start already
    expect(wheel(50)).toBe(true)
    expect(strip.scrollLeft).toBe(50)
    expect(wheel(10, 40)).toBe(false) // a sideways swipe is the browser's own
    strip.scrollLeft = 400
    expect(wheel(50)).toBe(false)
  })
})

describe('EmptyState', () => {
  it('shows its text and runs its action; content of yours takes the place of the action', () => {
    const onClick = vi.fn()
    const action = { label: 'Add', onClick }
    const { rerender } = render(<EmptyState icon="inbox" title="Nothing here" text="Add one" action={action} />)
    expect(screen.getByText('Add one').className).toBe('vsl-empty-state__text')
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onClick).toHaveBeenCalledOnce()
    rerender(
      <EmptyState title="Nothing here" action={action}>
        <a href="/help">Help</a>
      </EmptyState>,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('link', { name: 'Help' })).toBeTruthy()
  })
})

describe('FieldLabel and FieldText', () => {
  it('a label with a tag; an input with your class beside its own', () => {
    render(
      <>
        <FieldLabel label="Name" kind="text" />
        <FieldText className="mine" aria-label="Name" defaultValue="Ada" />
      </>,
    )
    expect(screen.getByText('text').className).toBe('vsl-field-label__kind')
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' })
    expect(input.className).toBe('vsl-field-text mine')
    expect(input.value).toBe('Ada')
  })
})
