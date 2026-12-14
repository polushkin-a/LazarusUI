// The Weather plugin's tiles: Weather · Hourly · Daily · Forecast. The weather draws on the sizing engine
// (`WeatherWidget`); the board's view-models (weatherTiles, canon "Block - Weather Tiles") draw the states — messages
// and the loading skeleton (`WeatherTile`) — and say what the engine's tile carries (scene, refreshing, stale). A scene
// swaps the text tokens for its fixed white palette (WX_TEXT). The whole tile is one button (tap = refresh) — the grid
// owns the press.
import { gapFor } from '@lazarus-ui/core'
import {
  frameTile,
  KINDS,
  type WxData,
  type WxOpts,
  type WxState,
  type WxVM,
  WX_TEXT,
  wxDaily,
  wxForecast,
  wxHourly,
  wxTileData,
  wxWeather,
  WX_STATE_TILE,
  wxOverlay,
  withText,
} from '../../engine'
import { useTileText } from '../text'
import { type Theme, useTileScale } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'
import { SceneLayer } from './weatherParts'

/** The board's states the engine doesn't draw: a message (set a city, not found, offline) or the loading skeleton. */
export function WeatherTile({ t, box, vm }: { t: Theme; box: WidgetBox; vm: WxVM }) {
  return <SizedTile t={t} box={box} frame={useWidgetFrame(WX_STATE_TILE, box, { vm })} />
}

/** What the Weather plugin puts in a tile's data. */
export interface WeatherTileData {
  view: 'now' | 'hours' | 'days' | 'cast'
  state: WxState
  wx: WxData | null
  units?: 'c' | 'f'
  /** Wind unit (values already in it). */
  wind?: 'kmh' | 'ms' | 'mph' | 'kn'
  scene?: boolean
  cnt?: number
  query?: string
  /** The details the tile shows (feels / hum / wind / rain / rise / set); unset = the size's own. */
  details?: string[]
}

const BUILD = { now: wxWeather, hours: wxHourly, days: wxDaily, cast: wxForecast }

/**
 * A Weather plugin tile. The weather itself draws on the sizing engine (canon rounds 15–16: every footprint; Forecast
 * is the engine's now, which turns into the forecast from 240 × 330). The states stay the board's, from the view-model:
 * the messages (set a city, not found, offline) and the loading skeleton draw the old tile; the scene sits under the
 * engine's nodes (their tokens swapped for its palette), refreshing dims it under a spinner, stale marks it.
 */
export function WeatherWidget({
  t,
  box,
  cell = 74,
  data,
}: {
  t: Theme
  box: WidgetBox
  cell?: number
  data: WeatherTileData
}) {
  const scale = useTileScale()
  const text = useTileText()
  const g = gapFor(cell)
  const cells = (px: number) => Math.max(1, Math.round((px + g) / (cell + g)))
  const b = { w: cells(box.width), h: cells(box.height), width: box.width, height: box.height }
  const o: WxOpts = {
    state: data.state,
    units: data.units,
    wind: data.wind,
    scene: data.scene,
    cnt: data.cnt,
    query: data.query,
    details: data.details,
  }
  const vm = withText(text, () => (BUILD[data.view] ?? wxWeather)(b, data.wx, o))
  if (vm.msg || vm.sk || !data.wx) return <WeatherTile t={t} box={box} vm={vm} />
  const wx = data.wx
  const view = data.view === 'hours' || data.view === 'days' ? data.view : 'now'
  const base = frameTile(KINDS.weather, box.width, box.height, {
    scale,
    text,
    cell,
    d: withText(text, () => wxTileData(wx, view, o)),
  })
  // What lies over the weather (refreshing, stale) joins the engine's nodes.
  const over = withText(text, () =>
    wxOverlay(base.dw, base.dh, vm, data.state === 'stale', vm.scene ? WX_TEXT.s1 : 'var(--surface)'),
  )
  const frame = over.length ? { ...base, nodes: [...base.nodes, ...over] } : base
  // A scene: the sky under the nodes, the text in its fixed white palette, plates a dark veil.
  const tt = vm.scene ? ({ ...t, ...WX_TEXT, s2: WX_TEXT.s1 } as Theme) : t
  const tint = vm.scene ? 'transparent' : ((t as unknown as Record<string, string>)[vm.bg] ?? undefined)
  return (
    <SizedTile t={tt} box={box} frame={frame} tint={tint} under={vm.scene ? <SceneLayer scene={vm.scene} /> : null} />
  )
}
