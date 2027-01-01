import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { VesselProvider } from '../theme/VesselProvider'
import { Button, Fab, IconButton } from './buttons'

/** A theme colour the way react-native-web writes it. */
const paint = (c: string) => `rgba(${[1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)).join(', ')}, 1.00)`

// The phone's buttons through react-native-web: a named button that presses once, and never when disabled or busy.
describe('Button', () => {
  it('every variant and size is a named button that calls back on press', () => {
    for (const variant of ['filled', 'tonal', 'outlined', 'text', 'danger'] as const)
      for (const size of ['default', 'medium', 'small'] as const) {
        const onClick = vi.fn()
        const { unmount } = render(
          <Button variant={variant} size={size} icon="add" onClick={onClick}>
            Save
          </Button>,
        )
        fireEvent.click(screen.getByRole('button', { name: /Save/ }))
        expect(onClick).toHaveBeenCalledTimes(1)
        unmount()
      }
  })

  it('disabled or loading: no press, the state is announced', () => {
    const onClick = vi.fn()
    const { rerender } = render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    )
    const b = screen.getByRole('button', { name: /Save/ })
    fireEvent.click(b)
    expect([b.getAttribute('aria-disabled'), b.getAttribute('aria-busy')]).toEqual(['true', 'false'])
    rerender(
      <Button loading block onClick={onClick}>
        Save
      </Button>,
    )
    fireEvent.click(b)
    expect([b.getAttribute('aria-disabled'), b.getAttribute('aria-busy')]).toEqual(['true', 'true'])
    expect(onClick).not.toHaveBeenCalled()
  })

  it('takes the nearest VesselProvider, or an explicit theme', () => {
    const light = getTheme('palenight', 'light')
    const dark = getTheme('palenight', 'dark')
    render(
      <VesselProvider palette="palenight" scheme="dark">
        <Button>A</Button>
        <Button t={light}>B</Button>
      </VesselProvider>,
    )
    const bg = (name: string) => getComputedStyle(screen.getByRole('button', { name })).backgroundColor
    expect(dark.primary).not.toBe(light.primary)
    expect([bg('A'), bg('B')]).toEqual([paint(dark.primary), paint(light.primary)])
  })
})

describe('IconButton and Fab', () => {
  it('are named by their title, press, and say when they are selected', () => {
    const onClick = vi.fn()
    render(
      <>
        <IconButton icon="mic" title="Mute" selected onClick={onClick} />
        <IconButton icon="mic" title="Tonal" tonal onClick={onClick} />
        <IconButton icon="mic" title="Off" disabled onClick={onClick} />
        <Fab title="New tile" onClick={onClick} />
      </>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mute' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tonal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Off' }))
    fireEvent.click(screen.getByRole('button', { name: 'New tile' }))
    expect(onClick).toHaveBeenCalledTimes(3)
    expect(screen.getByRole('button', { name: 'Mute' }).getAttribute('aria-pressed')).toBe('true')
  })
})
