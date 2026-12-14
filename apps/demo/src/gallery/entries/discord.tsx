import { Feed, type FeedItem, MicVolume, VoiceGrid, VoiceMixer, type VoiceUser } from '@lazarus-ui/tiles'
import { ART } from '../../data'
import { bool, type Entry, list, n, num, on, opt, pick, str, text, type Values } from '../schema'

// Discord: the voice grid, the per-member mixer, the mic / output fader and the notification feed. Demo data only.

const NAMES = 'You, Sasha Ptaki, Dmitri, Milo, Nadia Ruiz, Kira, Arto, Rhea, Tomas'

/** The channel's members from the settings: the first is you; who speaks, who is muted, avatars, boosted levels. */
function members(v: Values): VoiceUser[] {
  const names = list(v, 'names').slice(0, n(v, 'count'))
  const speaking = new Set(list(v, 'speaking').map(Number))
  const muted = new Set(list(v, 'muted').map(Number))
  return names.map((name, i) => ({
    id: `m${i}`,
    name,
    self: i === 0,
    speaking: speaking.has(i),
    muted: muted.has(i),
    avatar: on(v, 'avatars') && i % 2 === 1 ? ART : undefined,
    volume: on(v, 'boosted') ? [100, 175, 60, 0, 145, 120, 90, 100, 80][i % 9] : 100,
  }))
}
const roster = [
  text('channel', 'Channel', 'General'),
  bool('inVoice', 'In voice', true),
  text('names', 'Members (comma-separated)', NAMES),
  num('count', 'Members', 5, 0, 9),
  text('speaking', 'Speaking (indexes)', '1'),
  text('muted', 'Muted (indexes)', '3'),
  bool('avatars', 'Avatar images', false),
  bool('boosted', 'Custom levels', false),
  num('step', 'Volume step', 5, 1, 25),
]

/** Feed items, newest first: the settings' authors and lines, minutes to a day before `now`. */
const feed = (v: Values, now = Date.now()): FeedItem[] =>
  list(v, 'authors')
    .slice(0, n(v, 'count'))
    .map((name, i) => ({
      title: `${name} in #${['clips', 'general', 'builds'][i % 3]}`,
      name,
      body: list(v, 'bodies')[i] ?? '',
      icon: on(v, 'avatars') && i % 2 === 0 ? ART : null,
      at: now - [0, 2, 14, 60, 1500][i % 5] * 60_000,
    }))

export const DISCORD: Entry[] = [
  {
    id: 'voiceGrid',
    name: 'Voice grid',
    group: 'Discord',
    icon: 'groups',
    size: [4, 2],
    fields: roster,
    render: ({ t, box, cell, v }) => (
      <VoiceGrid
        t={t}
        box={box}
        cell={cell}
        channel={on(v, 'inVoice') ? str(v, 'channel') : null}
        users={on(v, 'inVoice') ? members(v) : []}
        joinTarget={on(v, 'inVoice') ? null : opt(v, 'channel')}
        step={n(v, 'step')}
      />
    ),
  },
  {
    id: 'voiceMixer',
    name: 'Voice mixer',
    group: 'Discord',
    icon: 'tune',
    size: [4, 3],
    fields: [...roster, bool('iconsOut', 'Glyphs outlined', false)],
    render: ({ t, box, cell, v }) => (
      <VoiceMixer
        t={t}
        box={box}
        cell={cell}
        channel={on(v, 'inVoice') ? str(v, 'channel') : null}
        users={on(v, 'inVoice') ? members(v) : []}
        step={n(v, 'step')}
        iconsOut={on(v, 'iconsOut')}
      />
    ),
  },
  {
    id: 'micVolume',
    name: 'Mic / output volume',
    group: 'Discord',
    icon: 'mic',
    size: [4, 1],
    fields: [
      pick('channel', 'Channel', ['input', 'output']),
      text('name', 'Name (empty: the default)', ''),
      text('icon', 'Glyph (empty: the default)', ''),
      num('volume', 'Volume %', 100, 0, 200),
      num('max', 'Max %', 200, 100, 200, 100),
      bool('muted', 'Muted', false),
      num('step', 'Step', 5, 1, 25),
      bool('iconsOut', 'Glyph outlined', false),
    ],
    render: ({ t, box, cell, v }) => (
      <MicVolume
        t={t}
        box={box}
        cell={cell}
        channel={str(v, 'channel') as 'input'}
        name={opt(v, 'name')}
        icon={opt(v, 'icon')}
        volume={Math.min(n(v, 'volume'), n(v, 'max'))}
        max={n(v, 'max')}
        muted={on(v, 'muted')}
        step={n(v, 'step')}
        iconsOut={on(v, 'iconsOut')}
      />
    ),
  },
  {
    id: 'feed',
    name: 'Notifications',
    group: 'Discord',
    icon: 'notifications',
    size: [2, 2],
    fields: [
      bool('needsAuth', 'Needs authorizing', false),
      text('title', 'Header (empty: the dictionary’s)', ''),
      text('authTitle', 'Authorize line (empty: the dictionary’s)', ''),
      num('count', 'Items', 4, 0, 5),
      text('authors', 'Authors', 'Kira, Dmitri, Sasha, Nadia, Arto'),
      text('bodies', 'Messages', '@you that clutch was unreal, ready for ranked?, scrims at 9, try undervolting, gg'),
      bool('avatars', 'Avatar images', false),
      num('unread', 'Unread', 2, 0, 99),
    ],
    render: ({ t, box, v }) => {
      // One clock for the items and their ages: "now", "2m", "14m", "1h", "1d" whatever the time.
      const now = Date.now()
      return (
        <Feed
          t={t}
          box={box}
          now={now}
          items={feed(v, now)}
          unread={n(v, 'unread')}
          needsAuth={on(v, 'needsAuth')}
          title={opt(v, 'title')}
          authTitle={opt(v, 'authTitle')}
        />
      )
    },
  },
]
