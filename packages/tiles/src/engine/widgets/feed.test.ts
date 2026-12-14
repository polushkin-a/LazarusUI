import { describe, expect, it } from 'vitest'
import { TILE_TEXT } from '../text'
import { feedNodes } from './feed'

// The feed's header: a long title gives way to the "N new" pill, never the other way round.
describe('feed header', () => {
  const header = (title?: string, unread = 2) => {
    const [root] = feedNodes(163, 163, { title, unread, items: [] }, TILE_TEXT) as unknown as {
      kids: { kids: { k: string; txt?: string; lc?: number; css?: Record<string, unknown>; kids?: unknown[] }[] }[]
    }[]
    return root.kids[0].kids
  }
  it('the title takes one line and shrinks; the pill keeps its width', () => {
    const [, title, pill] = header()
    expect(title).toMatchObject({ k: 'x', txt: TILE_TEXT.feedTitle, lc: 1, css: { flexShrink: 1, minWidth: 0 } })
    expect(pill.css).toMatchObject({ marginLeft: 'auto', flexShrink: 0 })
    expect(pill.kids).toMatchObject([{ txt: TILE_TEXT.feedNew(2) }])
  })
  it('the caller’s title, and no pill with nothing unread', () => {
    const kids = header('Discord', 0)
    expect(kids.map((k) => k.txt ?? k.k)).toEqual(['ic', 'Discord'])
  })
})
