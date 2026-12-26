// Plays every component as a user might who does not read the docs: only what is required given, every control pressed,
// every key tried, taken away in the middle. Shared by the scenario tests of both packages.
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { createElement, type ReactElement, StrictMode } from 'react'
import { expect, vi } from 'vitest'

const KEYS = ['Enter', ' ', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End', 'PageDown', 'PageUp']
const MORE = ['a', '7', 'Backspace', 'Delete', 'Escape', 'Tab']
const REACHED = 'button, a, input, textarea, select, [tabindex], [role]'
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

/** Everything that can be reached now, layers included. */
const controls = () => [...document.querySelectorAll<HTMLElement>(REACHED)]

/** Presses and types on each control there is, and on what that brings up, a bounded number of times. */
export function playAll() {
  const done = new Set<string>()
  for (let round = 0; round < 3; round++) {
    for (const el of controls().slice(0, 60)) {
      // a browser sends nothing to what is disabled
      if (!el.isConnected || el.matches(':disabled')) continue
      const at = `${el.tagName}${el.getAttribute('role')}${el.getAttribute('aria-label')}${el.textContent}`
      if (done.has(at)) continue
      done.add(at)
      act(() => el.focus?.())
      for (const key of [...KEYS, ...MORE]) {
        fireEvent.keyDown(el, { key, code: key })
        fireEvent.keyUp(el, { key, code: key })
      }
      if (!el.isConnected) continue
      const o = { button: 0, pointerId: 1, clientX: 5, clientY: 5 }
      fireEvent.pointerDown(el, o)
      fireEvent.mouseDown(el, o)
      fireEvent.pointerMove(el, { ...o, clientX: 30 })
      fireEvent.pointerUp(el, o)
      fireEvent.mouseUp(el, o)
      fireEvent.click(el, o)
      if (el.isConnected) fireEvent.contextMenu(el, o)
      if ((el instanceof HTMLInputElement && el.type !== 'file') || el instanceof HTMLTextAreaElement)
        for (const value of ['x', '12', '']) if (el.isConnected) fireEvent.change(el, { target: { value } })
      if (el.isConnected) act(() => el.blur?.())
      wait(20)
    }
  }
}

/** What a page must never show: a value that was not there. */
const holes = () => {
  const attrs = [...document.querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => `${a.name}=${a.value}`))
  return [document.body.textContent ?? '', ...attrs].filter((s) => /\bundefined\b|\bNaN\b|\[object /.test(s))
}

/** Runs one component through it (`ready` is called once it is drawn); what went wrong comes back as text, nothing when all is well. */
export function play(ui: ReactElement, ready = () => {}): string[] {
  vi.useFakeTimers()
  const said = vi.spyOn(console, 'error').mockImplementation(() => {})
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const wrong: string[] = []
  try {
    const { rerender, unmount } = render(createElement(StrictMode, null, ui))
    ready()
    wrong.push(...holes())
    playAll()
    wrong.push(...holes())
    rerender(createElement(StrictMode, null, ui))
    // gone with a press, a hover and a key still down
    for (const el of controls().slice(0, 5)) {
      fireEvent.pointerEnter(el, { pointerId: 1 })
      fireEvent.pointerDown(el, { button: 0, pointerId: 1 })
      fireEvent.keyDown(el, { key: ' ' })
    }
    unmount()
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 80 })
    fireEvent.pointerUp(window, { pointerId: 1 })
    wait(2000)
    for (const [first, ...rest] of [...said.mock.calls, ...warned.mock.calls])
      wrong.push([first, ...rest].map(String).join(' ').slice(0, 300))
  } finally {
    cleanup()
    said.mockRestore()
    warned.mockRestore()
    vi.useRealTimers()
  }
  return [...new Set(wrong)]
}

/** A control played disabled, when it may tell its handlers nothing, and enabled, when it has to. `draw` gets one spy
 * for all its handlers. */
export function playDisabled(
  draw: (heard: (...args: unknown[]) => void, disabled: boolean) => ReactElement,
  ready = () => {},
) {
  const told = (disabled: boolean) => {
    vi.useFakeTimers()
    const heard = vi.fn()
    try {
      render(draw(heard, disabled))
      ready()
      playAll()
      wait(2000)
    } finally {
      cleanup()
      vi.useRealTimers()
    }
    return heard.mock.calls.length > 0
  }
  expect([told(true), told(false)]).toEqual([false, true])
}
