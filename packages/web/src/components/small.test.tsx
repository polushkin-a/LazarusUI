// Long texts, narrow places, pages out of sight and long lists.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GridCanvas } from '../grid/GridCanvas'
import { VesselGlobalStyle } from '../theme'
import { PageStrip } from './pages'
import { SecretField } from './secret'
import { Select } from './select'
import { Toast } from './toast'

const SRC = join(import.meta.dirname, '..')
const css = (file: string) => readFileSync(join(SRC, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Toast', () => {
  it('counts down only while its page is in sight', () => {
    vi.useFakeTimers()
    let hidden = false
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
    const turn = (to: boolean) =>
      act(() => {
        hidden = to
        document.dispatchEvent(new Event('visibilitychange'))
      })
    const onClose = vi.fn()
    render(<Toast title="Saved" auto duration={5} onClose={onClose} />)
    act(() => vi.advanceTimersByTime(3000))
    turn(true)
    act(() => vi.advanceTimersByTime(60_000))
    expect(onClose).not.toHaveBeenCalled()
    turn(false)
    act(() => vi.advanceTimersByTime(1900))
    expect(onClose).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(200))
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('PageStrip', () => {
  it('a card dragged to the second row lands there', () => {
    // Two rows of three.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const i = [...(this.parentElement?.children ?? [])].indexOf(this)
      const [left, top] = [(i % 3) * 40, Math.floor(i / 3) * 58]
      return { left, top, right: left + 34, bottom: top + 52, width: 34, height: 52 } as DOMRect
    })
    const onMove = vi.fn()
    render(<PageStrip count={6} page={0} onPageChange={() => {}} onMove={onMove} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Page 1' }), { button: 0, clientX: 17, clientY: 26 })
    fireEvent.pointerMove(window, { clientX: 60, clientY: 80 })
    fireEvent.pointerUp(window, { clientX: 60, clientY: 80 })
    expect(onMove).toHaveBeenCalledWith(0, 4)
  })
})

describe('SecretField', () => {
  it('nothing fills it in, corrects it or sends it to a spelling service', () => {
    render(<SecretField label="Key" />)
    const input = screen.getByLabelText('Key')
    for (const [name, value] of [
      ['autocomplete', 'off'],
      ['autocapitalize', 'none'],
      ['autocorrect', 'off'],
      ['spellcheck', 'false'],
    ] as const)
      expect(input.getAttribute(name), name).toBe(value)
  })
})

describe('VesselGlobalStyle', () => {
  it('the fonts are in the page the server sends', () => {
    expect(renderToString(<VesselGlobalStyle fonts />)).toMatch(/<link[^>]+stylesheet[^>]+fonts\.googleapis/)
    expect(renderToString(<VesselGlobalStyle />)).toBe('')
  })
})

describe('GridCanvas', () => {
  it('a tile is called by its name, else by its key', () => {
    render(
      <GridCanvas
        items={[
          { key: 'k1', name: 'Weather', x: 0, y: 0, w: 1, h: 1 },
          { key: 'k2', x: 1, y: 0, w: 1, h: 1 },
        ]}
        onChange={() => {}}
        cell={80}
        cols={4}
        rows={2}
        page={0}
        onPageChange={() => {}}
        maxPage={0}
        allowedSizes={() => []}
        renderTile={() => null}
      />,
    )
    expect(screen.getByRole('group', { name: 'Weather, 1×1' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'k2, 1×1' })).toBeTruthy()
  })
})

describe('Select', () => {
  it('a long list numbers its options without looking each one up', () => {
    const options = Array.from({ length: 300 }, (_, i) => ({ value: `${i}`, label: `Option ${i}` }))
    const looks = vi.spyOn(Array.prototype, 'indexOf')
    render(<Select aria-label="s" options={options} defaultOpen />)
    const by = looks.mock.contexts.filter((list) => (list as unknown[]).length === options.length).length
    looks.mockRestore()
    expect(screen.getAllByRole('option')).toHaveLength(300)
    expect(by).toBe(0)
  })
})

describe('the stylesheets', () => {
  const FILES = [
    'chrome.css',
    'styles/base.css',
    ...readdirSync(join(SRC, 'components')).flatMap((f) => (/\.css$/.test(f) ? `components/${f}` : [])),
  ]
  it('no `:dir()`: a build tool may turn it into a list of languages', () => {
    expect(FILES.filter((f) => css(f).includes(':dir('))).toEqual([])
  })
  it('a control that is off does not light up under the pointer', () => {
    // Each class with a `:disabled` look, and its plain `:hover` rules.
    const lit = FILES.flatMap((f) => {
      const text = css(f)
      const off = new Set([...text.matchAll(/(\.vsl-[\w-]+):disabled/g)].map((m) => m[1]))
      return [...text.matchAll(/^\s*(.*):hover[^{]*\{/gm)].flatMap(([rule = '', head = '']) => {
        const last = head.trim().split(/\s+/).at(-1) ?? ''
        return !/disabled/.test(rule) && [...off].some((c) => last === c) ? `${f}: ${head.trim()}` : []
      })
    })
    expect(lit).toEqual([])
  })
})
