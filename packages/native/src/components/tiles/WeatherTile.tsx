// The Weather plugin's tiles (canon "Block - Weather Tiles", renderer "Block - Tile" isWx): Weather · Hourly · Daily ·
// Forecast, drawn from the core view-models (weatherTiles). A scene background swaps the text tokens for its fixed
// white palette (WX_TEXT). The whole tile is one button (tap = refresh) — the grid owns the press.
import {
  type WxCell,
  type WxData,
  type WxOpts,
  type WxState,
  type WxVM,
  WX_TEXT,
  wxDaily,
  wxForecast,
  wxHourly,
  wxWeather,
} from '@lazarus-ui/core'
import { Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Msg } from './spotifyParts'
import { type Col, DaysBlock, HoursBlock, SceneLayer, Skeleton, Spin } from './weatherParts'

const cells = (px: number) => Math.max(1, Math.round((px + 16) / 90))
const flexOf = (f: number | null) => (f !== null ? { flex: f } : { flexGrow: 0, flexShrink: 0 })

function Cells({
  cells: list,
  cols,
  rowGap,
  colGap,
  vfs,
  ai,
  col,
}: {
  cells: WxCell[]
  cols: number
  rowGap: number
  colGap: number
  vfs: number
  ai: 'flex-start' | 'flex-end'
  col: Col
}) {
  const rows: WxCell[][] = []
  for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols))
  return (
    <View style={{ gap: rowGap, justifyContent: 'center' }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: colGap }}>
          {r.map((c) => (
            <View key={c.k} style={{ flex: 1, minWidth: 0, gap: 1, alignItems: ai }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' }}>
                {c.g ? <Icon name={c.g} size={14} color={col('onVar')} /> : null}
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: FONT.uiMed, fontSize: 11, fontWeight: '600', color: col('onVar') }}
                >
                  {c.k}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: FONT.monoBold,
                  fontSize: vfs,
                  fontWeight: '700',
                  letterSpacing: -0.05 * vfs,
                  lineHeight: vfs * 1.1,
                  color: col(c.c),
                }}
              >
                {c.v}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}

function Now({ n, col }: { n: NonNullable<WxVM['now']>; col: Col }) {
  return (
    <View
      style={{
        ...flexOf(n.flex),
        minWidth: 0,
        minHeight: 0,
        flexDirection: n.dir,
        alignItems: n.ai,
        justifyContent: n.jc,
        gap: n.gap,
      }}
    >
      <View
        style={{
          width: n.chip.z,
          height: n.chip.z,
          borderRadius: n.chip.r,
          backgroundColor: col(n.chip.bg),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={n.chip.glyph} size={n.chip.fs} color={col(n.chip.c)} />
      </View>
      <View
        style={{ ...flexOf(n.mFlex), minWidth: 0, overflow: 'hidden', alignItems: n.mAi, gap: 2, maxWidth: '100%' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, minWidth: 0, maxWidth: '100%' }}>
          <Text
            style={{
              fontFamily: FONT.monoBold,
              fontSize: n.tfs,
              fontWeight: '700',
              letterSpacing: -0.07 * n.tfs,
              lineHeight: n.tfs * 1.05,
              paddingRight: Math.ceil(0.07 * n.tfs),
              color: col('on'),
            }}
          >
            {n.temp}
          </Text>
          {n.tr ? (
            <Text
              numberOfLines={1}
              style={{
                flexShrink: 1,
                fontFamily: n.tr.mono ? FONT.monoBold : FONT.uiBold,
                fontSize: n.tr.fs,
                fontWeight: '700',
                letterSpacing: -0.02 * n.tr.fs,
                color: col(n.tr.c),
              }}
            >
              {n.tr.text}
            </Text>
          ) : null}
        </View>
        {n.l2 ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FONT.uiBold,
              fontSize: n.l2.fs,
              fontWeight: '700',
              lineHeight: n.l2.fs * 1.2,
              color: col('on'),
            }}
          >
            {n.l2.text}
          </Text>
        ) : null}
        {n.l3 ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: n.l3.mono ? FONT.monoBold : FONT.uiMed,
              fontSize: n.l3.fs,
              fontWeight: '600',
              lineHeight: n.l3.fs * 1.2,
              color: col('onVar'),
            }}
          >
            {n.l3.text}
          </Text>
        ) : null}
      </View>
      {n.nd ? (
        <View style={{ flexShrink: 0 }}>
          <Cells cells={n.nd.cells} cols={1} rowGap={4} colGap={0} vfs={n.nd.vfs} ai="flex-end" col={col} />
        </View>
      ) : null}
    </View>
  )
}

/** Paints a weather view-model. */
export function WeatherTile({ t, box, vm }: { t: Theme; box: WidgetBox; vm: WxVM }) {
  if (vm.msg)
    return (
      <Tile t={t} style={box}>
        <Msg
          t={t}
          cw={cells(box.width)}
          ch={cells(box.height)}
          icon={vm.msg.glyph}
          title={vm.msg.title}
          sub={vm.msg.sub}
        />
      </Tile>
    )
  const ts = (vm.scene ? { ...t, ...WX_TEXT } : t) as unknown as Record<string, string>
  const col: Col = (x) => ts[x] ?? x
  const [pt, pr, pb, pl] = vm.pad
  return (
    <Tile t={t} style={box} tint={vm.scene ? 'transparent' : col(vm.bg)} alert={false}>
      {vm.scene ? <SceneLayer scene={vm.scene} /> : null}
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          paddingTop: pt,
          paddingRight: pr,
          paddingBottom: pb,
          paddingLeft: pl,
          flexDirection: vm.dir,
          gap: vm.gap,
          opacity: vm.op,
        }}
      >
        {vm.now ? <Now n={vm.now} col={col} /> : null}
        {vm.det ? (
          <View style={{ flex: vm.det.flex, minWidth: 0, justifyContent: 'center' }}>
            <Cells
              cells={vm.det.cells}
              cols={vm.det.cols}
              rowGap={vm.det.rowGap}
              colGap={vm.det.colGap}
              vfs={vm.det.vfs}
              ai="flex-start"
              col={col}
            />
          </View>
        ) : null}
        {vm.hrs ? <HoursBlock h={vm.hrs} col={col} /> : null}
        {vm.days ? <DaysBlock d={vm.days} col={col} /> : null}
        {vm.foot ? (
          <View style={{ flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 5, minWidth: 0 }}>
            <Icon name={vm.foot.glyph} size={14} color={col(vm.foot.c)} />
            <Text
              numberOfLines={1}
              style={{ flexShrink: 1, fontFamily: FONT.uiMed, fontSize: 11, fontWeight: '600', color: col(vm.foot.c) }}
            >
              {vm.foot.text}
            </Text>
          </View>
        ) : null}
      </View>
      {vm.sk ? <Skeleton sk={vm.sk} bg={t.s2} /> : null}
      {vm.refr ? (
        <View
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: t.s3,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Spin color={t.primary} />
        </View>
      ) : null}
      {vm.staleDot ? (
        <View
          style={{
            position: 'absolute',
            top: 7,
            right: 7,
            width: 12,
            height: 12,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: vm.scene ? 'transparent' : col(vm.bg),
            backgroundColor: col('warn'),
          }}
        />
      ) : null}
    </Tile>
  )
}

/** What the Weather plugin puts in a tile's data (docs/plugins/WEATHER.md §3). */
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

/** A Weather plugin tile: the payload → the view-model for this footprint → the tile. */
export function WeatherWidget({ t, box, data }: { t: Theme; box: WidgetBox; data: WeatherTileData }) {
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
  return <WeatherTile t={t} box={box} vm={vm} />
}
