import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SAMPLE_KINDS as KINDS } from '../samples'
import { huePaint, spanPx } from '@lazarus-ui/core'
import { frameTile } from '../engine'
import { getTheme } from '@lazarus-ui/native'
import { SizedTile } from './SizedTile'
import { TileStateContext } from '@lazarus-ui/native'

// The tile-sizing renderer: a frame's nodes drawn in its design box, scaled; tap zones press.

const t = getTheme('palenight', 'dark')
// A key press runs the same press-in / press-out as a finger (react-native-web's PressResponder).
const KEY = { key: 'Enter' }
const at = (w: number, h: number, cell = 52) => ({ width: spanPx(w, cell), height: spanPx(h, cell) })

describe('SizedTile', () => {
  it('draws the texts, scales the design box and rounds by the cell', () => {
    const box = at(2, 2, 74)
    // «Icons outside» keeps the round-12 layout, built in its design box and scaled.
    const f = frameTile(KINDS.slider, box.width, box.height, { cell: 74, iconsOut: true })
    const { container } = render(<SizedTile t={t} box={box} frame={f} />)
    expect(screen.getByText('64')).toBeTruthy()
    expect(screen.getByText('Spotify')).toBeTruthy()
    expect(f.id).toBe('square-l')
    expect(container.innerHTML).toMatch(/scale\(0\.9\d+\)/)
    expect(container.innerHTML).toContain('border-radius: 22px')
  })
  it('a tightly tracked value gets its tracking back as padding, so the clip never shaves its last digit', () => {
    const box = at(2, 2, 74)
    const f = frameTile(KINDS.value, box.width, box.height, { cell: 74 })
    const n = f.nodes.find((x) => x.k === 't' && x.mono && x.ls < 0) as Extract<(typeof f.nodes)[number], { k: 't' }>
    render(<SizedTile t={t} box={box} frame={f} />)
    const el = screen.getByText(n.txt)
    expect(getComputedStyle(el).paddingRight).toBe(`${Math.ceil(-n.ls * n.fs)}px`)
  })
  it('a too-long text scrolls on one line; Scrolling text off ends it in an ellipsis instead', () => {
    const box = at(1, 1)
    const f = frameTile(KINDS.value, box.width, box.height, {
      cell: 52,
      d: { label: 'CPU power / voltage', val: '87', u: 'W' },
    })
    expect(f.nodes[0]).toMatchObject({ mq: true })
    const strip = (c: HTMLElement) => c.querySelector('[style*="width: 10000px"]')
    const on = render(<SizedTile t={t} box={box} frame={f} />)
    expect(strip(on.container)).toBeTruthy()
    on.unmount()
    const off = render(
      <TileStateContext.Provider value={{ marquee: false }}>
        <SizedTile t={t} box={box} frame={f} />
      </TileStateContext.Provider>,
    )
    expect(strip(off.container)).toBeNull()
    expect(screen.getByText('CPU power / voltage')).toBeTruthy()
  })
  it("an item's own hue paints in this theme's tone; a picture icon draws as an image", () => {
    const box = at(1, 3)
    const d = { ...KINDS.slider.d, v: 0.9, hue: 30, src: 'data:image/png;base64,AA' }
    const f = frameTile(KINDS.slider, box.width, box.height, { cell: 52, d })
    const { container } = render(<SizedTile t={t} box={box} frame={f} />)
    const rgb = (hex: string) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, 1.00)`
    const bgs = [...container.querySelectorAll('div')].map((el) => getComputedStyle(el).backgroundColor)
    expect(bgs).toContain(rgb(huePaint(t, 30, 'primary')))
    expect(container.querySelector('img, [style*="background-image"]')).toBeTruthy()
  })
  it('a blocked tile in Edit Mode offers its fixes and reports them; outside Edit Mode it only says so', () => {
    const onFix = vi.fn()
    const box = { width: spanPx(2, 52), height: spanPx(2, 52) }
    const f = frameTile(KINDS.lyrics, box.width, box.height, { cell: 52, scale: 2 })
    expect(f.id).toBe('blocked')
    const plain = render(<SizedTile t={t} box={box} frame={f} />)
    expect(plain.queryByText('Bigger tile')).toBeNull()
    plain.unmount()
    render(
      <TileStateContext.Provider value={{ editing: true, onFix }}>
        <SizedTile t={t} box={box} frame={f} />
      </TileStateContext.Provider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Bigger tile' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bigger cells' }))
    expect(onFix.mock.calls.map((c) => c[0])).toEqual([{ tile: f.need }, { cell: f.minCell }])
  })
  it('a pressed button shrinks and squares off (a bare one dims); a big zone gets a state layer', () => {
    const box = at(4, 4, 74)
    const np = frameTile(KINDS.nowPlaying, box.width, box.height, { cell: 74 })
    const { container } = render(<SizedTile t={t} box={box} frame={np} onTap={vi.fn()} />)
    const next = screen.getByRole('button', { name: 'Next' })
    const shrunk = () => container.innerHTML.match(/scale\(0\.9\)/g)?.length ?? 0
    expect(shrunk()).toBe(0)
    fireEvent.keyDown(next, KEY)
    expect(shrunk()).toBe(2)
    fireEvent.keyUp(next, KEY)
    expect(shrunk()).toBe(0)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Shuffle' }), KEY)
    expect(container.innerHTML).toContain('opacity: 0.55')
    const one = at(1, 1)
    const ring = frameTile(KINDS.nowPlaying, one.width, one.height, { cell: 52 })
    const r = render(<SizedTile t={t} box={one} frame={ring} onTap={vi.fn()} />)
    const play = r.getAllByRole('button').at(-1) as HTMLElement // the whole ring plays
    fireEvent.keyDown(play, KEY)
    expect(play.style.opacity).toBe('0.1')
  })
  it('tap zones call back with their id; paths and gradients draw', () => {
    const onTap = vi.fn()
    const box = at(3, 3)
    const np = frameTile(KINDS.nowPlaying, box.width, box.height, { cell: 52 })
    render(<SizedTile t={t} box={box} frame={np} onTap={onTap} onFader={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onTap).toHaveBeenCalledWith('next')
    const g = frameTile(KINDS.graph, ...([at(2, 2).width, at(2, 2).height] as const), { cell: 52 })
    const { container } = render(<SizedTile t={t} box={at(2, 2)} frame={g} />)
    expect(container.querySelectorAll('path').length).toBeGreaterThan(1)
    const game = frameTile(KINDS.game, at(2, 2).width, at(2, 2).height, { cell: 52 })
    expect(render(<SizedTile t={t} box={at(2, 2)} frame={game} />).container.innerHTML).toContain('linear-gradient')
  })
})
