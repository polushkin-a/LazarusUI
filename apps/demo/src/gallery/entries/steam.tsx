import { type SteamPerson, type SteamStatus, SteamWidget } from '@lazarus-ui/tiles'
import { KIND_SAMPLES } from '@lazarus-ui/tiles/samples'
import { ART } from '../../data'
import { bool, type Entry, list, n, num, on, pick, str, text, type Values } from '../schema'

// Steam: one tile, nine views (a game, what's running, downloads, your status, a friend, friends, who's online,
// achievements, a game's pulse). Demo data only.

const VIEWS = ['game', 'now', 'downloads', 'status', 'friend', 'friends', 'online', 'ach', 'pulse'] as const
/** Every view's states (a game's, what's running, a download's, the achievements' loading / none). */
const STATES = [
  'idle',
  'running',
  'launching',
  'updating',
  'notInstalled',
  'steamOff',
  'closed',
  'downloading',
  'installing',
  'paused',
  'loading',
  'none',
] as const
const STATUSES = ['online', 'ingame', 'away', 'busy', 'snooze', 'invisible', 'offline'] as const

/** Friends from the settings: name, status and (in game) the game, cycling through the statuses. */
function friends(v: Values): SteamPerson[] {
  return list(v, 'friends')
    .slice(0, n(v, 'count'))
    .map((name, i) => {
      const status = STATUSES[(i + n(v, 'shift')) % STATUSES.length]
      return {
        id: `f${i}`,
        name,
        status,
        avatar: on(v, 'avatars') && i % 2 === 1 ? ART : undefined,
        game: status === 'ingame' ? str(v, 'game') : undefined,
        gameArt: status === 'ingame' && on(v, 'art') ? ART : undefined,
        ago: status === 'offline' ? str(v, 'ago') : undefined,
      }
    })
}

export const STEAM: Entry[] = [
  {
    id: 'steam',
    name: 'Steam',
    group: 'Steam',
    icon: 'sports_esports',
    size: [2, 2],
    fields: [
      pick('view', 'View', VIEWS),
      pick('state', 'State', STATES),
      bool('needKey', 'Needs a Web API key', false),
      bool('private', 'Private friends list', false),
      text('game', 'Game', KIND_SAMPLES.game.name),
      bool('art', 'Game art', true),
      pick('artPick', 'Art', ['by footprint', 'capsule', 'header', 'hero']),
      num('hours', 'Hours played', 214, 0, 9999),
      text('last', 'Last played', 'Today'),
      pick('caption', 'Caption', ['hours', 'last', 'none']),
      bool('session', 'Session timer', true),
      num('achN', 'Achievements got', 18, 0, 500),
      num('achM', 'Achievements total', 52, 0, 500),
      pick('achList', 'Achievement list', ['latest', 'rare', 'next']),
      num('dl', 'Download %', 40, 0, 100),
      text('speed', 'Speed', '18 MB/s'),
      text('done', 'Done', '1.4'),
      text('total', 'Total', '2.1 GB'),
      num('queue', 'In queue', 2, 0, 20),
      bool('brief', 'Percentage only', false),
      pick('status', 'Your status', STATUSES),
      text('friends', 'Friends', 'Mika, Yuki, Petro, Ines, Kai, Ren, Sol, Ari'),
      num('count', 'Friends shown', 6, 0, 8),
      num('shift', 'Status offset', 1, 0, 6),
      bool('avatars', 'Avatar images', false),
      text('ago', 'Offline since', '2 h ago'),
      bool('ingameOnly', 'Count in game only', false),
      text('players', 'Players now', '41 203'),
      text('news', 'News', 'Patch 1.4 is live'),
      text('date', 'News date', '3 Oct'),
    ],
    render: ({ t, box, v }) => {
      const people = friends(v)
      const ach = [
        { name: 'First Blood', rarity: 61, icon: on(v, 'art') ? ART : undefined },
        { name: 'Untouchable', rarity: 0.4 },
        { name: 'Collector', rarity: 12.5 },
      ]
      const st = str(v, 'artPick')
      return (
        <SteamWidget
          t={t}
          box={box}
          data={{
            view: str(v, 'view') as 'game',
            state: str(v, 'state'),
            needKey: on(v, 'needKey') ? 'Steam' : undefined,
            private: on(v, 'private'),
            game: {
              id: 'g',
              name: str(v, 'game'),
              art: on(v, 'art') ? { header: ART, capsule: ART, hero: ART } : undefined,
              hours: n(v, 'hours'),
              last: str(v, 'last'),
              sizeGb: 48.2,
              dl: n(v, 'dl'),
            },
            art: st === 'by footprint' ? undefined : (st as 'capsule'),
            caption: str(v, 'caption') as 'hours',
            startedAt: on(v, 'session') ? Date.now() - 83 * 60_000 : undefined,
            noSession: !on(v, 'session'),
            ach: { n: n(v, 'achN'), m: n(v, 'achM'), latest: ach, rarest: [...ach].reverse(), next: ach },
            achList: str(v, 'achList') as 'latest',
            dl: {
              pct: n(v, 'dl'),
              speed: str(v, 'speed'),
              done: str(v, 'done'),
              total: str(v, 'total'),
              queue: n(v, 'queue'),
            },
            brief: on(v, 'brief'),
            status: str(v, 'status') as SteamStatus,
            me: { id: 'me', name: 'You', status: str(v, 'status') as SteamStatus },
            friend: people[0],
            friends: people,
            ingameOnly: on(v, 'ingameOnly'),
            players: str(v, 'players'),
            news: str(v, 'news'),
            date: str(v, 'date'),
          }}
        />
      )
    },
  },
]
