import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { SteamTileData } from '../../engine'
import { spanPx } from '@lazarus-ui/core'
import { getTheme } from '@lazarus-ui/native'
import { SteamWidget } from './SteamTile'
import { type WaveTileData, WaveWidget } from './WaveTile'
import { type WeatherTileData, WeatherWidget } from './WeatherTile'

// The app tiles drawn from a plugin's data (the layout itself is core's, tested there): what reaches the screen and
// what a press sends back — Weather, Steam, Wave Link.

const t = getTheme('palenight', 'dark')
const box = (w: number, h: number) => ({ width: w * 74 + (w - 1) * 16, height: h * 74 + (h - 1) * 16 })
const text = (el: React.ReactElement) => render(el).container.textContent
const btn = (name: string | RegExp) => screen.queryByRole('button', { name })

describe('WeatherWidget', () => {
  const wx = {
    place: 'Berlin',
    cc: 'DE',
    upd: '11:00',
    now: { t: 4, feels: 1, k: 'overcast', hum: 85, wind: 7, prec: 0 },
    today: { hi: 7, lo: 2, rain: 0, rise: '07:15', set: '16:24' },
    hours: [
      [12, 4, 'overcast', 0, false],
      [13, 5, 'rain', 60, false],
    ],
    days: [
      ['Today', 'rain', 7, 2, 60],
      ['Mon', 'fog', 5, 0, 10],
    ],
    night: false,
  } as WeatherTileData['wx']
  const W = (d: Partial<WeatherTileData>, w = 2, h = 2) => (
    <WeatherWidget t={t} box={box(w, h)} data={{ view: 'now', state: 'ok', wx, units: 'c', ...d } as WeatherTileData} />
  )
  it("now (on the sizing engine): the temperature, condition, today's range, the details and the place", () => {
    expect(text(W({}))).toBe('4°Overcast7° / 2°Berlin · DE')
  })
  it('the days: the head, then each day with its range', () => {
    expect(text(W({ view: 'days' }))).toBe('Berlin4°Today7° / 2°Mon5° / 0°')
  })
  it('the states over the engine: a scene, refreshing (spinner), stale (the dot small, the note big)', () => {
    expect(text(W({ scene: true }))).toBe('4°Overcast7° / 2°Berlin · DE')
    expect(text(W({ state: 'refreshing' }))).toBe('4°Overcast7° / 2°Berlin · DE')
    expect(text(W({ state: 'stale' }, 1, 1))).toBe('4°')
    expect(text(W({ state: 'stale' }))).toBe('4°Overcast7° / 2°Berlin · DEUpdated 11:00 · couldn’t refresh')
    expect(text(W({ state: 'loading', wx: null }))).toBe('')
  })
  it('no city / not found say what to do', () => {
    expect(text(W({ state: 'nocity', wx: null }))).toBe('Set a cityIn tile settings')
    expect(text(W({ state: 'notfound', wx: null, query: 'Atlantis' }))).toBe(
      'Can’t find “Atlantis”Check the spelling in tile settings',
    )
  })
})

describe('SteamWidget', () => {
  const S = (data: object, onInput = vi.fn(), w = 2, h = 2) => {
    render(<SteamWidget t={t} box={box(w, h)} data={data as SteamTileData} onInput={onInput} />)
    return onInput
  }
  it("a game: its name and hours; a tap is the plugin's plain tap", () => {
    const onInput = S({
      view: 'game',
      game: { id: '440', name: 'Team Fortress 2', hours: 410, last: 'Today' },
      state: 'idle',
    })
    const b = btn(/Team Fortress 2/) as HTMLElement
    expect(b.textContent).toContain('410 h played')
    fireEvent.click(b)
    expect(onInput).toHaveBeenCalledTimes(1)
  })
  it('a tile that needs the key says so', () => {
    S({ view: 'friends', needKey: 'Friends need a Web API key' })
    expect(btn(/Add a Web API key/)?.textContent).toContain('Friends need a Web API key')
  })
  it('a friend button is named by the name drawn with the face, even when the face is a picture', () => {
    const friends = ['Ana', 'Bo', 'Cy', 'Di'].map((name, i) => ({
      id: `7656${i}`,
      name,
      avatar: `https://x/${i}.jpg`,
      status: 'online',
    }))
    for (const [w, h] of [
      [2, 2],
      [4, 2],
      [4, 4],
    ] as const) {
      const r = render(
        <SteamWidget t={t} box={box(w, h)} data={{ view: 'friends', friends } as unknown as SteamTileData} />,
      )
      const names = r.getAllByRole('button').map((e) => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim())
      expect(names.length).toBeGreaterThan(0)
      expect(names.filter((n) => !n)).toEqual([])
      r.unmount()
    }
  })
  it('the status tile: your name and the status you set here', () => {
    S({ view: 'status', status: 'online', me: { id: 'me', name: 'Tester', status: 'online' } }, vi.fn(), 2, 1)
    expect(btn(/Online/)?.textContent).toContain('Last set here')
  })
})

describe('WaveWidget', () => {
  const wave = {
    view: 'mic',
    conn: 'ok',
    mixes: [{ id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false }],
    channels: [],
    outputs: [],
    mic: {
      name: 'Wave:XLR',
      wave: true,
      muted: false,
      gain: 62,
      db: 75,
      bal: -20,
      lock: false,
      fx: [{ id: 'clip', name: 'Clipguard', on: true }],
    },
    main: '',
    mix: 'p',
    step: 5,
  }
  it('the Wave mic (drawn by the sizing engine): its gain in dB; mute and lock send their input', () => {
    const onInput = vi.fn()
    const r = render(<WaveWidget t={t} box={box(2, 2)} data={wave as unknown as WaveTileData} onInput={onInput} />)
    expect(r.container.textContent).toContain('47')
    fireEvent.click(btn('Mute mic') as HTMLElement)
    fireEvent.click(btn('Lock gain') as HTMLElement)
    expect(onInput.mock.calls.map((c) => c[0])).toEqual([{ mute: 'mic' }, { lock: true }])
  })
  it('the effect buttons (big tiles) toggle an effect', () => {
    const onInput = vi.fn()
    render(<WaveWidget t={t} box={box(4, 4)} data={wave as unknown as WaveTileData} onInput={onInput} />)
    fireEvent.click(btn('Clipguard') as HTMLElement)
    expect(onInput).toHaveBeenCalledWith({ fx: 'clip' })
  })
  it('the tile reads its footprint at the grid cell it is drawn at, not at a 74 px one', () => {
    const at = (w: number, h: number, cell: number) =>
      text(
        <WaveWidget
          t={t}
          box={{ width: spanPx(w, cell), height: spanPx(h, cell) }}
          cell={cell}
          data={{ view: 'outsw', conn: 'open', outputs: [], mixes: [], channels: [] } as unknown as WaveTileData}
        />,
      )
    // A 1×1 or 2×1 says it short; from 2×2 it names Wave Link (and says what to do, where there is room).
    expect(at(1, 1, 74)).toBe('No outputs')
    expect(at(2, 2, 74)).toContain('No outputs in Wave Link')
    expect(at(2, 2, 40)).toContain('No outputs in Wave Link') // a phone's small cells
    expect(at(1, 1, 120)).toBe('No outputs') // big cells
  })
  it('Wave Link closed: the tile says so', () => {
    expect(
      text(<WaveWidget t={t} box={box(2, 2)} data={{ ...wave, conn: 'closed' } as unknown as WaveTileData} />),
    ).toBe('Wave Link closed')
  })
})
