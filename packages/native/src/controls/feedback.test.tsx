import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { AccessibilityInfo, Animated } from 'react-native'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { LOADER_SHAPES, morphPath } from '@unspoken/vessel-ui-core/internal'
import { Button } from './buttons'
import { FloatingTabBar } from './floatbar'
import { layout } from '../../vite/layout'
import { Badge, Progress, Skeleton, StatusDot, WaveProgress } from './feedback'
import { Loader } from './loader'
import { Toast } from './toast'
import { type Tone, tones } from './tones'
import { Tooltip } from './tooltip'
import { useLoop } from './motion'
import { PageStrip } from './pages'
import { Dialog } from './dialog'
import { Menu } from './menu'
import { EmptyState, ListRow } from './surfaces'

/** A theme colour the way react-native-web writes it. */
const paint = (c: string) => `rgba(${[1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)).join(', ')}, 1.00)`

// A one-finger touch event as react-native-web's responder system reads it.
const touch = (target: Element, pageX = 0) => {
  const finger = { identifier: 1, pageX, pageY: 0, clientX: pageX, clientY: 0, force: 1, target }
  return { touches: [finger], changedTouches: [finger] }
}

describe('Badge and StatusDot', () => {
  it('every tone shows its text in its colours', () => {
    const t = getTheme('palenight', 'dark')
    const all = Object.entries(tones(t))
    render(
      <>
        {all.map(([tone]) => (
          <Badge key={tone} t={t} tone={tone as Tone} icon="bolt" compact={tone === 'ok'} mono={tone === 'crit'}>
            {tone}
          </Badge>
        ))}
        {(['ok', 'warn', 'crit'] as const).map((tone) => (
          <StatusDot key={tone} t={t} tone={tone}>{`dot-${tone}`}</StatusDot>
        ))}
        <StatusDot />
      </>,
    )
    const css = (e: Element | null) => getComputedStyle(e as Element)
    expect(all).toHaveLength(8)
    for (const [tone, { bg, fg }] of all) {
      const text = screen.getByText(tone)
      expect([css(text).color, css(text.parentElement).backgroundColor], tone).toEqual([paint(fg), paint(bg)])
    }
    for (const tone of ['ok', 'warn', 'crit'] as const) {
      const [ring, dot] = screen.getByText(`dot-${tone}`).previousElementSibling?.children ?? []
      expect([css(ring as Element).backgroundColor, css(dot as Element).backgroundColor], tone).toEqual(
        [t[`${tone}C`], t[tone]].map(paint),
      )
    }
  })
})

describe('Toast', () => {
  it('a critical toast is an alert; its action and close button call back', () => {
    const onClose = vi.fn()
    const onAction = vi.fn()
    render(
      <Toast
        tone="crit"
        title="Offline"
        text="The printer is offline"
        action={{ label: 'Restart', onClick: onAction }}
        onClose={onClose}
      />,
    )
    expect(screen.getByRole('alert')).toBeTruthy()
    fireEvent.click(screen.getByText('Restart'))
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onAction).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })
  it('a warning is an alert too; the others are not', () => {
    for (const level of ['info', 'ok', 'warn'] as const) {
      const { unmount } = render(<Toast tone={level} title={level} progress={0.5} />)
      expect(screen.getByText(level)).toBeTruthy()
      expect(!!screen.queryByRole('alert')).toBe(level === 'warn')
      unmount()
    }
  })
  it('✕ shows only when there is something to close', () => {
    const { rerender } = render(<Toast title="Saved" labels={{ close: 'Закрыть' }} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<Toast title="Saved" labels={{ close: 'Закрыть' }} onClose={() => {}} />)
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeTruthy()
  })
  it('hideProgress drops the bar, icon replaces the level’s own', () => {
    const { container, rerender } = render(<Toast title="Saved" />)
    const [all, glyph] = [container.querySelectorAll('*').length, container.querySelector('path')?.getAttribute('d')]
    rerender(<Toast title="Saved" hideProgress />)
    expect(container.querySelectorAll('*').length).toBe(all - 2)
    rerender(<Toast title="Saved" icon="bolt" />)
    expect(container.querySelector('path')?.getAttribute('d')).not.toBe(glyph)
  })
  it('auto closes after its duration; a pointer or finger on it holds the countdown', () => {
    vi.useFakeTimers()
    try {
      const onClose = vi.fn()
      const { container } = render(<Toast title="Saved" auto duration={2} onClose={onClose} />)
      const card = container.firstElementChild as HTMLElement
      act(() => void vi.advanceTimersByTime(1500))
      fireEvent.touchStart(card, touch(card))
      act(() => void vi.advanceTimersByTime(5000))
      expect(onClose).not.toHaveBeenCalled()
      fireEvent.touchEnd(card, touch(card))
      act(() => void vi.advanceTimersByTime(450))
      expect(onClose).not.toHaveBeenCalled()
      act(() => void vi.advanceTimersByTime(100))
      expect(onClose).toHaveBeenCalledOnce()
    } finally {
      vi.useRealTimers()
    }
  })
  it('auto with nobody to close it: the bar runs down once', () => {
    vi.useFakeTimers()
    const timing = vi.spyOn(Animated, 'timing')
    try {
      render(<Toast title="Saved" auto duration={1} />)
      act(() => void vi.advanceTimersByTime(5000))
      expect(timing).toHaveBeenCalledOnce()
    } finally {
      timing.mockRestore()
      vi.useRealTimers()
    }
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

describe('Tooltip', () => {
  it('the bubble shows on hover and hides again; the child keeps its own name', async () => {
    render(
      <Tooltip label="Settings" shortcut="Ctrl+,">
        <span>gear</span>
      </Tooltip>,
    )
    expect(screen.queryByText('Settings')).toBeNull()
    const wrap = screen.getByText('gear').parentElement as HTMLElement
    fireEvent.mouseEnter(wrap)
    fireEvent.pointerEnter(wrap)
    fireEvent.mouseOver(wrap)
    expect(await screen.findByText('Settings')).toBeTruthy()
    fireEvent.mouseLeave(wrap)
    fireEvent.pointerLeave(wrap)
    expect(screen.queryByText('Settings')).toBeNull()
  })

  it('stands above its child, or below where there is no room, and inside the screen; unseen until measured', async () => {
    const page = document.documentElement
    vi.spyOn(page, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(page, 'clientHeight', 'get').mockReturnValue(700)
    act(() => void window.dispatchEvent(new Event('resize')))
    /** The bubble's place in the window, when its child is at `x`, `y`. */
    const at = async (x: number, y: number) => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, y, 40, 40))
      const { unmount } = render(
        <Tooltip label="Settings">
          <span>gear</span>
        </Tooltip>,
      )
      const wrap = screen.getByText('gear').parentElement as HTMLElement
      fireEvent.mouseEnter(wrap)
      fireEvent.pointerEnter(wrap)
      const bubble = (await screen.findByText('Settings')).parentElement as HTMLElement
      const place = bubble.parentElement as HTMLElement
      expect(place.style.opacity).toBe('0')
      layout(bubble, 100, 30)
      expect(place.style.opacity).toBe('1')
      const spot = [x + Number.parseFloat(place.style.left), y + Number.parseFloat(place.style.top)]
      unmount()
      return spot
    }
    try {
      expect(await at(200, 300)).toEqual([170, 264])
      expect(await at(0, 10)).toEqual([8, 56])
      expect(await at(360, 300)).toEqual([292, 264])
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('a long press shows it over a button too; it lingers after the finger lifts, and a scroll cancels it', () => {
    vi.useFakeTimers()
    try {
      render(
        <Tooltip label="Settings">
          <Button>Gear</Button>
        </Tooltip>,
      )
      const button = screen.getByRole('button', { name: 'Gear' })
      const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
      fireEvent.touchStart(button, touch(button))
      fireEvent.touchMove(button, touch(button, 40))
      wait(600)
      expect(screen.queryByText('Settings')).toBeNull()
      fireEvent.touchEnd(button, touch(button, 40))
      fireEvent.touchStart(button, touch(button))
      wait(600)
      wait(1) // measured
      expect(screen.getByText('Settings')).toBeTruthy()
      fireEvent.touchEnd(button, touch(button))
      wait(1000)
      expect(screen.getByText('Settings')).toBeTruthy()
      wait(600)
      expect(screen.queryByText('Settings')).toBeNull()
      // a scroll takes it away once it shows, too; a finger that only trembles doesn't
      fireEvent.touchStart(button, touch(button))
      wait(600)
      wait(1)
      fireEvent.touchMove(button, touch(button, 5))
      expect(screen.getByText('Settings')).toBeTruthy()
      fireEvent.touchMove(button, touch(button, 40))
      expect(screen.queryByText('Settings')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Progress, loaders, skeleton', () => {
  it('a determinate bar reads its value; an indeterminate one, the wave and the loaders are busy', () => {
    render(
      <>
        <Progress value={0.42} aria-label="Upload" />
        <Progress aria-label="Waiting" />
        <WaveProgress aria-label="Syncing" />
        <Loader aria-label="Spinner" />
        <Loader container aria-label="Boxed" size={28} />
        <Skeleton width="50%" height={12} radius={4} />
      </>,
    )
    const bars = screen.getAllByRole('progressbar')
    const up = bars.find((b) => b.getAttribute('aria-label') === 'Upload') as HTMLElement
    expect(up.getAttribute('aria-valuenow')).toBe('42')
    expect(up.getAttribute('aria-busy')).toBe('false')
    for (const n of ['Waiting', 'Syncing', 'Spinner', 'Boxed'])
      expect(bars.find((b) => b.getAttribute('aria-label') === n)?.getAttribute('aria-busy')).toBe('true')
  })
})

describe('Loader (native)', () => {
  it('draws the morphing shape as one path, sized and tinted', () => {
    const { container } = render(<Loader aria-label="Busy" size={30} />)
    const path = container.querySelector('path') as SVGPathElement
    // starts on the circle (core morphPath): 96 points, closed
    expect(path.getAttribute('d')).toMatch(/^M50 4 L/)
    expect(path.getAttribute('d')).toMatch(/ Z$/)
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('30')
  })

  it('stops (a still circle) when the system asks for reduced motion', async () => {
    const spy = vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    const { container } = render(<Loader />)
    const look = () => [
      container.querySelector('path')?.getAttribute('d'),
      container.querySelector('svg')?.parentElement?.style.transform,
    ]
    const still = [morphPath(LOADER_SHAPES[0] as (typeof LOADER_SHAPES)[number]), 'rotate(0deg)']
    await act(async () => {})
    await act(() => new Promise((r) => setTimeout(r, 120)))
    expect(look()).toEqual(still)
    spy.mockRestore()
  })
})

describe('reduced motion', () => {
  it('a loop holds its rest frame: the indeterminate bar stands at the start of its track', async () => {
    const spy = vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    const { result } = renderHook(() => useLoop(20, true, false, 0.25))
    const now = () => (result.current as unknown as { __getValue(): number }).__getValue()
    await waitFor(() => expect(now()).toBe(0.25))
    await new Promise((r) => setTimeout(r, 60))
    expect(now()).toBe(0.25)
    const { container } = render(<Progress />)
    const bar = () => container.querySelector<HTMLElement>('[role="progressbar"] > div')
    await waitFor(() => expect(Number.parseFloat(bar()?.style.left ?? '')).toBeCloseTo(0))
    spy.mockRestore()
  })
})

describe('WaveProgress length', () => {
  it('a bar stretched by its row draws the line to the width it got', () => {
    const { container } = render(<WaveProgress flex={1} />)
    layout(container.firstElementChild as HTMLElement, 900, 10)
    expect(Number(container.querySelector('svg')?.getAttribute('width'))).toBeGreaterThanOrEqual(900)
  })

  it('draws a line a period longer than a wide bar, so it never runs out while it slides', () => {
    const { container } = render(<WaveProgress width={800} />)
    const svg = container.querySelector('svg') as SVGElement
    expect(Number(svg.getAttribute('width'))).toBeGreaterThanOrEqual(828)
    const { container: small } = render(<WaveProgress width={150} />)
    expect((small.querySelector('svg') as SVGElement).getAttribute('width')).toBe('476')
  })
})

describe('ListRow, Menu, Dialog, EmptyState', () => {
  it('a pressable row is one named button; a plain one is not a button', () => {
    const onClick = vi.fn()
    render(
      <>
        <ListRow icon="wifi" title="Network" sub="Home" value="On" chevron onClick={onClick} />
        <ListRow icon="info" title="About" right={<span>v1</span>} />
        <ListRow icon="lock" title="Locked" disabled onClick={onClick} />
      </>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Network, Home, On' }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /About/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Locked' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('a menu of items: a press runs it and closes; dividers and disabled items', () => {
    const onClose = vi.fn()
    const run = vi.fn()
    render(
      <Menu
        onClose={onClose}
        items={[
          { icon: 'edit', label: 'Rename', shortcut: 'F2', onClick: run },
          { divider: true },
          { icon: 'delete', label: 'Remove', danger: true, onClick: run },
          { label: 'Locked', disabled: true, onClick: run },
        ]}
      />,
    )
    expect(screen.getByRole('menu')).toBeTruthy()
    const items = screen.getAllByRole('menuitem')
    fireEvent.click(items[0])
    expect(run).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Locked'))
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('a dialog: its heading, cancel and confirm; inline or as a modal', () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    for (const inline of [true, false]) {
      const { unmount } = render(
        <Dialog
          open
          title="Remove tile?"
          text="It can be undone."
          inline={inline}
          tone={inline ? 'crit' : 'primary'}
          onClose={onCancel}
          onConfirm={onConfirm}
        />,
      )
      expect(screen.getByText('Remove tile?')).toBeTruthy()
      fireEvent.click(screen.getByText('Cancel'))
      fireEvent.click(screen.getByText('OK'))
      unmount()
    }
    expect(onCancel).toHaveBeenCalledTimes(2)
    expect(onConfirm).toHaveBeenCalledTimes(2)
  })

  it('an empty state with and without its action', () => {
    const onClick = vi.fn()
    render(
      <>
        <EmptyState icon="inbox" title="Nothing here" text="Add a tile" action={{ label: 'Add', onClick }} />
        <EmptyState icon="inbox" title="Empty" />
      </>,
    )
    fireEvent.click(screen.getByText('Add'))
    expect(onClick).toHaveBeenCalled()
  })
})

describe('PageStrip and FloatingTabBar', () => {
  it('the tabs have their width from the first render', () => {
    const tab = (value: string) => ({ value, label: value, icon: 'home' })
    render(<FloatingTabBar options={[tab('One'), tab('Two')]} value="One" onChange={() => {}} />)
    const widths = screen.getAllByRole('tab').map((el) => Number.parseFloat(el.parentElement?.style.width ?? ''))
    expect(widths.every((w) => w > 0)).toBe(true)
    expect(widths[0]).toBeGreaterThan(widths[1] as number)
  })
  it('a card per page, the current one selected; add calls back', () => {
    const onPage = vi.fn()
    const onAdd = vi.fn()
    render(<PageStrip count={3} page={1} hot={2} onPageChange={onPage} onAdd={onAdd} />)
    const p2 = screen.getByRole('button', { name: 'Page 2' })
    expect(p2.getAttribute('aria-current')).toBe('page')
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add page' }))
    expect(onPage).toHaveBeenCalledWith(2)
    expect(onAdd).toHaveBeenCalled()
  })

  it('a tab bar: one tab selected, a press switches, a disabled tab stays', () => {
    const onChange = vi.fn()
    render(
      <FloatingTabBar
        options={[
          { value: 'grid', label: 'Grid', icon: 'apps' },
          { value: 'set', label: 'Settings', icon: 'settings' },
          { value: 'off', label: 'Off', icon: 'block', disabled: true },
        ]}
        value="grid"
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('tablist')).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Grid' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(screen.getByRole('tab', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Off' }))
    expect(onChange.mock.calls).toEqual([['set']])
  })
})
