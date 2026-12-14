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
} from '../../engine'
import { Text, View } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { Tile, useTileScale, useTileSurface } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { Msg } from './spotifyParts'
import { SceneLayer, Skeleton, Spin } from './weatherParts'

const cells = (px: number) => Math.max(1, Math.round((px + 16) / 90))
/** The board's states the engine doesn't draw: a message (set a city, not found, offline) or the loading skeleton. */
export function WeatherTile({ t, box, vm }: { t: Theme; box: WidgetBox; vm: WxVM }) {
  return (
    <Tile t={t} style={box}>
      {vm.msg ? (
        <Msg
          t={t}
          cw={cells(box.width)}
          ch={cells(box.height)}
          icon={vm.msg.glyph}
          title={vm.msg.title}
          sub={vm.msg.sub}
        />
      ) : vm.sk ? (
        <Skeleton sk={vm.sk} bg={t.s2} />
      ) : null}
    </Tile>
  )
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
const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const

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
  const surface = useTileSurface(t)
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
  const vm = (BUILD[data.view] ?? wxWeather)(b, data.wx, o)
  if (vm.msg || vm.sk || !data.wx) return <WeatherTile t={t} box={box} vm={vm} />
  const view = data.view === 'hours' || data.view === 'days' ? data.view : 'now'
  const frame = frameTile(KINDS.weather, box.width, box.height, { scale, cell, d: wxTileData(data.wx, view, o) })
  // A scene: the sky under the nodes, the text in its fixed white palette, plates a dark veil.
  const tt = vm.scene ? ({ ...t, ...WX_TEXT, s2: WX_TEXT.s1 } as Theme) : t
  const tint = vm.scene ? 'transparent' : ((t as unknown as Record<string, string>)[vm.bg] ?? undefined)
  return (
    <SizedTile t={tt} box={box} frame={frame} tint={tint} under={vm.scene ? <SceneLayer scene={vm.scene} /> : null}>
      {vm.refr ? (
        <>
          <View pointerEvents="none" style={[FILL, { backgroundColor: surface, opacity: 0.5 }]} />
          <View style={[DOT, { top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: t.s3 }]}>
            <Spin color={t.primary} />
          </View>
        </>
      ) : null}
      {vm.staleDot ? (
        <View
          style={[
            DOT,
            { top: 7, right: 7, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: surface },
            { backgroundColor: t.warn },
          ]}
        />
      ) : data.state === 'stale' && vm.foot ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: 12,
            paddingVertical: 8,
            backgroundColor: vm.scene ? WX_TEXT.s1 : surface,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
          }}
        >
          <Icon name={vm.foot.glyph} size={14} color={t.warn} />
          <Text
            numberOfLines={1}
            style={{ flexShrink: 1, fontFamily: FONT.uiMed, fontSize: 11, fontWeight: '600', color: t.warn }}
          >
            {vm.foot.text}
          </Text>
        </View>
      ) : null}
    </SizedTile>
  )
}
const DOT = { position: 'absolute', alignItems: 'center', justifyContent: 'center' } as const
