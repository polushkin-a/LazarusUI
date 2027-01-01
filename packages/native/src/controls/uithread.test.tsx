// What a phone animates on its UI thread: `transform`, `opacity` and corners. React Native throws where a value that
// runs there drives a size, or shares a style with one that does; react-native-web, which has no such thread, never
// would. So the values are followed here to the styles they reach.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createToaster, getTheme } from '@unspoken/vessel-ui-core'
import type { ReactElement } from 'react'
import { Animated, Platform } from 'react-native'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Accordion } from './accordion'
import { Button } from './buttons'
import { Card } from './card'
import { Drawer } from './drawer'
import { FloatingTabBar } from './floatbar'
import { ConnectedGroup } from './groups'
import { RadioGroup } from './radio'
import { Switch } from './switch'
import { Toast } from './toast'
import { ToastRegion } from './toastregion'

const t = getTheme('palenight', 'dark')
const FREE = /^(transform|opacity|border\w*Radius)$/

interface Node {
  __getValue: () => unknown
  _children?: Node[]
  _style?: Record<string, unknown>
}
/** The style props that move in the styles a value reaches, their own values and those of others beside them. */
function reached(node: Node): string[] {
  const own = Object.entries(node._style ?? {})
    .filter(([, v]) => typeof (v as Node | undefined)?.__getValue === 'function')
    .map(([k]) => k)
  return [...own, ...(node._children ?? []).flatMap(reached)]
}

/** Each value set going, as what it moves, by where it runs. */
let ran: { native: boolean; what: string[]; value: unknown }[] = []
const os = Platform.OS
beforeEach(() => {
  ran = []
  ;(Platform as { OS: string }).OS = 'ios'
  vi.useFakeTimers()
  const [spring, timing] = [Animated.spring, Animated.timing]
  type Config = { useNativeDriver?: boolean; toValue: unknown }
  const heard =
    (run: typeof timing) =>
    (value: Animated.Value, config: Config): Animated.CompositeAnimation => {
      const what = [...new Set(reached(value as unknown as Node))].sort()
      ran.push({ native: !!config.useNativeDriver, what, value })
      // The runner itself has no UI thread.
      return run(value, { ...config, useNativeDriver: false } as never)
    }
  vi.spyOn(Animated, 'spring').mockImplementation(heard(spring as never) as never)
  vi.spyOn(Animated, 'timing').mockImplementation(heard(timing) as never)
})
afterEach(() => {
  cleanup()
  ;(Platform as { OS: string }).OS = os
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** What ran where, as `native: transform`; and that nothing ran where it can't. */
function told() {
  const byValue = new Map(ran.map((r) => [r.value, r.native]))
  for (const r of ran) {
    expect(byValue.get(r.value)).toBe(r.native)
    if (r.native) expect(r.what.filter((k) => !FREE.test(k))).toEqual([])
  }
  return [...new Set(ran.map((r) => `${r.native ? 'native' : 'js'}: ${r.what.join(' ')}`))].sort()
}
const hold = (el: Element) => {
  fireEvent.mouseDown(el, { button: 0 })
  act(() => void vi.advanceTimersByTime(200))
}

it.each<[string, ReactElement, ReactElement | null, string[]]>([
  [
    'a switch',
    <Switch key="s" t={t} on={false} onChange={() => {}} />,
    <Switch key="s" t={t} on onChange={() => {}} />,
    ['native: transform'],
  ],
  [
    'a radio button',
    <RadioGroup key="r" t={t} options={[{ value: 'a', label: 'A' }]} value="" />,
    <RadioGroup key="r" t={t} options={[{ value: 'a', label: 'A' }]} value="a" />,
    ['native: transform'],
  ],
  [
    'an accordion: the arrow turns there, the height can’t',
    <Accordion key="a" t={t} items={[{ value: 'a', title: 'A', content: 'x' }]} value={[]} />,
    <Accordion key="a" t={t} items={[{ value: 'a', title: 'A', content: 'x' }]} value={['a']} />,
    ['js: height', 'native: transform'],
  ],
  [
    'a drawer',
    <Drawer key="d" t={t} open={false} onClose={() => {}} title="D" />,
    <Drawer key="d" t={t} open onClose={() => {}} title="D" />,
    ['native: opacity transform'],
  ],
  ['a toast’s countdown', <Toast key="t" t={t} title="T" auto />, null, ['native: transform']],
  [
    'members that grow',
    <ConnectedGroup key="c" t={t} options={['a', 'b'].map((v) => ({ value: v, label: v }))} value="a" />,
    <ConnectedGroup key="c" t={t} options={['a', 'b'].map((v) => ({ value: v, label: v }))} value="b" />,
    [
      'js: borderBottomLeftRadius borderTopLeftRadius flex transform',
      'js: borderBottomRightRadius borderTopRightRadius flex transform',
    ],
  ],
  [
    'tabs that grow',
    <FloatingTabBar key="f" t={t} options={['a', 'b'].map((v) => ({ value: v, label: v, icon: 'add' }))} value="a" />,
    <FloatingTabBar key="f" t={t} options={['a', 'b'].map((v) => ({ value: v, label: v, icon: 'add' }))} value="b" />,
    ['js: left width', 'js: width'],
  ],
])('%s', (_, before, after, want) => {
  const { rerender } = render(before)
  if (after) {
    ran = []
    rerender(after)
    act(() => {})
    // What starts with a change reaches its style once that is drawn: a second look tells.
    for (const r of ran) r.what = [...new Set(reached(r.value as Node))].sort()
  }
  expect(told()).toEqual(want)
})

it('a press: the scale and the corners, of a button that grows in a row, too', () => {
  render(
    <>
      <Button t={t} flex={1}>
        Go
      </Button>
      <Card t={t} title="Card" onClick={() => {}} />
    </>,
  )
  const go = screen.getByRole('button', { name: 'Go' })
  hold(go)
  act(() => void fireEvent.mouseUp(go, { button: 0 }))
  hold(screen.getByRole('button', { name: 'Card' }))
  for (const r of ran) r.what = [...new Set(reached(r.value as Node))].sort()
  // Down and up: the scale and the corners of the button; then the scale of the card, which keeps its corners.
  expect(ran.length).toBe(5)
  expect(told()).toEqual(['native: borderRadius transform', 'native: transform'])
})

it('a toast in its queue comes and goes there; the place it leaves closes on the JS thread', () => {
  const toaster = createToaster()
  render(<ToastRegion t={t} toaster={toaster} />)
  act(() => void toaster.show({ title: 'Saved', duration: null }))
  const id = toaster.get()[0]?.id as string
  act(() => toaster.close(id))
  for (const r of ran) r.what = [...new Set(reached(r.value as Node))].sort()
  expect(told()).toEqual(['js: height', 'native: opacity transform'])
})

it('in the browser nothing asks for a UI thread', () => {
  ;(Platform as { OS: string }).OS = 'web'
  render(<Toast t={t} title="T" auto />)
  expect(ran.map((r) => r.native)).toEqual([false])
})
