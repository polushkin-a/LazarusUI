import {
  CoversTile,
  LyricsWidget,
  NowPlayingTile,
  PlaylistGrid,
  type PlaylistItem,
  QueueWidget,
  TransportRow,
  TransportTile,
} from '@lazarus-ui/tiles'
import { KIND_SAMPLES } from '@lazarus-ui/tiles/samples'
import { ART } from '../../data'
import { bool, type Entry, list, n, num, on, opt, pick, str, text, type Values } from '../schema'

// Spotify and the PC's media player: now playing, lyrics, the queue, playlists, covers, transport. Demo data only.

const NP = KIND_SAMPLES.nowPlaying
const LY = KIND_SAMPLES.lyrics
const PLAYLISTS = KIND_SAMPLES.playlists.items.map(([title]) => title).join(', ')
const SONGS = 'Engine Hum — Night Sequence, Rear View — Kiln & Glass, Signal Green — Low Orbit, Nowhere Else, Low Tide'

/** Playlists from the comma-separated titles: Liked Songs / DJ drawn as the special covers, every third with art. */
const playlists = (v: Values): PlaylistItem[] =>
  list(v, 'titles')
    .slice(0, n(v, 'count'))
    .map((title, i) => ({
      id: `p${i}`,
      title,
      ...(title === 'Liked Songs' ? { special: 'liked' as const } : title === 'DJ' ? { special: 'dj' as const } : {}),
      ...(on(v, 'art') && i % 3 === 2 ? { cover: ART } : {}),
    }))
const ASPECT: Record<string, number | undefined> = { square: undefined, capsule: 1.5, header: 0.467 }
const wall = [
  num('count', 'Items', 10, 0, 20),
  text('titles', 'Titles', PLAYLISTS),
  bool('art', 'Some covers', true),
  num('playing', 'Playing (−1: none)', 1, -1, 19),
  bool('mosaic', 'Mosaic', false),
  pick('aspect', 'Cover shape', ['square', 'capsule', 'header']),
]

export const MEDIA: Entry[] = [
  {
    id: 'nowPlaying',
    name: 'Now playing',
    group: 'Spotify',
    icon: 'music_note',
    size: [4, 2],
    fields: [
      pick('source', 'Player', ['Spotify', 'Media']),
      text('title', 'Title', NP.title),
      text('artist', 'Artist', NP.artist),
      text('album', 'Album', NP.album),
      text('player', 'Player name', NP.player),
      bool('cover', 'Cover image', false),
      num('pos', 'Position, s', NP.pos, 0, 3600),
      num('len', 'Length, s', NP.len, 1, 3600),
      bool('playing', 'Playing', true),
      bool('idle', 'Nothing playing', false),
      bool('like', 'Liked', true),
      bool('shuffle', 'Shuffle', false),
      pick('repeat', 'Repeat', ['off', 'all', 'one'], 'all'),
      bool('volume', 'Volume fader', false),
      num('vol', 'Volume %', 60, 0, 100, 1, 'volume'),
      bool('showCover', 'Show cover', true),
      bool('wave', 'Wave (else a line)', true),
      bool('skip10', '±10 s', true),
      bool('seekable', 'Seeking', true),
      bool('showShuffle', 'Shuffle button', true),
      bool('showRepeat', 'Repeat button', true),
      bool('showLike', 'Like button', true),
    ],
    render: ({ t, box, cell, v }) => {
      const sp = str(v, 'source') === 'Spotify'
      return (
        <NowPlayingTile
          t={t}
          box={box}
          cell={cell}
          d={{
            title: str(v, 'title'),
            artist: str(v, 'artist'),
            album: opt(v, 'album'),
            player: opt(v, 'player'),
            art: on(v, 'cover') ? ART : undefined,
            pos: Math.min(n(v, 'pos'), n(v, 'len')),
            len: n(v, 'len'),
            playing: on(v, 'playing'),
            idle: on(v, 'idle'),
            like: sp ? on(v, 'like') : undefined,
            shuffle: sp ? on(v, 'shuffle') : undefined,
            repeat: sp ? (str(v, 'repeat') as 'off') : undefined,
            vol: on(v, 'volume') ? n(v, 'vol') / 100 : undefined,
            showCover: on(v, 'showCover'),
            wave: on(v, 'wave'),
            skip10: sp ? undefined : on(v, 'skip10'),
            seekable: on(v, 'seekable'),
            showShuffle: on(v, 'showShuffle'),
            showRepeat: on(v, 'showRepeat'),
            showLike: on(v, 'showLike'),
          }}
        />
      )
    },
  },
  {
    id: 'lyrics',
    name: 'Lyrics',
    group: 'Spotify',
    icon: 'lyrics',
    size: [4, 3],
    fields: [
      text('track', 'Track', NP.title),
      text('artist', 'Artist', NP.artist),
      text('lines', 'Lines (comma-separated)', LY.lines.join(', ')),
      num('idx', 'Current line', LY.at, 0, 40),
      bool('loading', 'Loading', false),
      bool('art', 'Album art wash', false),
      pick('size', 'Text size', ['m', 's', 'l']),
      pick('align', 'Alignment', ['left', 'center']),
      num('around', 'Focus lines (0: all)', 0, 0, 6),
    ],
    render: ({ t, box, cell, v }) => (
      <LyricsWidget
        t={t}
        box={box}
        cell={cell}
        track={str(v, 'track')}
        artist={str(v, 'artist')}
        lines={list(v, 'lines')}
        idx={n(v, 'idx')}
        loading={on(v, 'loading')}
        art={on(v, 'art') ? ART : undefined}
        size={str(v, 'size') as 'm'}
        align={str(v, 'align') as 'left'}
        around={n(v, 'around') || undefined}
      />
    ),
  },
  {
    id: 'queue',
    name: 'Queue',
    group: 'Spotify',
    icon: 'queue_music',
    size: [2, 3],
    fields: [
      bool('hasNow', 'Something playing', true),
      text('nowTitle', 'Now: title', NP.title, 'hasNow'),
      text('nowArtist', 'Now: artist', NP.artist, 'hasNow'),
      bool('playing', 'Playing', true, 'hasNow'),
      text('songs', 'Queue (title — artist, …)', SONGS),
      num('count', 'Queued songs', 4, 0, 20),
      num('max', 'Show at most', 20, 1, 20),
      bool('covers', 'Cover images', true),
      bool('noCovers', 'Hide small covers', false),
      bool('loading', 'Loading', false),
    ],
    render: ({ t, box, cell, v }) => {
      const songs = list(v, 'songs')
      const items = Array.from({ length: n(v, 'count') }, (_, i) => {
        const [title, artist] = (songs[i % Math.max(1, songs.length)] ?? '').split(' — ')
        return { title, artist, cover: on(v, 'covers') && i % 2 === 0 ? ART : undefined }
      })
      return (
        <QueueWidget
          t={t}
          box={box}
          cell={cell}
          now={
            on(v, 'hasNow')
              ? { title: str(v, 'nowTitle'), artist: str(v, 'nowArtist'), cover: on(v, 'covers') ? ART : undefined }
              : undefined
          }
          playing={on(v, 'playing')}
          items={items}
          max={n(v, 'max')}
          noCovers={on(v, 'noCovers')}
          loading={on(v, 'loading')}
        />
      )
    },
  },
  {
    id: 'playlists',
    name: 'Playlists',
    group: 'Spotify',
    icon: 'library_music',
    size: [4, 2],
    fields: [
      pick('state', 'State', ['ok', 'auth', 'loading', 'empty']),
      ...wall,
      bool('source', 'Source label', false),
      text('sourceLabel', 'Source', 'Favorites', 'source'),
    ],
    render: ({ t, box, v }) => (
      <PlaylistGrid
        t={t}
        box={box}
        items={playlists(v)}
        state={str(v, 'state') as 'ok'}
        mosaic={on(v, 'mosaic')}
        playingId={n(v, 'playing') >= 0 ? `p${n(v, 'playing')}` : undefined}
        aspect={ASPECT[str(v, 'aspect')]}
        source={on(v, 'source') ? { icon: 'favorite', label: str(v, 'sourceLabel') } : undefined}
      />
    ),
  },
  {
    id: 'covers',
    name: 'Covers',
    group: 'Spotify',
    icon: 'grid_view',
    size: [4, 2],
    fields: wall,
    render: ({ t, box, cell, v }) => (
      <CoversTile
        t={t}
        box={box}
        cell={cell}
        items={playlists(v)}
        mosaic={on(v, 'mosaic')}
        playingId={n(v, 'playing') >= 0 ? `p${n(v, 'playing')}` : undefined}
        aspect={ASPECT[str(v, 'aspect')]}
      />
    ),
  },
  {
    id: 'transport',
    name: 'Transport',
    group: 'Spotify',
    icon: 'play_arrow',
    size: [3, 1],
    fields: [
      pick('mode', 'Layout', ['row', 'single button']),
      bool('playing', 'Playing', true),
      bool('canPrev', 'Can go back', true),
      bool('canNext', 'Can go forward', true),
      pick('icon', 'Button', ['play_arrow', 'pause', 'skip_previous', 'skip_next']),
      bool('accent', 'Accent fill', true),
      bool('round', 'Round', false),
    ],
    render: ({ t, box, cell, v }) =>
      str(v, 'mode') === 'row' ? (
        <TransportRow
          t={t}
          box={box}
          cell={cell}
          playing={on(v, 'playing')}
          canPrev={on(v, 'canPrev')}
          canNext={on(v, 'canNext')}
        />
      ) : (
        <TransportTile
          t={t}
          box={box}
          cell={cell}
          icon={str(v, 'icon')}
          accent={on(v, 'accent')}
          round={on(v, 'round')}
        />
      ),
  },
]
