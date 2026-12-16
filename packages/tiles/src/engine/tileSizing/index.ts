import { CLOCK, NET } from './clockNet'
import { PLAYLISTS, SCENES, VOICE } from './collections'
import { MIXER, SLIDER } from './controls'
import { LYRICS, NOW_PLAYING } from './media'
import { BAR, GRAPH, VALUE } from './metrics'
import { MIC } from './mic'
import { ACTION, FRIEND, GAME } from './people'
import { SPEEDO } from './speedo'
import { WEATHER } from './wxReal'

// The public face of the engine: the kinds, their data types, `frameTile` and the node model for renderers. The
// builders (R / T / fader…) stay inside.
export type { ClockData, NetData } from './clockNet'
export type { CoverMark, CoversData, Playlist, ScenesData } from './collections'
export type { VoiceData } from './voiceReal'
export type { MixerData, SliderData, SliderSource } from './controls'
export { deviceSlider } from './controls'
export type { Channel } from './fader'
export { type Frame, type FrameOpts, faderAt, frameTile, kindSizes, minCellFor, pickFor } from './frame'
export type { Ctx, Kind, Layout } from './kind'
export type { LyricsData, NowPlayingData } from './media'
export type { MetricData } from './metrics'
export type { MicData } from './mic'
export type { IconNode, Paint, PathNode, RectNode, TextNode, TileNode } from './nodes'
export { fitLab, fitName, shortName } from './nodes'
export { fT } from './npReal'
export * from './flow'
export type { Member } from './parts'
export type { ActionData, FriendData, GameData } from './people'
export { type WeatherData, type WxDayRow, type WxHourRow, wxTileData } from './wxParts'

/** Every kind the design defines, in its order (review, tests). */
export const KINDS = {
  slider: SLIDER,
  mic: MIC,
  mixer: MIXER,
  value: VALUE,
  graph: GRAPH,
  bar: BAR,
  speedo: SPEEDO,
  scenes: SCENES,
  playlists: PLAYLISTS,
  voice: VOICE,
  friend: FRIEND,
  game: GAME,
  action: ACTION,
  nowPlaying: NOW_PLAYING,
  lyrics: LYRICS,
  weather: WEATHER,
  clock: CLOCK,
  net: NET,
} as const
export type KindId = keyof typeof KINDS
