import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTheme } from '@lazarus-ui/native'
import { ButtonTile } from './ButtonTile'
import { ClockWidget } from './ClockWidget'
import { Feed } from './Feed'
import { QueueWidget } from './QueueWidget'
import { VoiceGrid } from './VoiceGrid'
import { TILE_TEXT } from '../../engine'
import { TileTextProvider } from '../text'

// The tiles plugins draw on: a button, the clock, the notifications feed, the queue, the voice channel.

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 16, height: h * 74 + (h - 1) * 16 })
const btn = (name: string | RegExp) => screen.queryByRole('button', { name })
afterEach(() => vi.useRealTimers())

describe('ButtonTile', () => {
  it('a pressable tile is a button named by its text; without onPress it is not', () => {
    const onPress = vi.fn()
    const { rerender } = render(
      <ButtonTile t={t} box={box(1, 1)} data={{ primary: 'Mute', icon: 'mic' }} onPress={onPress} />,
    )
    fireEvent.click(btn(/Mute/) as HTMLElement)
    expect(onPress).toHaveBeenCalledTimes(1)
    rerender(<ButtonTile t={t} box={box(1, 1)} data={{ primary: 'Mute', icon: 'mic' }} />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
  it("the wide row shows the second line; with no data it shows the tile's own name", () => {
    render(<ButtonTile t={t} box={box(2, 1)} data={{ primary: 'Speakers', secondary: 'Output', icon: 'headphones' }} />)
    expect(screen.getByText('Speakers')).toBeTruthy()
    expect(screen.getByText('Output')).toBeTruthy()
    render(<ButtonTile t={t} box={box(1, 1)} displayName="My tile" />)
    expect(screen.getByText('My tile')).toBeTruthy()
  })
  it('round 16 sizes: the second line under a big stack, none on a 1×1; a 1-high 52-cell 2×1 is still a row', () => {
    const d = { primary: 'Go Live', secondary: 'OBS Studio', icon: 'videocam' }
    const { container, rerender } = render(<ButtonTile t={t} box={box(2, 2)} data={d} />)
    expect(container.textContent).toBe('Go LiveOBS Studio')
    rerender(<ButtonTile t={t} box={box(1, 1)} data={d} />)
    expect(container.textContent).toBe('Go Live')
    rerender(<ButtonTile t={t} box={{ width: 110, height: 52 }} data={d} />)
    expect(container.textContent).toBe('Go LiveOBS Studio')
  })
})

describe('ClockWidget', () => {
  it('the time, AM / PM and date (from 100 tall); the analog face draws hands instead of digits', () => {
    const { container, rerender } = render(<ClockWidget t={t} box={box(2, 1)} time="9:41" ampm="PM" date="Thu 1 Oct" />)
    expect(container.textContent).toBe('9:41 PM')
    rerender(<ClockWidget t={t} box={box(2, 2)} time="9:41" ampm="PM" date="Thu 1 Oct" />)
    expect(container.textContent).toBe('9:41 PMThu 1 Oct')
    rerender(<ClockWidget t={t} box={box(2, 2)} time="9:41" analog={{ h: 9, m: 41 }} />)
    expect(container.textContent).toBe('')
  })
})

describe('Feed', () => {
  it('needs permission: the tile says so and its button asks', () => {
    const onPress = vi.fn()
    render(<Feed t={t} box={box(2, 2)} needsAuth authTitle="Enable Discord notifications" onPress={onPress} />)
    expect(screen.getByText('Enable Discord notifications')).toBeTruthy()
    fireEvent.click(btn('Tap to authorize') as HTMLElement)
    expect(onPress).toHaveBeenCalled()
  })
  it('notifications with the "N new" pill', () => {
    const { container } = render(
      <Feed t={t} box={box(2, 2)} items={[{ title: 'Bob (#general)', name: 'Bob', body: 'hi there' }]} unread={1} />,
    )
    expect(container.textContent).toContain('1 new')
    expect(container.textContent).toContain('hi there')
  })
  it('ages count from the given clock, so a pinned one reads the same every day', () => {
    const at = Date.UTC(2026, 0, 1)
    const items = [{ title: 'Bob (#general)', name: 'Bob', body: 'hi there', at }]
    const { container } = render(<Feed t={t} box={box(4, 2)} items={items} now={at + 2 * 3_600_000} />)
    expect(container.textContent).toContain('2h')
    expect(container.textContent).not.toMatch(/\d+d/)
  })
})

describe('QueueWidget', () => {
  const items = [
    { title: 'Next One', artist: 'B' },
    { title: 'Next Two', artist: 'C' },
  ]
  it('the song now, then what is next; a tap on a queued song picks its index', () => {
    vi.useFakeTimers()
    const onPick = vi.fn()
    render(
      <QueueWidget
        t={t}
        box={box(2, 3)}
        now={{ title: 'Now Song', artist: 'A' }}
        items={items}
        playing
        onPick={onPick}
      />,
    )
    expect(screen.getByText('Now Song')).toBeTruthy()
    fireEvent.click(btn(/Next Two/) as HTMLElement)
    act(() => vi.runAllTimers())
    expect(onPick).toHaveBeenCalledWith(1)
  })
  it('"How many" limits the list; with nothing playing it says so', () => {
    const now = { title: 'Now Song', artist: 'A' }
    const { rerender } = render(<QueueWidget t={t} box={box(2, 3)} now={now} items={items} max={1} />)
    expect(screen.queryByText('Next Two')).toBeNull()
    expect(screen.getByText('Next One')).toBeTruthy()
    rerender(<QueueWidget t={t} box={box(2, 3)} items={items} />)
    expect(screen.getByText('Nothing playing')).toBeTruthy()
  })
  it('the footprint is read at the real cell: 2×2 at 52 px is the list, not the next song alone', () => {
    const now = { title: 'Now Song', artist: 'A' }
    render(<QueueWidget t={t} box={{ width: 114, height: 114 }} cell={52} now={now} items={items} />)
    expect(screen.getByText('Up next')).toBeTruthy()
  })
})

describe('VoiceGrid', () => {
  it("your own face is named in the app's words", () => {
    render(
      <TileTextProvider text={{ ...TILE_TEXT, youMark: ' (вы)' }}>
        <VoiceGrid t={t} box={box(4, 2)} channel="Lounge" users={[{ id: 'b', name: 'Me', volume: 100, self: true }]} />
      </TileTextProvider>,
    )
    expect(btn('Me (вы)')).toBeTruthy()
  })
  it('not in a channel: a Join button for the picked one', () => {
    const onJoin = vi.fn()
    render(<VoiceGrid t={t} box={box(4, 2)} channel={null} joinTarget="Lounge" onJoin={onJoin} />)
    expect(screen.getByText('Not in a voice channel')).toBeTruthy()
    fireEvent.click(btn('Join Lounge') as HTMLElement)
    expect(onJoin).toHaveBeenCalled()
  })
  it('in one: a face per person (you marked), who speaks in the header, the count', () => {
    const { container } = render(
      <VoiceGrid
        t={t}
        box={box(4, 2)}
        channel="Lounge"
        users={[
          { id: 'a', name: 'Bob Smith', volume: 100, speaking: true },
          { id: 'b', name: 'Me', volume: 100, self: true },
        ]}
      />,
    )
    expect(btn('Bob Smith')).toBeTruthy()
    expect(btn('Me (you)')).toBeTruthy()
    expect(container.textContent).toContain('Bob is speaking')
    expect(container.textContent).toContain('2')
  })
  it('"you are speaking" only for you: someone named "You" is not you', () => {
    const header = (users: { id: string; name: string; volume: number; speaking?: boolean; self?: boolean }[]) => {
      const r = render(<VoiceGrid t={t} box={box(4, 2)} channel="Lounge" users={users} />)
      const said = r.container.textContent
      r.unmount()
      return said
    }
    expect(header([{ id: 'a', name: 'You Kim', volume: 100, speaking: true }])).toContain('You is speaking')
    expect(header([{ id: 'b', name: 'Me', volume: 100, speaking: true, self: true }])).toContain('You are speaking')
  })
  it('a face opens its volume sheet; the +N chip opens the first one that did not fit', () => {
    const users = Array.from({ length: 30 }, (_, i) => ({ id: `u${i}`, name: `Member ${i}`, volume: 100 }))
    const few = render(<VoiceGrid t={t} box={box(2, 2)} channel="Lounge" users={users.slice(0, 3)} />)
    fireEvent.click(btn('Member 0') as HTMLElement)
    expect(screen.getAllByText('Member 0').length).toBeGreaterThan(0)
    few.unmount()
    // thirty on a 2×2: faces under 40 px aren't buttons; the chip opens the first that didn't fit
    render(<VoiceGrid t={t} box={box(2, 2)} channel="Lounge" users={users} />)
    const more = screen.getByRole('button', { name: /more$/ })
    const n = 30 - Number(more.getAttribute('aria-label')?.split(' ')[0])
    fireEvent.click(more)
    expect(screen.getAllByText(`Member ${n}`).length).toBeGreaterThan(0)
  })
})
