import { getTheme } from '@lazarus-ui/native'
import { act, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { TileTextProvider } from '../text'
import { WaveFader } from './WaveFader'

// The fader's chip ("52 %", "Centre", "Mic +20", "+39 dB") is drawn while dragging, after the tile's frame was
// built: it must still speak the app's dictionary, not the default one.

// The gesture stand-in keeps the pan's callbacks, so a test can start a drag.
const pan = vi.hoisted(() => ({}) as Record<string, (e: { x: number; y: number }) => void>)
vi.mock('react-native-gesture-handler', () => {
  const chain: object = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'then'
          ? undefined
          : (fn: unknown) => {
              if (typeof fn === 'function') pan[String(key)] = fn as (e: { x: number; y: number }) => void
              return chain
            },
    },
  )
  return { Gesture: { Pan: () => chain }, GestureDetector: ({ children }: { children: ReactNode }) => children }
})

const t = getTheme('palenight', 'dark')
const WORDS = {
  balCentre: 'Центр',
  balMic: (n: number) => `Мик +${n}`,
  pct: (n: number) => `${n} проц.`,
  dbPlus: (n: number) => `+${n} дБ`,
}

type Laid = HTMLElement & { __reactLayoutHandler?: (e: object) => void }
/** Lays the fader out 300 px long (react-native-web's layout handler on its view), then touches it `x` px along. */
const drag = (c: HTMLElement, x: number) => {
  act(() => (c.firstChild as Laid).__reactLayoutHandler?.({ nativeEvent: { layout: { width: 300, height: 64 } } }))
  act(() => pan.onBegin?.({ x, y: 0 }))
}

describe('WaveFader', () => {
  it.each([
    // 300 px long, 1 % steps: 156 px is 52 %, 150 px the balance centre, 120 px 20 to the mic.
    ['a level', { v: 52 }, 156, '52 проц.'],
    ['the balance centre', { bal: 0 }, 150, 'Центр'],
    ['the balance to the mic', { bal: -20 }, 120, 'Мик +20'],
    ['a gain in dB', { v: 52, db: 75 }, 156, '+39 дБ'],
  ])("%s: the chip speaks the app's words", (_, o, x, shown) => {
    const fd = { ...o, dir: 'h' as const, th: 64, step: 1 }
    const { container } = render(
      <TileTextProvider text={WORDS}>
        <WaveFader t={t} fd={fd} onChange={vi.fn()} />
      </TileTextProvider>,
    )
    expect(screen.queryByText(shown)).toBeNull()
    drag(container, x)
    expect(screen.getByText(shown)).toBeTruthy()
  })

  it('without a provider the chip uses the default words', () => {
    const { container } = render(<WaveFader t={t} fd={{ bal: 0, dir: 'h', th: 64, step: 1 }} onChange={vi.fn()} />)
    drag(container, 150)
    expect(screen.getByText('Centre')).toBeTruthy()
  })
})
