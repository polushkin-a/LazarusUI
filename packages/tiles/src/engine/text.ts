// Every word a tile draws by itself (not the caller's data): one dictionary, English by default. An app passes its
// own (whole or in part) through `TileTextProvider`, or `frameTile`'s `text` option; nothing else in the package
// holds user-facing text. The builders read it with `txt()`, set by `withText` around one synchronous build.
import { MISC_TEXT } from './words/misc'
import { STEAM_TEXT } from './words/steam'
import { WAVE_TEXT } from './words/wave'
import { WEATHER_TEXT } from './words/weather'

/** The words of the bundled tiles. A function builds a phrase around a value. */
export const TILE_TEXT = {
  // the blocked tile (too small for any layout)
  needs: (name: string, need: string) => `${name} needs ${need}`,
  needsOnly: (need: string) => `Needs ${need}`,
  moreRoom: 'more room',
  tooSmall: 'Too small',
  biggerTile: 'Bigger tile',
  biggerCells: 'Bigger cells',
  howToFix: 'Tap to see how to fix it',
  tapToFix: 'Tap to fix',
  // metrics
  noValue: '—',
  max: 'max',
  /** A bar's sub line for a long unit: "12 of 16 GB". */
  barOf: (value: string, total: string) => `${value} of ${total}`,
  barMark90: 'Mark at 90%, no alert',
  barMarkAt: (v: string) => `Mark at ${v}`,
  // actions
  /** An action's name when the user gave it none, by kind. */
  actionKinds: {
    launch: 'Launch',
    folder: 'Folder',
    file: 'File',
    url: 'Link',
    shortcut: 'Shortcut',
    screenshot: 'Screenshot',
    text: 'Text',
    command: 'Command',
    sound: 'Sound',
    multi: 'Multi action',
  },
  /** An action without a target. */
  setUp: 'Set up',
  /** A bare action's name. */
  app: 'App',
  // media
  lyricsLoading: 'Loading lyrics…',
  lyricsNone: 'No lyrics for this track',
  /** What a screen reader calls a player button, by its glyph. */
  feedTitle: 'Notifications',
  feedAuth: 'Enable notifications',
  feedAuthorize: 'Tap to authorize',
  feedEmpty: 'No notifications yet',
  feedNew: (n: number) => `${n} new`,
  /** Ages: "now", "5m", "2h", "3d". */
  agoNow: 'now',
  agoMin: (n: number) => `${n}m`,
  agoHour: (n: number) => `${n}h`,
  agoDay: (n: number) => `${n}d`,

  playing: 'PLAYING',
  paused: 'PAUSED',
  nothingPlaying: 'Nothing playing',
  startSpotify: 'Start Spotify on your PC',
  next: 'NEXT',
  upNextCaps: 'UP NEXT',
  upNext: 'Up next',
  nothingQueued: 'Nothing queued',
  queueEmpty: 'Queue is empty',
  queueEmptySub: 'Add songs in Spotify on your PC',

  noPlaylists: 'No playlists',
  noPlaylistsYet: 'No playlists yet',
  noPlaylistsSub: 'Make one in Spotify and it shows up here',
  showPlaylists: 'Show my playlists',
  allowShort: 'Allow',
  tapToAllow: 'Tap to allow',
  djMark: 'DJ',
  pageN: (n: number) => `Page ${n}`,
  /** A pager's zone, for a screen reader. */
  nextPage: 'Next page',
  /** A volume fader, for a screen reader. */
  volume: 'Volume',
  /** Where a track is, for a screen reader: "1:23 of 3:45". */
  timeOf: (pos: string, len: string) => `${pos} of ${len}`,

  muteMic: 'Mute mic',
  mute: 'Mute',
  unmuteMix: 'Unmute mix',
  lockGain: 'Lock gain',
  details: 'Details',
  tapToUnmute: ' · tap to unmute',

  ctrl: {
    skip_previous: 'Previous',
    skip_next: 'Next',
    play_arrow: 'Play',
    pause: 'Pause',
    shuffle: 'Shuffle',
    repeat: 'Repeat',
    repeat_one: 'Repeat one',
    favorite: 'Like',
    replay_10: 'Back 10 seconds',
    forward_10: 'Forward 10 seconds',
  },
  ...MISC_TEXT,
  ...WAVE_TEXT,
  ...STEAM_TEXT,
  ...WEATHER_TEXT,
}
export type TileText = typeof TILE_TEXT
/** An app's words: any key; a group (`ctrl`, `status`, `cond`…) in part. */
export type TileTextOver = {
  [K in keyof TileText]?: TileText[K] extends (...a: never[]) => unknown
    ? TileText[K]
    : TileText[K] extends readonly unknown[]
      ? TileText[K]
      : TileText[K] extends object
        ? Partial<TileText[K]>
        : TileText[K]
}

const isGroup = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** `over`'s words over `base` (the defaults): a group merges key by key. */
export function tileText(over?: TileTextOver, base: TileText = TILE_TEXT): TileText {
  if (!over) return base
  const out: Record<string, unknown> = { ...base }
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) continue
    const b = out[k]
    out[k] = isGroup(v) && isGroup(b) ? { ...b, ...v } : v
  }
  return out as TileText
}

let CUR: TileText = TILE_TEXT
/** The words of the build under way (`withText`); the defaults outside one. */
export const txt = (): TileText => CUR
/** Runs one synchronous build with these words as `txt()`. */
export function withText<T>(tx: TileText, build: () => T): T {
  const prev = CUR
  CUR = tx
  try {
    return build()
  } finally {
    CUR = prev
  }
}
