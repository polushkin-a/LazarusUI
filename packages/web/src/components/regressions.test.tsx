// Behaviour that broke once: each test holds a bug that was fixed.
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { useThemeVars } from '../theme'
import { Button } from './buttons'
import { Fader } from './fader'
import { IconGrid } from './icongrid'
import { Loader, Skeleton } from './progress'
import { SecretField } from './secret'
import { Grid } from './layout'
import { MultiSelect } from './multiselect'
import { ShortcutRecorder } from './shortcut'
import { Slider } from './slider'
import { Stepper } from './stepper'
import { TextArea, TextField } from './textfield'
import { TabPanel, Tabs } from './tabs'
import { Toast } from './toast'
import { Tooltip } from './tooltip'

describe('Button loading', () => {
  it('a busy submit button submits nothing, by click or by Enter in a field', () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault())
    render(
      <form onSubmit={(e) => onSubmit(e.nativeEvent)}>
        <input aria-label="q" />
        <Button type="submit" loading>
          Save
        </Button>
      </form>,
    )
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(button)
    // Enter in a field presses the submit button of its form, which a disabled one would let through as no button at all.
    expect((button as HTMLButtonElement).disabled).toBe(false)
    const enter = createEvent.click(button, { detail: 0 })
    fireEvent(button, enter)
    expect(enter.defaultPrevented).toBe(true)
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('Tooltip', () => {
  it("the caller's ref and the tooltip's own placement both get the element", () => {
    const ref = createRef<HTMLSpanElement>()
    render(
      <Tooltip label="Hint" ref={ref} open>
        <button type="button">Go</button>
      </Tooltip>,
    )
    expect(ref.current?.classList.contains('vsl-tooltip')).toBe(true)
  })
  it('stays up while the pointer crosses the gap onto the bubble', () => {
    vi.useFakeTimers()
    render(
      <Tooltip label="Hint" delay={0}>
        <button type="button">Go</button>
      </Tooltip>,
    )
    const wrap = screen.getByRole('button').parentElement as HTMLElement
    fireEvent.pointerEnter(wrap, { pointerType: 'mouse' })
    const bubble = screen.getByRole('tooltip', { hidden: true })
    expect(bubble.hasAttribute('data-open')).toBe(true)
    fireEvent.pointerLeave(wrap, { pointerType: 'mouse' })
    act(() => vi.advanceTimersByTime(50))
    expect(bubble.hasAttribute('data-open')).toBe(true)
    fireEvent.pointerEnter(wrap, { pointerType: 'mouse' }) // reached the bubble (a DOM child of the wrapper)
    act(() => vi.advanceTimersByTime(500))
    expect(bubble.hasAttribute('data-open')).toBe(true)
    fireEvent.pointerLeave(wrap, { pointerType: 'mouse' })
    act(() => vi.advanceTimersByTime(500))
    expect(bubble.hasAttribute('data-open')).toBe(false)
    vi.useRealTimers()
  })
})

describe('Slider and Fader step grid', () => {
  it('steps from min, as a native range input', () => {
    const onChange = vi.fn()
    render(<Slider min={1} max={9} step={2} defaultValue={1} onChange={onChange} aria-label="Odd" />)
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith(3)
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' })
    expect(onChange).toHaveBeenLastCalledWith(9)
  })
  it('a disabled slider ignores the pointer', () => {
    const onChange = vi.fn()
    render(<Slider disabled defaultValue={5} onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('slider'), { clientX: 50 })
    expect(onChange).not.toHaveBeenCalled()
  })
  it('the compact and inline forms submit with a form too', () => {
    const { container } = render(<Slider compact name="cell" defaultValue={40} />)
    expect((container.querySelector('input[name="cell"]') as HTMLInputElement).value).toBe('40')
  })
  it('the fader snaps keys to its step, and labels its limits', () => {
    const onChange = vi.fn()
    const { container } = render(
      <Fader label="Mic" min={10} max={200} step={5} defaultValue={12} onChange={onChange} />,
    )
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith(15)
    const labels = [...container.querySelectorAll('.vsl-marks__label')].map((l) => l.textContent)
    expect([labels, container.querySelectorAll('.vsl-marks__tick').length]).toEqual([['10', '200'], 7])
  })
})

describe('SecretField keyboard', () => {
  it('Tab from the input to the eye keeps the field open; the eye reveals it', () => {
    render(<SecretField label="Key" value="abcd1234" onChange={vi.fn()} defaultEditing />)
    const input = screen.getByDisplayValue('abcd1234') as HTMLInputElement
    const eye = screen.getByRole('button', { name: 'Show' })
    fireEvent.blur(input, { relatedTarget: eye })
    expect(screen.getByRole('button', { name: 'Show' })).toBe(eye)
    fireEvent.click(eye)
    expect(input.type).toBe('text')
  })
  it('Edit hands focus to the input it opens; an empty value is never shown masked', () => {
    const { rerender } = render(<SecretField label="Key" value="abcd1234" onChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(document.activeElement).toBe(screen.getByDisplayValue('abcd1234'))
    rerender(<SecretField label="Key" value="" onChange={vi.fn()} />)
    expect(screen.queryByText(/•/)).toBeNull()
  })
})

describe('ShortcutRecorder keyboard', () => {
  it('arms from the keyboard; Esc cancels and Tab passes without being recorded', () => {
    const onChange = vi.fn()
    render(<ShortcutRecorder combo={[]} onChange={onChange} labels={{ meta: 'Cmd' }} />)
    fireEvent.click(screen.getByRole('button', { name: /Record/ }))
    const pad = document.activeElement as HTMLElement
    expect(pad.classList.contains('vsl-shortcut-recorder__pad')).toBe(true)
    fireEvent.keyDown(pad, { key: 'Tab' })
    fireEvent.keyDown(pad, { key: 'Escape' })
    expect(onChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Record/ }))
    fireEvent.click(screen.getByRole('button', { name: /Record/ }))
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'k', metaKey: true })
    expect(onChange).toHaveBeenCalledWith(['Cmd', 'K'])
  })

  it('the key that armed it, still held down, is not recorded', () => {
    const onChange = vi.fn()
    render(<ShortcutRecorder combo={[]} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /Record/ }))
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Enter', repeat: true })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith(['ENTER'])
  })

  it('records the key pressed, not the character Shift or Option made of it', () => {
    const onChange = vi.fn()
    render(<ShortcutRecorder combo={[]} onChange={onChange} />)
    const arm = () => {
      fireEvent.click(screen.getByRole('button', { name: /Record/ }))
      return document.activeElement as HTMLElement
    }
    fireEvent.keyDown(arm(), { key: '!', code: 'Digit1', ctrlKey: true, shiftKey: true })
    expect(onChange).toHaveBeenLastCalledWith(['Ctrl', 'Shift', '1'])
    fireEvent.keyDown(arm(), { key: '˚', code: 'KeyK', altKey: true })
    expect(onChange).toHaveBeenLastCalledWith(['Alt', 'K'])
    fireEvent.keyDown(arm(), { key: 'q', code: 'KeyA', ctrlKey: true }) // AZERTY: the layout's own name
    expect(onChange).toHaveBeenLastCalledWith(['Ctrl', 'Q'])
  })

  it('a modifier let go leaves the keycaps shown', () => {
    render(<ShortcutRecorder combo={[]} onChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Record/ }))
    const pad = document.activeElement as HTMLElement
    fireEvent.keyDown(pad, { key: 'Control', ctrlKey: true })
    expect(pad.textContent).toContain('Ctrl')
    fireEvent.keyUp(pad, { key: 'Control', ctrlKey: false })
    expect(pad.textContent).not.toContain('Ctrl')
  })
})

describe('Stepper', () => {
  it('disabled: no keys, no typing, buttons off', () => {
    const onChange = vi.fn()
    render(<Stepper disabled defaultValue={5} onChange={onChange} />)
    const value = screen.getByRole('spinbutton')
    fireEvent.keyDown(value, { key: 'ArrowUp' })
    fireEvent.click(value)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).toBeNull()
    for (const b of screen.getAllByRole('button')) expect((b as HTMLButtonElement).disabled).toBe(true)
  })
  it('steps without float noise, by button and by key', () => {
    const onChange = vi.fn()
    render(<Stepper min={0} max={1} step={0.1} defaultValue={0.2} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }))
    expect(onChange).toHaveBeenLastCalledWith(0.3)
    fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowUp' })
    expect(onChange).toHaveBeenLastCalledWith(0.4)
  })
  it('Home / End jump to the limits; Esc while typing cancels', () => {
    const onChange = vi.fn()
    render(<Stepper min={2} max={8} defaultValue={5} onChange={onChange} />)
    const value = screen.getByRole('spinbutton')
    fireEvent.keyDown(value, { key: 'End' })
    expect(onChange).toHaveBeenLastCalledWith(8)
    fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'Enter' })
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '3' } })
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(screen.getByRole('spinbutton'))
  })
})

describe('IconGrid', () => {
  it('a selected image cell is the only checked radio', () => {
    render(
      <IconGrid
        icons={['bolt', 'home']}
        value="bolt"
        image={{ src: 'data:,', title: 'App icon', selected: true, onSelect: () => {} }}
      />,
    )
    const checked = screen.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true')
    expect(checked.map((r) => r.getAttribute('aria-label'))).toEqual(['App icon'])
  })
})

describe('MultiSelect', () => {
  it('"Select all" works without a controlling parent', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        onChange={onChange}
      />,
    )
    const [all, a] = screen.getAllByRole('checkbox')
    fireEvent.click(all)
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b'])
    expect(a.getAttribute('aria-checked')).toBe('true')
  })
})

describe('Toast', () => {
  it('auto closes after its duration, and a pointer on it holds the countdown', () => {
    vi.useFakeTimers()
    const onClose = vi.fn()
    render(<Toast title="Saved" auto duration={2} onClose={onClose} />)
    const toast = screen.getByRole('status')
    act(() => vi.advanceTimersByTime(1000))
    fireEvent.pointerEnter(toast)
    act(() => vi.advanceTimersByTime(5000))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.pointerLeave(toast)
    act(() => vi.advanceTimersByTime(1100))
    expect(onClose).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })
  it('a toast a queue reuses gives each message its full time', () => {
    vi.useFakeTimers()
    try {
      const Queue = () => {
        const [q, setQ] = useState(['One', 'Two'])
        return q[0] ? <Toast title={q[0]} auto duration={2} onClose={() => setQ(q.slice(1))} /> : <p>none</p>
      }
      render(<Queue />)
      act(() => void vi.advanceTimersByTime(2050))
      expect(screen.getByText('Two')).toBeTruthy()
      act(() => void vi.advanceTimersByTime(1900))
      expect(screen.getByText('Two')).toBeTruthy()
      act(() => void vi.advanceTimersByTime(200))
      expect(screen.getByText('none')).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Grid', () => {
  it('`display` is a style, not a DOM attribute', () => {
    const { container } = render(<Grid display="inline-grid" columns={2} />)
    const el = container.firstElementChild as HTMLElement
    expect(el.getAttribute('display')).toBeNull()
    expect(el.style.display).toBe('inline-grid')
  })
})

describe('useThemeVars', () => {
  it('takes its variables back off <html> on unmount', () => {
    function Probe() {
      useThemeVars(getTheme('palenight', 'dark'), 'dark', { scale: 1.25 })
      return null
    }
    const { unmount } = render(<Probe />)
    const root = document.documentElement
    expect(root.style.getPropertyValue('--vsl-scale')).toBe('1.25')
    expect(root.dataset.theme).toBe('dark')
    unmount()
    expect(root.style.getPropertyValue('--vsl-scale')).toBe('')
    expect(root.style.getPropertyValue('--vsl-primary')).toBe('')
    expect(root.dataset.theme).toBeUndefined()
  })
})

describe('Tabs ids', () => {
  it('a value with spaces still links tab and panel', () => {
    render(
      <>
        <Tabs id="t" options={[{ value: 'Two words', label: 'Two words' }]} value="Two words" />
        <TabPanel tabs="t" value="Two words">
          Body
        </TabPanel>
      </>,
    )
    const tab = screen.getByRole('tab')
    expect(tab.id).not.toMatch(/\s/)
    expect(document.getElementById(tab.getAttribute('aria-controls') ?? '')?.textContent).toBe('Body')
  })
})

describe('fields keep the caller handlers', () => {
  it('TextField and TextArea call inputProps / textareaProps handlers too', () => {
    const onInput = vi.fn()
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const onArea = vi.fn()
    render(
      <>
        <TextField label="Name" inputProps={{ onChange: onInput }} />
        <TextArea label="Notes" textareaProps={{ onFocus, onBlur, onChange: onArea }} />
      </>,
    )
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'a' } })
    const area = screen.getByLabelText('Notes')
    fireEvent.focus(area)
    fireEvent.change(area, { target: { value: 'b' } })
    fireEvent.blur(area)
    expect(onInput).toHaveBeenCalledOnce()
    expect(onFocus).toHaveBeenCalledOnce()
    expect(onArea).toHaveBeenCalledOnce()
    expect(onBlur).toHaveBeenCalledOnce()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('a')
  })
})

describe('Skeleton in a flex row', () => {
  it('a sized skeleton (a 40×40 circle) is not squeezed into an oval by a full-width neighbour', () => {
    const { container } = render(
      <div style={{ display: 'flex' }}>
        <Skeleton width={40} height={40} radius="50%" />
        <Skeleton height={10} />
      </div>,
    )
    const [circle, line] = [...container.querySelectorAll<HTMLElement>('.vsl-skeleton')]
    expect(circle.style.getPropertyValue('--vsl-skeleton-shrink')).toBe('0')
    expect(line.style.getPropertyValue('--vsl-skeleton-shrink')).toBe('')
  })

  it('a relative width still shares the row (no overflow next to the circle); a px string keeps its size', () => {
    const { container } = render(
      <div style={{ display: 'flex' }}>
        <Skeleton width="40px" height={40} radius="50%" />
        <Skeleton width="100%" height={10} />
      </div>,
    )
    const [circle, line] = [...container.querySelectorAll<HTMLElement>('.vsl-skeleton')]
    expect(circle.style.getPropertyValue('--vsl-skeleton-shrink')).toBe('0')
    expect(line.style.getPropertyValue('--vsl-skeleton-shrink')).toBe('')
  })
})

describe('Loader', () => {
  it('spins and morphs circle → diamond → star → circle: one SMIL animation over same-shaped paths', () => {
    const { container } = render(<Loader aria-label="Saving" />)
    expect(screen.getByRole('status', { name: 'Saving' })).toBeTruthy()
    const anim = container.querySelector('animate') as SVGElement
    expect(anim.getAttribute('attributeName')).toBe('d')
    expect(anim.getAttribute('repeatCount')).toBe('indefinite')
    const values = (anim.getAttribute('values') ?? '').split(';')
    expect(values).toHaveLength(4)
    expect(values[3]).toBe(values[0]) // back to the circle: a seamless loop
    expect(new Set(values).size).toBe(3)
    expect(anim.getAttribute('keyTimes')?.split(';')).toHaveLength(4)
    // a still circle for reduced motion (CSS swaps it in), the svg out of the a11y tree
    expect(container.querySelector('.vsl-loader__still')?.getAttribute('d')).toBe(values[0])
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('container: the shape on a tile; size and colour as vars', () => {
    const { container } = render(<Loader container size={28} color="red" />)
    const root = container.firstElementChild as HTMLElement
    expect(root.hasAttribute('data-container')).toBe(true)
    expect(root.querySelector('.vsl-loader__shape')).toBeTruthy()
    expect(root.style.getPropertyValue('--vsl-loader-color')).toBe('red')
    expect(root.style.getPropertyValue('--vsl-loader-size')).not.toBe('')
  })
})
