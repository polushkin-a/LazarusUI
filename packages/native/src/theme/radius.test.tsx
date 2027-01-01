import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { createTheme, getTheme } from '@unspoken/vessel-ui-core'
import { SelectedRing } from '../components/TileChrome'
import { Tile } from '../components/Tile'
import { Card } from '../controls/card'
import { Skeleton } from '../controls/feedback'
import { Button } from '../controls/buttons'
import { useT } from '../controls/base'
import { VesselProvider, type VesselProviderProps } from './VesselProvider'

const corner = (node: ReactNode, props: Partial<VesselProviderProps> = {}) => {
  const r = render(
    <VesselProvider {...({ palette: 'palenight', scheme: 'dark', ...props } as VesselProviderProps)}>
      {node}
    </VesselProvider>,
  )
  const out = getComputedStyle(r.container.firstElementChild as Element).borderTopLeftRadius
  r.unmount()
  return out
}
function Themed({ children }: { children: (t: ReturnType<typeof useT>) => ReactNode }) {
  return children(useT())
}

describe('VesselProvider radiusScale', () => {
  it('multiplies the corners of the controls, the tiles and their rings', () => {
    expect(corner(<Card />)).toBe('22px')
    expect(corner(<Card />, { radiusScale: 0.5 })).toBe('11px')
    expect(corner(<Button>Save</Button>, { radiusScale: 0 })).toBe('0px')
    expect(corner(<Themed>{(t) => <Tile t={t}>{null}</Tile>}</Themed>, { radiusScale: 0.5 })).toBe('12px')
    // the ring lies 3px out, so its corner is 3px more
    expect(corner(<Themed>{(t) => <SelectedRing t={t} />}</Themed>, { radiusScale: 0 })).toBe('3px')
  })

  it('leaves a corner the app set itself', () => {
    expect(corner(<Skeleton radius={20} />, { radiusScale: 0.5 })).toBe('20px')
    expect(corner(<Skeleton />, { radiusScale: 0.5 })).toBe('4px')
    expect(corner(<Card style={{ borderRadius: 6 }} />, { radiusScale: 0.5 })).toBe('6px')
  })

  it('reaches a provider inside, which can set its own; a theme can carry it too', () => {
    const inside = (p: object) => (
      <VesselProvider palette="ink" scheme="light" {...p}>
        <Card />
      </VesselProvider>
    )
    expect(corner(inside({}), { radiusScale: 0.5 })).toBe('11px')
    expect(corner(inside({ radiusScale: 1 }), { radiusScale: 0.5 })).toBe('22px')
    expect(corner(<Card />, { theme: { ...createTheme(), radiusScale: 0 }, palette: undefined } as never)).toBe('0px')
  })

  it('keeps the theme object when there is nothing to scale', () => {
    const theme = getTheme('ink', 'dark')
    let seen: unknown
    corner(
      <Themed>
        {(t) => {
          seen = t
          return <Card />
        }}
      </Themed>,
      { theme, palette: undefined } as never,
    )
    expect(seen).toBe(theme)
  })
})
