// The hooks on a server: this suite runs in Node, without a window.
import { createElement, useRef } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { useLocale } from './config'
import { useLatest } from './latest'

afterEach(() => void vi.restoreAllMocks())

it('no hook asks for a layout effect, which a server warns about', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  function Probe() {
    const latest = useLatest('now')
    return createElement('b', { ref: useRef(null), 'data-held': latest.current !== null })
  }
  expect(renderToString(createElement(Probe))).toBe('<b data-held="true"></b>')
  expect(error).not.toHaveBeenCalled()
})

it('without a `locale` the server writes English, whatever its own language is', () => {
  const Probe = ({ own }: { own?: string }) => createElement('b', null, useLocale(own))
  expect(renderToString(createElement(Probe))).toBe('<b>en-US</b>')
  expect(renderToString(createElement(Probe, { own: 'de-DE' }))).toBe('<b>de-DE</b>')
})
