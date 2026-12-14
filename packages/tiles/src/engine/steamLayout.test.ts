import { describe, expect, it } from 'vitest'
import { artUri, initials, type SteamGame, stCells } from './steamLayout'
import { ringOf, type SteamPerson, type SteamTileData, sessionOf, steamVM } from './steamSocial'

const px = (n: number) => 74 * n + 16 * (n - 1)
const at = (d: SteamTileData, cw: number, ch: number, now = 0) => steamVM(d, cw, ch, px(cw), px(ch), now)

const FULL: SteamGame = {
  id: '1',
  name: 'Ashfall Protocol',
  art: { header: 'h.jpg', capsule: 'c.jpg', hero: 'r.jpg', logo: 'l.png' },
  hours: 214,
  last: 'Today',
  sizeGb: 48.2,
  dl: 64,
}
const BARE: SteamGame = { id: '2', name: 'Kettle Hill' }
const SIZES = [
  [1, 1],
  [2, 1],
  [4, 1],
  [1, 2],
  [2, 2],
  [4, 2],
  [2, 3],
  [4, 3],
  [2, 4],
  [3, 4],
  [4, 4],
] as const
const each = (d: SteamTileData) => SIZES.map(([w, h]) => at(d, w, h))

const people: SteamPerson[] = [
  { id: 'a', name: 'Mika', status: 'ingame', game: 'Ashfall Protocol', gameArt: 'g.jpg' },
  { id: 'b', name: 'Yuki', status: 'online', avatar: 'y.jpg' },
  { id: 'c', name: 'Petro', status: 'away' },
  { id: 'd', name: 'Ines', status: 'busy' },
  { id: 'e', name: 'Kai', status: 'snooze' },
  { id: 'f', name: 'Ren', status: 'offline', ago: '2 h ago' },
  { id: 'g', name: 'Vera', status: 'offline' },
  { id: 'h', name: 'Zed', status: 'invisible' },
]

describe('steam primitives', () => {
  it('initials and art fallbacks', () => {
    expect(initials('Moth and Moon')).toBe('MA')
    expect(initials('Brass: Monarch')).toBe('BM')
    expect(artUri({ ...FULL, art: { header: 'h' } }, 'hero')).toBe('h')
    expect(artUri(BARE, 'capsule')).toBeUndefined()
  })
  it('session timer and rings', () => {
    expect(sessionOf(0, 4324_000)).toBe('1:12:04')
    expect(sessionOf(undefined, 5)).toBe('0:00:00')
    expect(ringOf('offline')).toContain('var(--outline)')
    expect(ringOf('busy', 2, 2)).toBe('0 0 0 2px var(--s1), 0 0 0 4px var(--crit)')
  })
})

describe('steamVM', () => {
  it('game: every size × state draws, with the canon verbs', () => {
    for (const state of ['idle', 'running', 'launching', 'updating', 'notInstalled', 'steamOff'])
      for (const g of [FULL, BARE])
        for (const caption of ['hours', 'last', 'none'] as const)
          for (const v of each({
            view: 'game',
            game: g,
            state,
            caption,
            dl: { pct: 1, speed: '1 MB/s', done: '', total: '', queue: 0 },
          }))
            expect(v.tap).toMatch(/launch|install/)
    expect(at({ view: 'game', game: FULL, state: 'notInstalled' }, 2, 2).tap).toBe('install')
    expect(at({ view: 'game', game: FULL, state: 'running', startedAt: 0 }, 2, 1, 61_000).badge?.text).toBe('01:01')
    expect(at({ view: 'game', game: FULL, state: 'launching' }, 2, 2).veil?.text).toBe('Starting…')
    expect(at({ view: 'game', game: FULL, caption: 'last' }, 2, 2).text?.sub).toBe('Last played today')
    expect(
      at({ view: 'game', game: { ...FULL, art: undefined, last: undefined }, caption: 'last' }, 2, 2).text?.sub,
    ).toBe('Last played ')
    expect(at({ view: 'game', game: BARE, state: 'notInstalled' }, 2, 2).text?.sub).toBe('Not installed · 0 GB')
    expect(at({ view: 'game', game: BARE }, 2, 2).text?.sub).toBe('0 h played')
    expect(at({ view: 'game', game: BARE }, 2, 1).text?.title).toBe('Kettle Hill')
    expect(at({ view: 'game', game: FULL }, 4, 2).text?.logoUri).toBe('l.png')
    expect(at({ view: 'game' }, 2, 2).msg?.title).toBe('Pick a game')
  })

  it('round 15: px thresholds pick the cells; the title always sits under the art', () => {
    expect(stCells(74, 74)).toEqual([1, 1])
    expect(stCells(110, 168)).toEqual([2, 2]) // 2×3 on 52 px cells
    expect(stCells(238, 238)).toEqual([3, 3])
    expect(stCells(320, 656)).toEqual([4, 4])
    const tall = at({ view: 'game', game: FULL }, 2, 4)
    expect(tall.text?.title).toBe('Ashfall Protocol')
    expect(tall.art?.uri).toBe('c.jpg') // a portrait slot takes the capsule
    expect(at({ view: 'game', game: FULL, state: 'updating' }, 2, 4).text?.bar).toBe(64)
    expect(at({ view: 'game', game: FULL }, 2, 2).art?.uri).toBe('h.jpg')
    const f = { id: 'a', name: 'Mika', status: 'ingame' as const, game: 'Ashfall' }
    expect(steamVM({ view: 'friend', friend: f }, 2, 2, 110, 110, 0).art).toBeUndefined() // under 150 tall: no band
    expect(steamVM({ view: 'friend', friend: f }, 2, 2, 156, 156, 0).art?.h).toBe(73)
  })

  it('now playing: running / idle / closed at every size', () => {
    for (const state of ['running', 'idle', 'closed'])
      for (const g of [FULL, BARE])
        for (const ach of [undefined, { n: 18, m: 52 }]) each({ view: 'now', game: g, state, ach })
    expect(at({ view: 'now', game: FULL, state: 'idle' }, 1, 1).tap).toBe('resume')
    expect(at({ view: 'now', game: FULL, state: 'idle' }, 4, 2).text?.act?.label).toBe('Resume')
    expect(at({ view: 'now', game: FULL, state: 'running', ach: { n: 18, m: 52 } }, 4, 3).text?.footR).toBe('18 / 52')
    expect(at({ view: 'now' }, 1, 1).center?.label).toBe('Steam off')
    expect(at({ view: 'now' }, 2, 1).center?.label).toBe('Steam closed')
    expect(at({ view: 'now', game: { ...FULL, last: undefined }, state: 'idle' }, 2, 4).text?.eye).toBe(
      'Last played · ',
    )
  })

  it('tile options: no game while Steam runs, no session timer, a fixed art pick', () => {
    expect(at({ view: 'now', state: 'idle' }, 1, 1).center?.label).toBe('No game')
    expect(at({ view: 'now', state: 'idle' }, 4, 2).center?.label).toBe('Nothing playing')
    expect(
      at({ view: 'game', game: FULL, state: 'running', startedAt: 0, noSession: true }, 2, 1, 61_000).badge?.text,
    ).toBe('')
    for (const art of ['capsule', 'header', 'hero'] as const)
      for (const v of each({ view: 'game', game: FULL, state: 'idle', art })) expect(v.art?.uri).toBeTruthy()
    expect(at({ view: 'game', game: FULL, art: 'hero' }, 1, 1).art?.uri).toBe('r.jpg')
  })

  it('downloads: every state, queue badge, idle message', () => {
    for (const state of ['downloading', 'updating', 'installing', 'paused'])
      for (const queue of [0, 2])
        each({
          view: 'downloads',
          game: FULL,
          state,
          dl: { pct: 40, speed: '18 MB/s', done: '1.4', total: '2.1 GB', queue },
        })
    expect(
      at(
        { view: 'downloads', game: FULL, state: 'paused', dl: { pct: 1, speed: 'x', done: '', total: '', queue: 3 } },
        4,
        2,
      ).badge?.text,
    ).toBe('+3 in queue')
    expect(at({ view: 'downloads' }, 4, 2).msg?.sub).toBeTruthy()
    expect(at({ view: 'downloads' }, 2, 2).msg?.sub).toBeUndefined()
    expect(at({ view: 'downloads', game: FULL, state: 'updating' }, 2, 2).text?.eyeTone).toBe('tertiary')
    // progress only: no speed, no sizes
    const dl = { pct: 40, speed: '18 MB/s', done: '1.4', total: '2.1 GB', queue: 0 }
    const brief = (w: number, h: number) =>
      at({ view: 'downloads', game: FULL, state: 'installing', dl, brief: true }, w, h).text
    expect(brief(4, 2)).toMatchObject({ eye: 'Installing', footL: '40%', footR: '' })
    expect(brief(4, 1)?.footR).toBe('40%')
    expect(brief(2, 2)?.footR).toBe('')
  })

  it('status: cycles, picks, hollow without a key', () => {
    for (const key of [true, false])
      for (const status of ['online', 'away', 'invisible', 'offline'] as const)
        each({ view: 'status', status, key, me: people[1] })
    expect(at({ view: 'status' }, 1, 1).center?.dot?.hollow).toBe(true)
    expect(at({ view: 'status', key: true }, 2, 1).center?.sub).toBe('Tap to change')
    expect(at({ view: 'status', status: 'away' }, 2, 2).opts?.find((o) => o.on)?.hollow).toBe(true)
  })

  it('friends: one, a group, the counter, and their empty states', () => {
    for (const f of people) each({ view: 'friend', friend: f })
    each({ view: 'friend', private: true })
    each({ view: 'friend' })
    each({ view: 'friends', private: true })
    each({ view: 'friends' })
    each({ view: 'friend', friend: { id: 'x', name: 'Nogame', status: 'ingame' } })
    each({ view: 'friends', friends: [{ id: 'x', name: 'Nogame', status: 'ingame' }] })
    each({ view: 'friends', friends: people })
    each({ view: 'friends', friends: people.slice(0, 3) })
    each({ view: 'friends', friends: people.map((p) => ({ ...p, status: 'offline' as const })) })
    each({ view: 'online', friends: people })
    each({ view: 'online' })
    // Everyone, scrolling; each face / row is its own button (the tile isn't), carrying the friend's id.
    const faces = at({ view: 'friends', friends: people }, 4, 2)
    expect(faces.faces?.list.map((f) => f.id).sort()).toEqual(people.map((p) => p.id).sort())
    expect(faces.tap).toBeNull()
    const rows = at({ view: 'friends', friends: people }, 2, 4)
    expect(rows.rows?.list).toHaveLength(people.length)
    expect(rows.rows?.scroll).toBe(true)
    expect(rows.tap).toBeNull()
    expect(at({ view: 'friends', friends: [people[5]] }, 2, 2).msg?.title).toBe("Everyone's offline")
    expect(at({ view: 'friends', friends: [people[5]] }, 4, 2).text?.eye).toBe("Everyone's offline")
    expect(at({ view: 'friends', friends: [people[1]] }, 4, 2).text?.eye).toBe('1 online')
    expect(at({ view: 'online', friends: people }, 1, 1).text?.big).toBe('6')
    expect(at({ view: 'online', friends: people, ingameOnly: true }, 1, 1).text).toMatchObject({
      big: '1',
      sub: 'in game',
    })
    expect(at({ view: 'online', friends: people, ingameOnly: true }, 2, 1).text).toMatchObject({
      title: '1 in game',
      sub: '6 online',
    })
  })

  it('achievements and game pulse', () => {
    const ach = {
      n: 18,
      m: 52,
      latest: [
        { name: 'A', rarity: 9 },
        { name: 'B', rarity: 2, icon: 'b.png' },
      ],
      rarest: [
        { name: 'Ghost', rarity: 2.1 },
        { name: 'B', rarity: 9 },
      ],
    }
    each({ view: 'ach', game: FULL, ach })
    each({ view: 'ach', ach: { n: 1, m: 2 } })
    each({ view: 'ach', state: 'none' })
    each({ view: 'ach', state: 'loading' })
    each({ view: 'ach', ach: { n: 0, m: 0 } })
    expect(at({ view: 'ach', game: FULL, ach }, 4, 2).text?.footL).toBe('Rarest · Ghost')
    expect(at({ view: 'ach', game: FULL, ach }, 2, 2).text?.footL).toBe('Rarest')
    // the tall list: latest / up next instead of the rarest
    const tall = (achList?: 'latest' | 'next', a = ach) => at({ view: 'ach', game: FULL, ach: a, achList }, 2, 4)
    expect(tall('latest').rows?.list.map((r) => r.title)).toEqual(['A', 'B'])
    expect(tall('latest').text?.sub).toBe('35% complete · latest first')
    const nx = tall('next', { ...ach, next: [{ name: 'Easy', rarity: 71 }] } as typeof ach)
    expect(nx.rows?.list[0]).toMatchObject({ title: 'Easy', sub: '71% have it' })
    expect(tall('next').rows?.list).toEqual([])
    each({ view: 'pulse', game: FULL, players: '48,213', news: 'Patch', date: '28 Oct' })
    each({ view: 'pulse', game: BARE })
    each({ view: 'pulse' })
    expect(at({ view: 'pulse', game: FULL, players: '1' }, 4, 2).text?.bigUnit).toBe('playing now')
  })

  it('a key-only tile without a key is one setup button', () => {
    for (const [w, h] of SIZES) expect(at({ view: 'friends', needKey: 'Friends need a key' }, w, h).tap).toBe('setup')
    expect(at({ view: 'ach', needKey: 'x' }, 1, 1).center?.label).toBe('Add key')
  })
})
