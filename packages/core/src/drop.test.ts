import { describe, expect, it } from 'vitest'
import { resolveAndFit } from './collision'
import {
  type DropContext,
  type DropItem,
  dropNew,
  keepClear,
  maxPerPage,
  maxSize,
  movePage,
  moveStep,
  previewMove,
} from './drop'

const t = (key: string, x: number, y: number, w = 1, h = 1, locked?: boolean): DropItem => ({
  key,
  x,
  y,
  w,
  h,
  ...(locked ? { locked } : {}),
})
const at = (layout: DropItem[], key: string) => {
  const w = layout.find((i) => i.key === key) as DropItem
  return [w.x, w.y, w.w, w.h]
}

describe('collision rules', () => {
  // 4×4 page: a and b side by side on the top row
  const items = [t('a', 0, 0), t('b', 1, 0)]

  it('swaps by default, or pushes the tile in the way aside when swap is off', () => {
    expect(at(previewMove(items, 'a', { x: 1, y: 0 }, 4, 4).layout, 'b')).toEqual([0, 0, 1, 1])
    const noSwap = previewMove(items, 'a', { x: 1, y: 0 }, 4, 4, { swap: false })
    expect(noSwap.valid).toBe(true)
    expect(at(noSwap.layout, 'a')).toEqual([1, 0, 1, 1])
    // b steps aside to a free cell of its own
    expect(at(noSwap.layout, 'b')).not.toEqual([1, 0, 1, 1])
  })

  it('push off: a drop onto a tile is refused unless it swaps', () => {
    expect(previewMove(items, 'a', { x: 1, y: 0 }, 4, 4, { push: false }).valid).toBe(true) // a swap
    const refused = previewMove(items, 'a', { x: 1, y: 0 }, 4, 4, { push: false, swap: false })
    expect(refused).toEqual({ layout: items, valid: false })
    // two tiles in the way never swap
    const wide = [t('a', 0, 1, 2, 1), t('b', 0, 0), t('c', 1, 0)]
    expect(previewMove(wide, 'a', { x: 0, y: 0 }, 4, 4, { push: false }).valid).toBe(false)
    // a free cell is always fine
    expect(previewMove(items, 'a', { x: 3, y: 3 }, 4, 4, { push: false }).valid).toBe(true)
  })

  it('an explicit undefined falls back to the default, like leaving it out', () => {
    const explicit = { swap: undefined, push: undefined, compact: undefined, respectLocked: undefined }
    expect(previewMove(items, 'a', { x: 1, y: 0 }, 4, 4, explicit)).toEqual(
      previewMove(items, 'a', { x: 1, y: 0 }, 4, 4),
    )
  })

  it('compact: never keeps gaps, always packs them, auto only when it saves a page', () => {
    // b sits low on the page; moving a to the bottom-right corner leaves a gap at the top
    const gap = [t('a', 0, 0), t('b', 0, 2)]
    expect(at(previewMove(gap, 'a', { x: 3, y: 3 }, 4, 4).layout, 'b')).toEqual([0, 2, 1, 1])
    expect(at(previewMove(gap, 'a', { x: 3, y: 3 }, 4, 4, { compact: 'never' }).layout, 'b')).toEqual([0, 2, 1, 1])
    expect(at(previewMove(gap, 'a', { x: 3, y: 3 }, 4, 4, { compact: 'always' }).layout, 'b')).toEqual([0, 0, 1, 1])
    expect(resolveAndFit(t('a', 3, 3), { x: 0, y: 0 }, [t('b', 0, 2)], 4, 4, { compact: 'always' })[0].y).toBe(0)
  })

  it('respectLocked off lets a drop shift a locked tile and moves a locked one', () => {
    const locked = [t('a', 0, 0), t('b', 1, 0, 1, 1, true)]
    expect(previewMove(locked, 'a', { x: 1, y: 0 }, 4, 4).valid).toBe(false)
    expect(previewMove(locked, 'a', { x: 1, y: 0 }, 4, 4, { respectLocked: false }).valid).toBe(true)
    expect(previewMove(locked, 'b', { x: 3, y: 3 }, 4, 4, { respectLocked: false }).valid).toBe(true)
  })

  it('takes a new size: a resize goes through the same rules', () => {
    const r = previewMove(items, 'a', { x: 0, y: 0, w: 2, h: 2 }, 4, 4)
    expect(r.valid).toBe(true)
    expect(at(r.layout, 'a')).toEqual([0, 0, 2, 2])
    expect(previewMove(items, 'a', { x: 0, y: 0, w: 3, h: 1 }, 4, 4, { custom: [maxSize(2, 2)] }).valid).toBe(false)
    expect(previewMove(items, 'a', { x: 0, y: 0, w: 1, h: 3 }, 4, 4, { custom: [maxSize(2, 2)] }).valid).toBe(false)
  })

  it('custom rules see the context and refuse with false', () => {
    const seen: unknown[] = []
    const spy = (ctx: DropContext) => {
      seen.push([ctx.moved.key, ctx.from.x, ctx.before.length, ctx.after.length, ctx.cols, ctx.rows])
      return true
    }
    expect(previewMove(items, 'a', { x: 2, y: 0 }, 4, 4, { custom: [spy] }).valid).toBe(true)
    expect(seen).toEqual([['a', 0, 2, 2, 4, 4]])
    expect(previewMove(items, 'a', { x: 2, y: 0 }, 4, 4, { custom: [() => false] })).toEqual({
      layout: items,
      valid: false,
    })
  })

  it('maxPerPage counts the tiles on each page', () => {
    const three = [t('a', 0, 0), t('b', 1, 0), t('c', 0, 4)]
    expect(previewMove(three, 'c', { x: 2, y: 0 }, 4, 4, { custom: [maxPerPage(2)] }).valid).toBe(false)
    expect(previewMove(three, 'c', { x: 2, y: 4 }, 4, 4, { custom: [maxPerPage(2)] }).valid).toBe(true)
    // a page already over the limit keeps its tiles moving, but takes no more
    expect(previewMove(three, 'a', { x: 3, y: 0 }, 4, 4, { custom: [maxPerPage(1)] }).valid).toBe(true)
    expect(previewMove(three, 'c', { x: 3, y: 0 }, 4, 4, { custom: [maxPerPage(1)] }).valid).toBe(false)
  })

  it('keepClear reserves a page-local area on every page', () => {
    const corner = keepClear({ x: 3, y: 3, w: 1, h: 1 })
    expect(previewMove(items, 'a', { x: 3, y: 3 }, 4, 4, { custom: [corner] }).valid).toBe(false)
    expect(previewMove(items, 'a', { x: 3, y: 7 }, 4, 4, { custom: [corner] }).valid).toBe(false)
    expect(previewMove(items, 'a', { x: 2, y: 3 }, 4, 4, { custom: [corner] }).valid).toBe(true)
    // a tile already in the zone doesn't block other drops; it may leave, not come back
    const squatter = [...items, t('z', 3, 3)]
    expect(previewMove(squatter, 'a', { x: 2, y: 3 }, 4, 4, { custom: [corner] }).valid).toBe(true)
    expect(previewMove(squatter, 'z', { x: 3, y: 2 }, 4, 4, { custom: [corner] }).valid).toBe(true)
  })

  it('dropNew follows the rules too', () => {
    expect(dropNew(t('n', 0, 0), items, 4, 4, { push: false, swap: false })).toBeNull()
    expect(dropNew(t('n', 3, 3), items, 4, 4, { custom: [maxPerPage(3)] })?.length).toBe(3)
  })
})

describe('the grid’s edges', () => {
  const items = [t('a', 0, 0), t('b', 1, 0)]
  it('refuses a drop that reaches past them, off a page or between cells', () => {
    for (const to of [
      { x: 10, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: -3 },
      { x: 0.5, y: 0 },
      { x: Number.NaN, y: 0 },
      { x: 3, y: 0, w: 2, h: 1 },
      { x: 0, y: 3, w: 1, h: 2 }, // across two pages
      { x: 0, y: 0, w: 0, h: 1 },
    ])
      expect(previewMove(items, 'a', to, 4, 4)).toEqual({ layout: items, valid: false })
    expect(dropNew(t('n', 9, 0), items, 4, 4)).toBeNull()
  })
  it('takes the last cell of any page', () => {
    expect(previewMove(items, 'a', { x: 3, y: 7 }, 4, 4).valid).toBe(true)
    expect(at(previewMove(items, 'a', { x: 2, y: 2, w: 2, h: 2 }, 4, 4).layout, 'a')).toEqual([2, 2, 2, 2])
  })
})

describe('a locked tile and the re-pack', () => {
  // the locked tile has a gap above it, which packing would pull it into
  const items = [t('a', 0, 0), t('b', 1, 2), t('l', 2, 3, 1, 1, true)]
  it('closes the gaps around it instead of refusing the drop', () => {
    const r = previewMove(items, 'a', { x: 3, y: 3 }, 4, 4, { compact: 'always' })
    expect(r.valid).toBe(true)
    expect(at(r.layout, 'l')).toEqual([2, 3, 1, 1])
    expect(at(r.layout, 'b')).toEqual([0, 0, 1, 1])
    expect(r.layout.map((w) => w.key).sort()).toEqual(['a', 'b', 'l'])
  })
  it('packs it like any other when locked tiles are not respected', () => {
    const r = previewMove(items, 'a', { x: 3, y: 3 }, 4, 4, { compact: 'always', respectLocked: false })
    expect(at(r.layout, 'l')).toEqual([1, 0, 1, 1])
  })
})

describe('moves without a pointer', () => {
  // a 4×4 page: a, then a locked tile in its way, and a full second page
  const items = [t('a', 0, 0), t('l', 1, 0, 1, 1, true), t('big', 0, 4, 4, 4, true)]
  it('moveStep takes the nearest cell that way with room, past a locked tile', () => {
    expect(moveStep(items, 'a', 'right', 4, 4)).toEqual({ x: 2, y: 0, w: 1, h: 1 })
    expect(moveStep(items, 'a', 'down', 4, 4)).toEqual({ x: 0, y: 1, w: 1, h: 1 })
  })
  it('…and nothing at the page’s edge, for a locked tile or an unknown one', () => {
    expect(moveStep(items, 'a', 'left', 4, 4)).toBeNull()
    expect(moveStep(items, 'a', 'up', 4, 4)).toBeNull()
    expect(moveStep([t('a', 0, 3)], 'a', 'down', 4, 4)).toBeNull() // the next page is movePage's
    expect(moveStep(items, 'l', 'right', 4, 4)).toBeNull()
    expect(moveStep(items, 'nope', 'right', 4, 4)).toBeNull()
  })
  it('movePage keeps the place, else takes the nearest with room, up to one fresh page', () => {
    const two = [t('a', 1, 1), t('l', 1, 5, 1, 1, true)]
    expect(movePage(two, 'a', 1, 4, 4)).toEqual({ x: 1, y: 4, w: 1, h: 1 })
    expect(movePage([t('a', 1, 1)], 'a', 1, 4, 4)).toEqual({ x: 1, y: 5, w: 1, h: 1 })
    expect(movePage([t('a', 1, 5)], 'a', -1, 4, 4)).toEqual({ x: 1, y: 1, w: 1, h: 1 })
  })
  it('…and nothing where there is no page or no room', () => {
    expect(movePage(items, 'a', -1, 4, 4)).toBeNull()
    expect(movePage(items, 'a', 1, 4, 4)).toBeNull() // full
    expect(movePage([t('a', 0, 4)], 'a', 1, 4, 4)).toEqual({ x: 0, y: 8, w: 1, h: 1 })
    expect(movePage([t('a', 0, 8), t('b', 0, 0)], 'b', 1, 4, 4)).toEqual({ x: 0, y: 4, w: 1, h: 1 })
    expect(movePage(items, 'nope', 1, 4, 4)).toBeNull()
  })
})
