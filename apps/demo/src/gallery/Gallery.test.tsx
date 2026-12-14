import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@lazarus-ui/native'
import { useTileText } from '@lazarus-ui/tiles'
import { useState } from 'react'
import { Pressable, Text } from 'react-native'
import { ENTRIES } from './entries'
import { GallerySection } from './Gallery'
import { boxFor, defaultsOf, type Entry, type Field, GROUPS, STRIP, text, type Value } from './schema'

const t = getTheme('palenight', 'dark')

/** A tile with state of its own: a count its button raises. */
function Counter() {
  const [n, setN] = useState(0)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="more" onPress={() => setN(n + 1)}>
      <Text>{`count ${n}`}</Text>
    </Pressable>
  )
}

/** A tile that cannot draw in the pseudo-locale. */
function Picky() {
  if (useTileText().max.startsWith('[')) throw new Error('no pseudo here')
  return null
}

/** The values worth trying for a field: each choice, both switch states, the ends of a range, an empty text. */
function variants(f: Field): Value[] {
  switch (f.type) {
    case 'pick':
      return [...f.options]
    case 'bool':
      return [true, false]
    case 'num':
      return [f.min, f.max]
    case 'text':
      return ['', f.def]
  }
}

/** Renders a type's tile with these values at a footprint; throws what the tile throws. */
function draw(e: Entry, v: Record<string, Value>, w = e.size[0], h = e.size[1], cell = 74) {
  const box = boxFor(w, h, cell)
  const Tile = () => e.render({ t, box, cell, w, h, v })
  const r = render(<Tile />)
  r.unmount()
}

describe('gallery entries', () => {
  it('one entry per id, every group used, every default valid for its field', () => {
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(ENTRIES.length)
    expect(new Set(ENTRIES.map((e) => e.group))).toEqual(new Set(GROUPS))
    for (const e of ENTRIES) {
      expect(new Set(e.fields.map((f) => f.key)).size, e.id).toBe(e.fields.length)
      for (const f of e.fields) {
        if (f.type === 'pick') expect(f.options, `${e.id}.${f.key}`).toContain(f.def)
        if (f.type === 'num') expect(f.def >= f.min && f.def <= f.max, `${e.id}.${f.key}`).toBe(true)
        if (f.when) expect(e.fields.find((x) => x.key === f.when)?.type, `${e.id}.${f.key}`).toBe('bool')
      }
    }
  })

  for (const e of ENTRIES)
    it(`${e.id}: draws at every footprint and with every value of every setting`, () => {
      vi.useFakeTimers()
      const d = defaultsOf(e.fields)
      for (const [w, h] of [e.size, ...STRIP]) draw(e, d, w, h)
      draw(e, d, e.size[0], e.size[1], 56)
      for (const f of e.fields) for (const x of variants(f)) draw(e, { ...d, [f.key]: x })
      vi.useRealTimers()
    })
})

describe('GallerySection', () => {
  const tile = () => screen.getAllByTestId(/^gallery:tile:/)
  const press = (name: string, i = 0) => fireEvent.click(screen.getAllByRole('button', { name })[i])

  it('opens on the first type; a group shows its types; a type opens at its footprint with its settings', () => {
    render(<GallerySection t={t} />)
    expect(tile().map((x) => x.dataset.testid)).toEqual(['gallery:tile:value:2x2'])
    expect(screen.getByText('Value settings')).toBeTruthy()
    fireEvent.click(screen.getByText('Spotify'))
    expect(tile()[0].dataset.testid).toBe('gallery:tile:nowPlaying:4x2')
    fireEvent.click(screen.getByText('Lyrics'))
    expect(tile()[0].dataset.testid).toBe('gallery:tile:lyrics:4x3')
    expect(screen.getByText('Lyrics settings')).toBeTruthy()
    for (const g of GROUPS) {
      fireEvent.click(screen.getAllByText(g)[0])
      expect(screen.queryByTestId('gallery:error')).toBeNull()
    }
  })

  it('sizes the tile, its cell and every size; resets to the type’s own', () => {
    render(<GallerySection t={t} />)
    press('Increase', 0)
    press('Decrease', 1)
    expect(tile()[0].dataset.testid).toBe('gallery:tile:value:3x1')
    press('Increase', 2)
    expect(tile()[0].style.width).toBe(`${boxFor(3, 1, 76).width}px`)
    fireEvent.click(within(screen.getByText('Every size').parentElement as HTMLElement).getByRole('switch'))
    expect(tile()).toHaveLength(1 + STRIP.length)
    fireEvent.click(screen.getByText('Reset Value'))
    expect(tile()[0].dataset.testid).toBe('gallery:tile:value:2x2')
  })

  it('a setting changes the tile; a setting under a switch shows only while it is on', () => {
    render(<GallerySection t={t} />)
    const field = screen.getByLabelText('Label')
    fireEvent.change(field, { target: { value: 'GPU hotspot' } })
    expect(within(tile()[0]).getByText('GPU hotspot')).toBeTruthy()
    expect(screen.getByText('Warn at')).toBeTruthy()
    fireEvent.click(within(screen.getByText('Alerts').parentElement as HTMLElement).getByRole('switch'))
    expect(screen.queryByText('Warn at')).toBeNull()
    fireEvent.click(screen.getAllByRole('radio', { name: 'custom' })[0])
    fireEvent.change(screen.getByLabelText('Second row value'), { target: { value: '41' } })
    expect(within(tile()[0]).getByText('41')).toBeTruthy()
  })

  it('a long choice list edits through a select', () => {
    render(<GallerySection t={t} />)
    fireEvent.click(screen.getByText('Actions'))
    fireEvent.click(screen.getByRole('combobox', { name: 'Kind, launch' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'url' }))
    expect(screen.getByRole('combobox', { name: 'Kind, url' })).toBeTruthy()
  })

  it('draws the dictionary’s words, the Russian override or the pseudo-locale', () => {
    render(<GallerySection t={t} />)
    expect(within(tile()[0]).getByText('max')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Русский' }))
    expect(within(tile()[0]).getByText('макс')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Pseudo' }))
    expect(within(tile()[0]).getByText('[max]')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'English' }))
    expect(within(tile()[0]).getByText('max')).toBeTruthy()
  })

  it('switching the words keeps the tile’s own state (the playlist page stays turned)', () => {
    render(<GallerySection t={t} />)
    fireEvent.click(screen.getByText('Spotify'))
    fireEvent.click(screen.getByText('Playlists'))
    // The page dots: the current one is the wide one (26 px). Their labels are words, so found by position.
    const dots = () => within(tile()[0]).getAllByRole('button').slice(-2)
    const pageNow = () => dots().findIndex((d) => d.style.width === '26px') + 1
    expect(pageNow()).toBe(1)
    fireEvent.click(dots()[1])
    expect(pageNow()).toBe(2)
    for (const mode of ['Русский', 'Pseudo', 'English']) {
      fireEvent.click(screen.getByRole('radio', { name: mode }))
      expect(pageNow(), mode).toBe(2)
    }
  })

  it('a new setting starts the tile over; new words keep its state', () => {
    const counter: Entry = {
      id: 'counter',
      name: 'Counter',
      group: 'Metrics',
      icon: 'tag',
      size: [1, 1],
      fields: [text('label', 'Label', 'a')],
      render: () => <Counter />,
    }
    render(<GallerySection t={t} entries={[counter]} />)
    fireEvent.click(screen.getByRole('button', { name: 'more' }))
    expect(screen.getByText('count 1')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Pseudo' }))
    expect(screen.getByText('count 1')).toBeTruthy()
    act(() => {
      fireEvent.change(screen.getByLabelText('Label'), { target: { value: 'b' } })
    })
    expect(screen.getByText('count 0')).toBeTruthy()
  })

  it('an error shown under one language clears when the language changes', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const picky: Entry = {
      id: 'picky',
      name: 'Picky',
      group: 'Metrics',
      icon: 'tag',
      size: [1, 1],
      fields: [],
      render: () => <Picky />,
    }
    render(<GallerySection t={t} entries={[picky]} />)
    expect(screen.queryByTestId('gallery:error')).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: 'Pseudo' }))
    expect(screen.getByTestId('gallery:error').textContent).toBe('no pseudo here')
    fireEvent.click(screen.getByRole('radio', { name: 'Русский' }))
    expect(screen.queryByTestId('gallery:error')).toBeNull()
    spy.mockRestore()
  })

  it('a tile that throws shows its error in its place; a new setting tries again', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const bad: Entry = {
      id: 'bad',
      name: 'Bad',
      group: 'Metrics',
      icon: 'tag',
      size: [1, 1],
      fields: [text('label', 'Label', 'boom')],
      render: ({ v }) => {
        if (v.label === 'boom') throw new Error('it broke')
        return null
      },
    }
    render(<GallerySection t={t} entries={[bad]} />)
    expect(screen.getByTestId('gallery:error').textContent).toBe('it broke')
    act(() => {
      fireEvent.change(screen.getByLabelText('Label'), { target: { value: 'fine' } })
    })
    expect(screen.queryByTestId('gallery:error')).toBeNull()
    spy.mockRestore()
  })
})
