import { act, render } from '@testing-library/react'
import { AccessibilityInfo } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Equalizer } from './motion'

// The "playing" equalizer moves; with Reduce Motion on it holds still, its bars at three different heights.

const bars = (c: HTMLElement) => [...(c.firstChild as HTMLElement).children] as HTMLElement[]

describe('Equalizer', () => {
  afterEach(() => vi.restoreAllMocks())

  it('loops its bars by default', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    const { container } = render(<Equalizer color="red" />)
    await act(async () => {})
    for (const b of bars(container)) expect(b.style.animation).toMatch(/lzEq/)
  })

  it('Reduce Motion: no animation, the bars held at different heights', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    const { container } = render(<Equalizer color="red" />)
    await act(async () => {})
    const b = bars(container)
    for (const x of b) expect(x.style.animation).toBe('')
    expect(new Set(b.map((x) => x.style.transform)).size).toBe(3)
  })
})
