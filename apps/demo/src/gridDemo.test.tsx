import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DASH, type DemoItem } from './data'
import { demoDims, demoRules, GRID_DEFAULTS, newTile, place, useDemoLayout } from './gridDemo'

const tile = (key: string, x: number, y: number): DemoItem => ({
  key,
  x,
  y,
  w: 1,
  h: 1,
  kind: 'action',
  label: key,
  icon: 'add',
})

describe('grid demo settings', () => {
  it('fits the phone: 4×8 at 64 px, turned 8×4, more and smaller cells at 52 px', () => {
    expect(demoDims(GRID_DEFAULTS)).toMatchObject({ cols: 4, rows: 8, gap: 13 })
    expect(demoDims({ ...GRID_DEFAULTS, landscape: true })).toMatchObject({ cols: 8, rows: 4 })
    expect(demoDims({ ...GRID_DEFAULTS, cell: 52 })).toMatchObject({ cols: 5, rows: 10 })
  })

  it('turns the switches into CollisionRules, the custom ones only when on', () => {
    expect(demoRules(GRID_DEFAULTS).custom).toEqual([])
    const all = demoRules({ ...GRID_DEFAULTS, push: false, perPage: 3, clearCorner: true, small: true })
    expect(all.push).toBe(false)
    expect(all.custom).toHaveLength(3)
  })

  it('places a tile back where it was, or in the first free cell the rules allow, or nowhere', () => {
    const items = [tile('a', 0, 0), tile('b', 1, 0)]
    const rules = demoRules(GRID_DEFAULTS)
    // its old spot is free: back there
    expect(place(tile('c', 1, 1), items, 0, 2, 2, rules, true)?.find((w) => w.key === 'c')).toMatchObject({
      x: 1,
      y: 1,
    })
    // a new tile: the first free cell of the page asked for
    expect(place(tile('c', 0, 0), items, 0, 2, 2, rules)?.find((w) => w.key === 'c')).toMatchObject({ x: 0, y: 1 })
    // at most 2 a page: onto the next page
    const two = demoRules({ ...GRID_DEFAULTS, perPage: 2 })
    expect(place(tile('c', 0, 0), items, 0, 2, 2, two)?.find((w) => w.key === 'c')).toMatchObject({ y: 2 })
    // a rule that refuses everything: no room
    expect(place(tile('c', 0, 0), items, 0, 2, 2, { custom: [() => false] })).toBeNull()
  })

  it('numbers new tiles after the ones the layout has', () => {
    expect(newTile(DASH).key).toBe('new1')
    expect(newTile([...DASH, { ...newTile(DASH), key: 'new4' }]).label).toBe('New 5')
  })

  it('re-fits the layout when the grid changes shape, and takes edits', () => {
    const r = renderHook((p: { cols: number; rows: number }) => useDemoLayout(p.cols, p.rows), {
      initialProps: { cols: 4, rows: 8 },
    })
    expect(r.result.current[0]).toHaveLength(DASH.length)
    r.rerender({ cols: 8, rows: 4 })
    expect(r.result.current[0].every((w) => w.x + w.w <= 8 && (w.y % 4) + w.h <= 4)).toBe(true)
    act(() => r.result.current[1]((prev) => prev.slice(1)))
    expect(r.result.current[0]).toHaveLength(DASH.length - 1)
    act(() => r.result.current[1]([]))
    expect(r.result.current[0]).toEqual([])
  })
})
