import { spanPx } from '@lazarus-ui/core'
import { getTheme } from '@lazarus-ui/native'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  type FlowNode,
  frameTile,
  G,
  PLAYLIST_TILE,
  type PlaylistData,
  STEAM_TILE,
  stCells,
  steamVM,
  TILE_TEXT,
  type TileNode,
  withText,
} from '../engine'
import { FlowView } from './FlowView'
import { SizedTile } from './SizedTile'

// A node inside a tap zone reacts to the zone being pressed: it springs down (`sink`), restyles (`prIn`) and shows
// its veil (`pv`). Each tile below lost that once (nothing told the node the zone was pressed); these pin it back.

const t = getTheme('palenight', 'dark')
const KEY = { key: 'Enter' }
const at = (w: number, h: number, cell = 74) => ({ width: spanPx(w, cell), height: spanPx(h, cell) })

const LIST: PlaylistData = {
  items: ['Liked Songs', 'Night drive', 'Gym', 'Lo-fi focus'].map((title, i) => ({ title, id: `${i}` })),
}

/** A cover's drawn layers: the pressed cover's `pv` (a veil with a play button) adds some. */
const veils = (c: HTMLElement) => c.querySelectorAll('div').length

describe('press feedback inside tap zones', () => {
  it('a playlist cover springs down to .92 and shows its veil while pressed', () => {
    const box = at(4, 2)
    const f = frameTile(PLAYLIST_TILE, box.width, box.height, { cell: 74, d: LIST })
    render(<SizedTile t={t} box={box} frame={f} onTap={vi.fn()} />)
    const cover = screen.getByRole('button', { name: 'Liked Songs' })
    const before = veils(cover)
    expect(cover.innerHTML).not.toMatch(/scale\(0\.92\)/)
    fireEvent.keyDown(cover, KEY)
    expect(cover.innerHTML).toMatch(/scale\(0\.92\)/)
    expect(veils(cover)).toBeGreaterThan(before)
    fireEvent.keyUp(cover, KEY)
    expect(cover.innerHTML).not.toMatch(/scale\(0\.92\)/)
    expect(veils(cover)).toBe(before)
  })

  it('a pointer on a playlist cover lights it only after the press delay (a swipe starting there never does)', async () => {
    const box = at(4, 2)
    const f = frameTile(PLAYLIST_TILE, box.width, box.height, { cell: 74, d: LIST })
    render(<SizedTile t={t} box={box} frame={f} onTap={vi.fn()} />)
    const cover = screen.getByRole('button', { name: 'Liked Songs' })
    fireEvent.pointerDown(cover, { pointerType: 'touch', button: 0, buttons: 1, isPrimary: true })
    fireEvent.mouseDown(cover, { button: 0, buttons: 1 })
    // Past react-native-web's own 50 ms, short of the cover's 130.
    await act(() => new Promise((ok) => setTimeout(ok, 90)))
    expect(cover.innerHTML).not.toMatch(/scale\(0\.92\)/)
    await vi.waitFor(() => expect(cover.innerHTML).toMatch(/scale\(0\.92\)/))
    fireEvent.mouseUp(cover, { button: 0 })
  })

  it('"Show my playlists" sinks to .95 and its icon squares off while pressed', () => {
    const box = at(2, 2)
    const f = frameTile(PLAYLIST_TILE, box.width, box.height, { cell: 74, d: { ...LIST, state: 'auth' } })
    render(<SizedTile t={t} box={box} frame={f} onTap={vi.fn()} />)
    const btn = screen.getByRole('button', { name: TILE_TEXT.showPlaylists })
    const radii = () => [...btn.querySelectorAll<HTMLElement>('div')].map((e) => e.style.borderRadius).join()
    const round = radii()
    expect(btn.innerHTML).not.toMatch(/scale\(0\.95\)/)
    fireEvent.keyDown(btn, KEY)
    expect(btn.innerHTML).toMatch(/scale\(0\.95\)/)
    expect(radii()).not.toBe(round)
    fireEvent.keyUp(btn, KEY)
    expect(radii()).toBe(round)
  })

  it("Steam's action pill sinks to .94 and squares off while pressed", () => {
    const [W, H] = [spanPx(4, 74), spanPx(2, 74)]
    const cells = stCells(W, H)
    const game = { id: '1', name: 'Hollow Reach', hours: 214, last: 'Today' }
    const vm = withText(TILE_TEXT, () => steamVM({ view: 'now', game, state: 'idle' }, ...cells, W, H, 0))
    const f = frameTile(STEAM_TILE, W, H, { cell: 74, d: { vm, cells } })
    const hit = findHit(f.nodes, 'tap:act')
    expect(hit).toBeTruthy()
    render(<SizedTile t={t} box={{ width: W, height: H }} frame={f} onTap={vi.fn()} />)
    const pill = screen.getByRole('button', { name: hit as string })
    fireEvent.keyDown(pill, KEY)
    expect(pill.innerHTML).toMatch(/scale\(0\.94\)/)
    expect(pill.innerHTML).toContain('border-radius: 12px')
    fireEvent.keyUp(pill, KEY)
    expect(pill.innerHTML).not.toMatch(/scale\(0\.94\)/)
  })

  it('a spring tap zone tells its nodes it is pressed too', () => {
    const inner = G({ width: 20, height: 20 }, [], { prIn: { borderRadius: 7 } })
    const zone = G({ width: 74, height: 74 }, [inner], { hit: 'tap:x', lbl: 'spring zone', pr: 'spring' })
    render(<FlowView n={zone} paint={(p) => p} onTap={vi.fn()} />)
    const btn = screen.getByRole('button', { name: 'spring zone' })
    expect(btn.innerHTML).not.toContain('border-radius: 7px')
    fireEvent.keyDown(btn, KEY)
    expect(btn.innerHTML).toContain('border-radius: 7px')
  })

  it('a spring tap zone with a press delay waits for it under a pointer too', async () => {
    const inner = G({ width: 20, height: 20 }, [], { prIn: { borderRadius: 7 } })
    const zone = G({ width: 74, height: 74 }, [inner], { hit: 'tap:x', lbl: 'spring zone', pr: 'spring', pd: 130 })
    render(<FlowView n={zone} paint={(p) => p} onTap={vi.fn()} />)
    const btn = screen.getByRole('button', { name: 'spring zone' })
    fireEvent.pointerDown(btn, { pointerType: 'touch', button: 0, buttons: 1, isPrimary: true })
    fireEvent.mouseDown(btn, { button: 0, buttons: 1 })
    await act(() => new Promise((ok) => setTimeout(ok, 90))) // past react-native-web's own 50 ms
    expect(btn.innerHTML).not.toContain('border-radius: 7px')
    await vi.waitFor(() => expect(btn.innerHTML).toContain('border-radius: 7px'))
    fireEvent.mouseUp(btn, { button: 0 })
  })
})

/** The label of the tap zone with this hit id, anywhere in the frame. */
function findHit(nodes: readonly (TileNode | FlowNode)[], hit: string): string | undefined {
  for (const n of nodes) {
    if (n.k !== 'g') continue
    if (n.hit === hit) return n.lbl
    const deep = findHit(n.kids, hit)
    if (deep) return deep
  }
  return undefined
}

describe('FlowView paint', () => {
  it("a top node's colours read the tile's own surface and rows wherever they appear, every time", () => {
    const seen: string[] = []
    const n = G({ width: 74, height: 74, backgroundColor: 'mix(var(--surface), var(--raise), var(--surface))' }, [])
    render(
      <FlowView
        n={n}
        top
        paint={(p) => {
          seen.push(p)
          return p
        }}
      />,
    )
    expect(seen).toContain('mix(var(--s1), var(--s2), var(--s1))')
  })
})
