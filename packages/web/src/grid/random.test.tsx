// The grid under a hand that does anything in any order: presses, drags over the edges, keys, fingers taken away, while
// the app changes the layout. Whatever happens, what the grid hands to the app is a sound layout, and it never keeps a
// tile in the hand, a ghost or the focus it should have let go of. The orders are random but the same on every run; a
// failure names its seed and the steps up to it.
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, it, vi } from 'vitest'
import { GridCanvas } from './GridCanvas'
import type { GridItem } from './types'

const [CELL, COLS, ROWS] = [80, 4, 3]
const SIZES: [number, number][] = [
  [1, 1],
  [2, 1],
  [1, 2],
  [2, 2],
]
const START: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 1, h: 1 },
  { key: 'b', x: 1, y: 0, w: 2, h: 1 },
  { key: 'c', x: 3, y: 2, w: 1, h: 1, locked: true },
  { key: 'd', x: 0, y: 3, w: 2, h: 2 },
  { key: 'e', x: 2, y: 4, w: 1, h: 1 },
]

/** A small seeded generator (mulberry32). */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
}

const overlap = (a: GridItem, b: GridItem) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
/** What is wrong with a layout, if anything. */
const flaws = (l: GridItem[]) => [
  ...l.filter((w) => w.x < 0 || w.y < 0 || w.x + w.w > COLS).map((w) => `${w.key} is off the grid`),
  ...l.filter((w) => (w.y % ROWS) + w.h > ROWS).map((w) => `${w.key} stands on two pages`),
  ...l.flatMap((a, i) => l.slice(i + 1).flatMap((b) => (overlap(a, b) ? [`${a.key} lies on ${b.key}`] : []))),
]

let items: GridItem[]
let setItems: (n: GridItem[]) => void
let vertical = false
const problems: string[] = []
const drags: unknown[][] = []

function Grid() {
  const [list, set] = useState(START)
  const [selected, setSelected] = useState<string | null>(null)
  items = list
  setItems = set
  return (
    <GridCanvas
      items={list}
      onChange={(next) => {
        problems.push(...flaws(next))
        const keys = (l: GridItem[]) => l.map((w) => w.key).sort()
        if (`${keys(next)}` !== `${keys(items)}`) problems.push(`tiles ${keys(items)} became ${keys(next)}`)
        for (const w of items) {
          const n = next.find((i) => i.key === w.key)
          if (w.locked && n && (n.x !== w.x || n.y !== w.y)) problems.push(`locked ${w.key} was moved`)
        }
        set(next)
      }}
      cell={CELL}
      gap={0}
      cols={COLS}
      rows={ROWS}
      vertical={vertical}
      selectedKey={selected}
      onSelect={setSelected}
      allowedSizes={() => SIZES}
      canRotate={() => true}
      onRemove={(key) => set((l) => l.filter((w) => w.key !== key))}
      onDragActiveChange={(on, key) => {
        drags.push([on, key])
        if (on && !items.some((w) => w.key === key && !w.locked)) problems.push(`${key} was lifted, locked or gone`)
      }}
      renderTile={(w) => w.key}
    />
  )
}

const tiles = () => [...document.querySelectorAll<HTMLElement>('[data-key]')]
const free = (w: number, h: number) => {
  for (let y = 0; y < ROWS * 3; y++)
    for (let x = 0; x < COLS; x++) {
      const box = { key: 'n', x, y, w, h }
      if (!flaws([...items, box]).length) return box
    }
}

const KEYS = [' ', ' ', ' ', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowDown']
const MORE_KEYS = ['PageDown', 'PageUp', 'Home', 'End', 'r', 'Delete', 'Tab', 'x']

function play(seed: number, hand: 'pointer' | 'keys' | 'both') {
  const roll = dice(seed)
  const pick = <T,>(l: readonly T[]) => l[Math.floor(roll() * l.length)] as T
  const spot = () => ({ clientX: roll() * 460 - 70, clientY: roll() * 380 - 70, pointerId: 1 })
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
  let added = 0
  const steps: Record<string, () => string> = {
    press: () => {
      const el = tiles().length ? pick(tiles()) : undefined
      const pointerType = pick(['mouse', 'mouse', 'touch'])
      if (el) fireEvent.pointerDown(el, { button: 0, ...spot(), pointerType })
      return `press ${el?.dataset.key} by ${pointerType}`
    },
    move: () => {
      const to = spot()
      act(() => void fireEvent.pointerMove(window, to))
      return `move ${Math.round(to.clientX)},${Math.round(to.clientY)}`
    },
    wait: () => {
      const ms = pick([20, 200, 400, 600, 900])
      wait(ms)
      return `wait ${ms}`
    },
    up: () => {
      act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
      return 'up'
    },
    cancel: () => {
      act(() => void fireEvent.pointerCancel(window, { pointerId: 1 }))
      return 'cancel'
    },
    key: () => {
      const k = pick(roll() < 0.6 ? KEYS : MORE_KEYS)
      const shiftKey = roll() < 0.2
      act(() => void fireEvent.keyDown(document.activeElement as Element, { key: k, shiftKey }))
      wait(20)
      return `key ${shiftKey ? 'Shift+' : ''}${k}`
    },
    data: () => {
      const w = items.length ? pick(items) : undefined
      const what = pick(['same', 'lock', 'remove', 'add', 'move'])
      const spare = free(1, 1)
      let next = items.map((i) => ({ ...i }))
      if (what === 'lock') next = next.map((i) => (i.key === w?.key ? { ...i, locked: !i.locked } : i))
      if (what === 'remove') next = next.filter((i) => i.key !== w?.key)
      if (what === 'add' && spare) next.push({ ...spare, key: `n${added++}` })
      if (what === 'move' && spare)
        next = next.map((i) => (i.key === w?.key ? { ...i, x: spare.x, y: spare.y, w: 1, h: 1 } : i))
      act(() => setItems(next))
      return `data: ${what} ${w?.key}`
    },
  }
  const by = { pointer: ['press', 'press', 'move', 'move', 'move', 'wait', 'wait', 'up', 'cancel'], keys: ['key'] }
  const kinds = hand === 'both' ? [...by.pointer, ...Array(6).fill('key'), 'data', 'data'] : [...by[hand]]
  if (hand === 'pointer') kinds.push('data')

  vertical = seed % 2 === 1
  problems.length = drags.length = 0
  render(<Grid />)
  if (hand !== 'pointer') act(() => tiles()[0]?.focus())
  const said: string[] = []
  const check = () => {
    if (new Set(tiles().map((t) => t.dataset.key)).size !== tiles().length) problems.push('a tile is drawn twice')
    const inHand = drags.filter(([on]) => on).length - drags.filter(([on]) => !on).length
    if (inHand !== 0 && inHand !== 1) problems.push(`${inHand} tiles in the hand`)
    if (!inHand && document.querySelector('.vsl-grid-drag, .vsl-grid-canvas__ghost')) problems.push('a ghost is left')
    const stops = tiles().filter((t) => t.tabIndex === 0)
    if (!inHand && !document.querySelector('[data-held]') && stops.length !== Math.min(1, tiles().length))
      problems.push(`${stops.length} tab stops`)
    if (hand === 'keys' && tiles().length && !(document.activeElement as HTMLElement).dataset.key)
      problems.push(`the focus is on ${document.activeElement?.tagName}`)
    if (problems.length) throw new Error(`seed ${seed}, ${hand}: ${problems.join('; ')}\n  ${said.join('\n  ')}`)
  }
  check()
  for (let i = 0; i < 60; i++) {
    said.push((steps[pick(kinds)] as () => string)())
    check()
  }
  // The hand lets go, and the grid shows the layout as it is.
  act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
  act(() => void fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' }))
  wait(1000)
  check()
  if (document.querySelector('.vsl-grid-drag, [data-held]')) problems.push('a tile is still in the hand')
  for (const t of tiles()) {
    const w = items.find((i) => i.key === t.dataset.key)
    const [x, y] = ['--_x', '--_y'].map((v) => Number.parseFloat(t.style.getPropertyValue(v)))
    if (!w || x !== w.x * CELL || y !== (w.y % ROWS) * CELL) problems.push(`${t.dataset.key} is drawn at ${x},${y}`)
  }
  said.push('all let go')
  check()
  cleanup()
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, COLS * CELL, ROWS * CELL))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const RUNS = Number(process.env.GRID_RUNS ?? 40)
it.each(['pointer', 'keys', 'both'] as const)(
  'any order of steps, by %s',
  (hand) => {
    for (let seed = 1; seed <= RUNS; seed++) play(seed, hand)
  },
  120_000,
)
