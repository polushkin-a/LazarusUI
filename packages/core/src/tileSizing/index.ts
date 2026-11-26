import { ACTION, FRIEND, GAME, PLAYLISTS, SCENES, VOICE } from './collections'
import { MIXER, SLIDER } from './controls'
import { LYRICS, NOW_PLAYING } from './media'
import { BAR, GRAPH, SPEEDO, VALUE } from './metrics'

// The public face of the engine: the kinds, their data types, `frameTile` and the node model for renderers. The
// builders (R / T / fader…) stay inside.
export type { ActionData, FriendData, GameData, Playlist, ScenesData, VoiceData } from './collections'
export { NAMED_COVER } from './collections'
export type { MixerData, SliderData } from './controls'
export { deviceSlider } from './controls'
export { type Frame, type FrameOpts, faderAt, frameTile, pickFor } from './frame'
export type { Ctx, Kind, Layout } from './kind'
export type { LyricsData, NowPlayingData } from './media'
export type { MetricData } from './metrics'
export type { IconNode, Paint, PathNode, RectNode, TextNode, TileNode } from './nodes'
export { fitLabel, fitName, labelled, shortName } from './nodes'
export type { Channel, Member } from './parts'

/** Every kind the design defines, in its order (review, tests). */
export const KINDS = {
  slider: SLIDER,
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
} as const
export type KindId = keyof typeof KINDS
