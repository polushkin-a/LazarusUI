// Every word a tile draws by itself (not the caller's data): one dictionary, English by default. An app passes its
// own (whole or in part) through `TileTextProvider`, or `frameTile`'s `text` option; nothing else in the package
// holds user-facing text.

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
}
export type TileText = typeof TILE_TEXT

/** The dictionary with an app's words over the defaults. */
export const tileText = (over?: Partial<TileText>): TileText => (over ? { ...TILE_TEXT, ...over } : TILE_TEXT)
