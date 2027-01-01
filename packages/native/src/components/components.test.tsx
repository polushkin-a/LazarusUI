import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AccessibilityInfo, Animated, Platform } from 'react-native'
import { describe, expect, it, vi } from 'vitest'
import { getTheme, registerIcons } from '@unspoken/vessel-ui-core'
import { UI_ICONS } from '@unspoken/vessel-ui-core/internal'
import { Guides, Scrim, Wiggle } from '../grid/editMode'
import { PageDots } from '../grid/PageDots'
import { Icon } from '../icons/Icon'
import { VesselProvider, useVesselTheme, useOptionalTheme } from '../theme/VesselProvider'
import { injectWebStyles } from '../webStyles'
import { Tile, TileStateContext, useTileSurface } from './Tile'
import {
  DropGhost,
  EditOutline,
  FocusRing,
  LockBadge,
  liftStyle,
  PressVeil,
  RemoveBadge,
  ResizeArrow,
  ResizePad,
  RotateBadge,
  SelectedRing,
  SizeChip,
} from './TileChrome'
import { UndoBar } from './UndoBar'

const t = getTheme('palenight', 'dark')
/** A theme colour the way react-native-web writes it. */
const paint = (c: string) => `rgba(${[1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)).join(', ')}, 1.00)`

describe('Tile', () => {
  it('a pressable tile is a named button; a plain one is not', () => {
    const onPress = vi.fn()
    render(
      <>
        <Tile t={t} onPress={onPress} label="Clock">
          <span>12:00</span>
        </Tile>
        <Tile t={t}>
          <span>plain</span>
        </Tile>
      </>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Clock' }))
    expect(onPress).toHaveBeenCalled()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('has the surface of the theme, pressable or not; a style of yours comes after it', () => {
    const at = (tile: ReactNode) => {
      const { container, unmount } = render(tile)
      const s = getComputedStyle(container.firstElementChild as HTMLElement)
      const got = [s.borderTopLeftRadius, s.overflow || s.overflowX, s.backgroundColor]
      unmount()
      return got
    }
    const plain = at(<Tile t={t}>{null}</Tile>)
    expect(plain.slice(0, 2)).toEqual(['24px', 'hidden'])
    expect(at(<Tile t={{ ...t, s1: 'rgb(1, 2, 3)' }}>{null}</Tile>)[2]).toBe('rgba(1, 2, 3, 1.00)')
    const pressable = (style?: { borderRadius: number }) =>
      at(
        <Tile t={t} label="x" onPress={() => {}} style={style}>
          {null}
        </Tile>,
      )
    expect(pressable()).toEqual(plain)
    expect(pressable({ borderRadius: 8 })[0]).toBe('8px')
  })

  it('a crit tint rings it (pulsing, steady or not at all); hover lifts the surface', () => {
    for (const ring of ['pulse', 'static', 'none'] as const) {
      const { container, unmount } = render(
        <TileStateContext.Provider value={{ ring, hover: true }}>
          <Tile t={t} tint={t.critC}>
            <span>hot</span>
          </Tile>
          <Tile t={t} tint={t.critC} alert={false}>
            <span>liked</span>
          </Tile>
          <Tile t={t}>
            <span>plain</span>
          </Tile>
        </TileStateContext.Provider>,
      )
      const tiles = [...container.children].map((e) => getComputedStyle(e))
      expect(tiles.map((s) => !!s.boxShadow && s.boxShadow !== 'none')).toEqual([ring !== 'none', false, false])
      expect(tiles.map((s) => s.backgroundColor)).toEqual([t.critC, t.critC, t.s2].map(paint))
      unmount()
    }
    const { container } = render(<Tile t={t}>{null}</Tile>)
    expect(getComputedStyle(container.firstElementChild as Element).backgroundColor).toBe(paint(t.s1))
  })

  it('the ring is 2.5px and fades: a keyframe on the web, a loop on a phone; still, it is a double ring', async () => {
    const hot = (ring: 'pulse' | 'static') =>
      render(
        <TileStateContext.Provider value={{ ring }}>
          <Tile t={t} tint={t.critC}>
            <span data-testid="hot">hot</span>
          </Tile>
        </TileStateContext.Provider>,
      )
    const box = () => (screen.getByTestId('hot').parentElement as HTMLElement).style
    const loop = vi.spyOn(Animated, 'loop')
    let tile = hot('pulse')
    expect(box().boxShadow).toMatch(/^0 0 0 2\.5px [^,]*(\([^)]*\))?$/)
    expect(tile.container.innerHTML).toContain('vslAlert 1.2s ease-in-out infinite')
    tile.unmount()
    tile = hot('static')
    expect(tile.container.innerHTML).not.toContain('vslAlert')
    tile.unmount()
    expect(loop).not.toHaveBeenCalled()

    const still = vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    tile = hot('pulse')
    await waitFor(() => expect(box().boxShadow).toMatch(/0 0 0 2\.5px .*, ?0 0 0 5px /))
    tile.unmount()
    still.mockRestore()

    const os = Platform.OS
    Platform.OS = 'ios'
    try {
      tile = hot('pulse')
      expect(loop).toHaveBeenCalledTimes(1)
      expect(tile.container.innerHTML).not.toContain('vslAlert')
      tile.unmount()
      // a colour that cannot be read cannot fade: the ring stays full, and nothing throws
      tile = render(
        <Tile t={{ ...t, crit: 'oklch(bad)' }} alert>
          <span data-testid="hot">hot</span>
        </Tile>,
      )
      expect(box().boxShadow).toBe('0 0 0 2.5px oklch(bad)')
      tile.unmount()
    } finally {
      Platform.OS = os
      loop.mockRestore()
    }
  })

  it('the surface hook reads the hover state', () => {
    const wrap = ({ children }: { children: ReactNode }) => (
      <TileStateContext.Provider value={{ hover: true }}>{children}</TileStateContext.Provider>
    )
    expect(renderHook(() => useTileSurface(t), { wrapper: wrap }).result.current).toBe(t.s2)
    expect(renderHook(() => useTileSurface(t)).result.current).toBe(t.s1)
  })
})

describe('tile chrome', () => {
  it('draws every piece; the badges are named buttons that call back', () => {
    const onRemove = vi.fn()
    const onRotate = vi.fn()
    const onUndo = vi.fn()
    render(
      <>
        <SelectedRing t={t} />
        <FocusRing t={t} />
        <EditOutline t={t} />
        <PressVeil t={t} />
        <RemoveBadge t={t} onPress={onRemove} />
        <RemoveBadge t={t} hot title="Entfernen" />
        <LockBadge t={t} />
        <RotateBadge t={t} onPress={onRotate} />
        <RotateBadge t={t} disabled onPress={onRotate} title="Drehen" />
        <SizeChip t={t} label="2×1" />
        {(['n', 'e', 's', 'w'] as const).map((edge) => (
          <ResizePad key={edge} t={t} edge={edge} live={edge === 'e'} />
        ))}
        {(['n', 'e', 's', 'w'] as const).map((edge) => (
          <ResizeArrow key={edge} t={t} edge={edge} grow={edge === 's'} />
        ))}
        <DropGhost t={t} width={164} height={74} ok label="2×1" />
        <DropGhost t={t} width={74} height={74} ok={false} label="No room" />
        <UndoBar t={t} label="Tile removed" onUndo={onUndo} />
      </>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Remove tile' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rotate tile' }))
    fireEvent.click(screen.getByRole('button', { name: 'Drehen' }))
    expect(onRemove).toHaveBeenCalled()
    expect(onRotate).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Drehen' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByRole('button', { name: 'Entfernen' })).toBeTruthy()
    expect(screen.getAllByText('2×1')).toHaveLength(2)
    expect(screen.getByText('No room')).toBeTruthy()
    fireEvent.click(screen.getByText('Undo'))
    expect(onUndo).toHaveBeenCalled()
    expect(liftStyle(true)).not.toEqual(liftStyle(false))
  })
})

describe('grid pieces', () => {
  it('page dots: a named button per page, the current one selected', () => {
    const goToPage = vi.fn()
    const { rerender } = render(<PageDots t={t} count={3} page={1} onPageChange={goToPage} />)
    expect(screen.getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe('page')
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    expect(goToPage).toHaveBeenCalledWith(2)
    rerender(
      <PageDots t={t} count={2} page={0} landscape onPageChange={goToPage} labels={{ page: (n) => `Seite ${n}` }} />,
    )
    expect(screen.getByRole('button', { name: 'Seite 1' })).toBeTruthy()
  })

  it('page dots: a row under the grid, stood up beside it in landscape; the long dot is the current page', () => {
    const shape = (landscape: boolean) => {
      const { container, unmount } = render(
        <PageDots t={t} count={2} page={1} landscape={landscape} onPageChange={() => {}} />,
      )
      const pill = container.firstElementChild as HTMLElement
      const dots = screen.getAllByRole('button').map((b) => (b.firstElementChild as HTMLElement).style)
      const got = [getComputedStyle(pill).flexDirection, ...dots.map((d) => `${d.width}×${d.height} ${d.opacity}`)]
      unmount()
      return got
    }
    const [row, dot, long] = shape(false)
    expect([row, dot]).toEqual(['row', '6px×6px 0.5'])
    expect(long).toMatch(/^(?!6px)\d+px×6px 1$/)
    const [column, , tall] = shape(true)
    expect(column).toBe('column')
    expect(tall).toMatch(/^6px×(?!6px)\d+px 1$/)
  })

  it('edit mode: guides, the wiggle (on and off) and the scrim draw', () => {
    const { container } = render(
      <>
        <Guides t={t} cell={74} cols={4} rows={2} gap={6} />
        <Wiggle index={0}>
          <span>a</span>
        </Wiggle>
        <Wiggle index={1} enabled={false}>
          <span>b</span>
        </Wiggle>
        <Scrim />
      </>,
    )
    const all = [...container.children] as HTMLElement[]
    expect(all).toHaveLength(4 * 2 + 2 + 1)
    expect([all[7]?.style.left, all[7]?.style.top, all[7]?.style.width]).toEqual(['240px', '80px', '74px'])
    const tilt = (text: string) => screen.getByText(text).parentElement?.style.transform ?? ''
    expect([tilt('a'), tilt('b')]).toEqual([expect.stringMatching(/^rotate\(/), ''])
    const scrim = getComputedStyle(all.at(-1) as Element)
    expect([scrim.backgroundColor, scrim.pointerEvents]).toEqual(['rgba(8, 9, 15, 0.42)', 'none'])
  })
})

describe('theme, icons, web styles', () => {
  it('VesselProvider gives a palette or a ready theme; outside one the strict hook throws', () => {
    const light = getTheme('palenight', 'light')
    const byPalette = renderHook(() => useVesselTheme(), {
      wrapper: ({ children }) => (
        <VesselProvider palette="palenight" scheme="light">
          {children}
        </VesselProvider>
      ),
    })
    expect(byPalette.result.current.bg).toBe(light.bg)
    const given = renderHook(() => useOptionalTheme(), {
      wrapper: ({ children }) => <VesselProvider theme={t}>{children}</VesselProvider>,
    })
    expect(given.result.current).toBe(t)
    expect(renderHook(() => useOptionalTheme()).result.current).toBeUndefined()
    expect(() => renderHook(() => useVesselTheme())).toThrow(/VesselProvider/)
  })

  it('Icon draws a known glyph, a hyphenated name, a registered one, and falls back for an unknown one', () => {
    registerIcons({ my_glyph: 'M0 0h24v24H0z' })
    const { container } = render(
      <>
        <Icon name="mic" />
        <Icon name="arrow-back" size={16} color="red" />
        <Icon name="my_glyph" />
        <Icon name="no_such_icon" />
      </>,
    )
    const paths = Array.from(container.querySelectorAll('path')).map((p) => p.getAttribute('d'))
    expect(paths).toHaveLength(4)
    expect(paths[2]).toBe('M0 0h24v24H0z')
    expect(paths[3]).toBe(UI_ICONS.extension)
  })

  it('injectWebStyles adds the stylesheet and fonts once, and the theme vars when given', () => {
    // (the fonts link is left out: happy-dom would try to fetch it)
    injectWebStyles(undefined, { fonts: false })
    injectWebStyles(t)
    expect(document.querySelectorAll('#vessel-ui-css')).toHaveLength(1)
    expect(document.documentElement.style.length).toBeGreaterThan(0)
  })
})
