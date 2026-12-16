import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@lazarus-ui/native'
import { ScenesTile } from './ScenesTile'

// OBS scenes on the sizing engine: a tapped scene is picked by name; the one on air is marked; pages turn here.

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 15, height: h * 74 + (h - 1) * 15 })
const SCENES = ['Starting soon', 'Gameplay', 'Just chatting', 'BRB', 'Webcam full', 'Desktop', 'Ending', 'Intermission']

describe('ScenesTile', () => {
  it('a tap picks that scene; the one on air reads so on roomy plates', () => {
    const onPick = vi.fn()
    render(<ScenesTile t={t} box={box(4, 8)} scenes={SCENES} live="Gameplay" preview="BRB" onPick={onPick} />)
    expect(screen.getByText('● On air')).toBeTruthy()
    expect(screen.getByText('Preview')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^BRB/ }))
    expect(onPick).toHaveBeenCalledWith('BRB')
  })
  it('more scenes than fit page; the dots turn the page', () => {
    const onPick = vi.fn()
    render(<ScenesTile t={t} box={box(2, 1)} scenes={SCENES} onPick={onPick} />)
    const names = () =>
      screen
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label'))
        .filter((n) => n !== 'Next page')
    const first = names()
    expect(first[0]).toBe(SCENES[0]) // a scene is named by its name
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(names()[0]).toBe(SCENES[first.length])
  })
})
