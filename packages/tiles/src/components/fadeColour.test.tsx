import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Fade } from './DragScroll'

// A scroll edge's fade melts the tile's surface into clear, whatever form the theme gives that colour.

const image = (surface: string) =>
  (render(<Fade surface={surface} edge="start" across={false} size={20} />).container.firstChild as HTMLElement).style
    .backgroundImage

describe('scroll-edge fade', () => {
  it.each([
    ['#112233', 'rgba(17, 34, 51, 0)'],
    ['#123', 'rgba(17, 34, 51, 0)'],
    ['rgb(10, 20, 30)', 'rgba(10, 20, 30, 0)'],
    ['rgba(0, 0, 0, 0.22)', 'rgba(0, 0, 0, 0)'],
  ])('%s fades to a clear version of itself', (surface, clear) => {
    expect(image(surface)).toContain(clear)
  })
})
