import { useEffect, useRef, useState } from 'react'
import { Pressable } from 'react-native'
import type { Theme } from '@lazarus-ui/native'
import { type WeatherTileData, WeatherWidget } from '@lazarus-ui/tiles'
import type { WxCond, WxData, WxState } from '@lazarus-ui/tiles'
import { Block, box, Spec } from '../kit'

// Canon WXD: Berlin, a November morning (Block - Weather Tiles).
const D: WxData = {
  place: 'Berlin',
  cc: 'DE',
  upd: '11:00',
  now: { t: 4, feels: 1, k: 'overcast', hum: 85, wind: 7, prec: 0 },
  today: { hi: 7, lo: 2, rain: 0, rise: '07:15', set: '16:24' },
  hours: [
    [12, 4, 'overcast', 0, false],
    [13, 5, 'overcast', 0, false],
    [14, 6, 'overcast', 10, false],
    [15, 6, 'drizzle', 30, false],
    [16, 6, 'rain', 60, false],
    [17, 5, 'rain', 70, true],
    [18, 4, 'rain', 40, true],
    [19, 3, 'overcast', 20, true],
    [20, 3, 'overcast', 10, true],
    [21, 2, 'partly', 0, true],
    [22, 2, 'fog', 0, true],
  ],
  days: [
    ['Today', 'rain', 7, 2, 60],
    ['Mon', 'fog', 5, 0, 10],
    ['Tue', 'rain', 4, 1, 70],
    ['Wed', 'overcast', 6, 2, 20],
    ['Thu', 'partly', 8, 3, 0],
    ['Fri', 'clear', 9, 2, 0],
    ['Sat', 'rain', 7, 4, 80],
  ],
  night: false,
}
const N: WxData = { ...D, upd: '23:00', now: { ...D.now, t: 2, feels: -1, k: 'clear', hum: 91, wind: 4 }, night: true }
const COLD: WxData = {
  ...D,
  place: 'Yakutsk',
  cc: 'RU',
  now: { t: -23, feels: -31, k: 'snow', hum: 78, wind: 14, prec: 0.4 },
  today: { hi: -19, lo: -27, rain: 40, rise: '09:41', set: '15:02' },
}
const STORM: WxData = {
  ...D,
  place: 'Rio de Janeiro',
  cc: 'BR',
  now: { t: 27, feels: 31, k: 'hail', hum: 94, wind: 46, prec: 18.6 },
  today: { hi: 31, lo: 23, rain: 100, rise: '05:08', set: '18:14' },
}
const LONG: WxData = {
  ...D,
  place: 'Sankt Peterburg',
  cc: 'RU',
  now: { t: -3, feels: -8, k: 'sleet', hum: 88, wind: 22, prec: 1.1 },
  today: { hi: -1, lo: -5, rain: 80, rise: '09:02', set: '16:18' },
}
const at = (k: WxCond, night = false): WxData => ({ ...(night ? N : D), now: { ...(night ? N : D).now, k }, night })

type View = WeatherTileData['view']
const SIZES: Record<View, [number, number][]> = {
  now: [
    [1, 1],
    [2, 1],
    [2, 2],
    [4, 2],
    [1, 2],
    [2, 4],
  ],
  hours: [
    [4, 1],
    [4, 2],
    [2, 4],
  ],
  days: [
    [2, 2],
    [4, 2],
    [2, 4],
  ],
  cast: [
    [4, 4],
    [4, 3],
    [3, 4],
  ],
}
const NAME: Record<View, string> = { now: 'Weather', hours: 'Hourly', days: 'Daily', cast: 'Forecast' }
const CONDS: [WxCond, string][] = [
  ['clear', 'Clear'],
  ['partly', 'Partly cloudy'],
  ['overcast', 'Overcast'],
  ['fog', 'Fog'],
  ['drizzle', 'Drizzle'],
  ['rain', 'Rain'],
  ['heavy', 'Heavy rain'],
  ['snow', 'Snow'],
  ['sleet', 'Sleet'],
  ['storm', 'Thunderstorm'],
  ['hail', 'Hail'],
]

/** Weather tiles on the canon sample data: every size, day / night, scenes, states; a tap refreshes. */
export function WeatherDemo({ t }: { t: Theme }) {
  const [busy, setBusy] = useState<string | null>(null)
  // One refresh at a time: a tap restarts the timer, so an earlier tile's timer can't end a later one's refresh.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => clearTimeout(timer.current ?? undefined), [])
  const W = (k: string, view: View, w: number, h: number, x: Partial<WeatherTileData> = {}) => (
    <Pressable
      onPress={() => {
        setBusy(k)
        clearTimeout(timer.current ?? undefined)
        timer.current = setTimeout(() => setBusy(null), 1300)
      }}
    >
      <WeatherWidget
        t={t}
        box={box(w, h)}
        data={{ view, state: busy === k ? 'refreshing' : 'ok', wx: D, units: 'c', ...x }}
      />
    </Pressable>
  )
  const st = (view: View, state: WxState, w: number, h: number, extra: Partial<WeatherTileData> = {}) =>
    W(`${view}${state}${w}${h}`, view, w, h, { state, wx: state === 'loading' ? null : D, ...extra })
  return (
    <>
      <Block t={t} title="Scene backgrounds" meta="per-tile setting · a fixed weather palette · tap = refresh">
        {CONDS.map(([k, label]) => (
          <Spec key={k} t={t} w={2} h={2} label={label}>
            {W(`sc${k}`, 'now', 2, 2, { scene: true, wx: at(k) })}
          </Spec>
        ))}
        {(['clear', 'partly', 'rain', 'snow'] as WxCond[]).map((k) => (
          <Spec key={`n${k}`} t={t} w={2} h={2} label={`Night · ${k}`}>
            {W(`scn${k}`, 'now', 2, 2, { scene: true, wx: at(k, true) })}
          </Spec>
        ))}
        <Spec t={t} w={4} h={2} label="Hourly 4×2 · clear">
          {W('sch', 'hours', 4, 2, { scene: true, wx: at('clear') })}
        </Spec>
        <Spec t={t} w={4} h={4} label="Forecast 4×4 · storm">
          {W('scf', 'cast', 4, 4, { scene: true, wx: STORM })}
        </Spec>
      </Block>
      {(Object.keys(SIZES) as View[]).map((view) => (
        <Block key={view} t={t} title={NAME[view]} meta={SIZES[view].map(([w, h]) => `${w}×${h}`).join(' · ')}>
          {SIZES[view].map(([w, h]) => (
            <Spec key={`${w}${h}`} t={t} w={w} h={h} label={`${w}×${h}`}>
              {W(`${view}${w}${h}`, view, w, h)}
            </Spec>
          ))}
          {SIZES[view].map(([w, h]) => (
            <Spec key={`n${w}${h}`} t={t} w={w} h={h} label={`Night · ${w}×${h}`}>
              {W(`n${view}${w}${h}`, view, w, h, { wx: N })}
            </Spec>
          ))}
        </Block>
      ))}
      <Block t={t} title="States" meta="loading · stale · refreshing · no city · not found · offline">
        <Spec t={t} w={2} h={2} label="Loading">
          {st('now', 'loading', 2, 2)}
        </Spec>
        <Spec t={t} w={4} h={2} label="Loading · Hourly">
          {st('hours', 'loading', 4, 2)}
        </Spec>
        <Spec t={t} w={2} h={2} label="Stale">
          {st('now', 'stale', 2, 2)}
        </Spec>
        <Spec t={t} w={2} h={1} label="Stale · dot">
          {st('now', 'stale', 2, 1)}
        </Spec>
        <Spec t={t} w={2} h={2} label="Refreshing">
          {st('now', 'refreshing', 2, 2)}
        </Spec>
        <Spec t={t} w={2} h={2} label="No city">
          {st('now', 'nocity', 2, 2)}
        </Spec>
        <Spec t={t} w={2} h={2} label="Not found">
          {st('now', 'notfound', 2, 2, { query: 'Qzxwvplk' })}
        </Spec>
        <Spec t={t} w={2} h={2} label="Offline">
          {st('now', 'offline', 2, 2)}
        </Spec>
      </Block>
      <Block t={t} title="Extremes" meta="−23° · 104°F · hail with 100 % rain · a long city">
        <Spec t={t} w={2} h={2} label="Yakutsk">
          {W('xc', 'now', 2, 2, { wx: COLD })}
        </Spec>
        <Spec t={t} w={2} h={2} label="Phoenix °F">
          {W('xh', 'now', 2, 2, {
            units: 'f',
            wx: { ...at('clear'), place: 'Phoenix', cc: 'US', now: { ...D.now, t: 104, feels: 109, k: 'clear' } },
          })}
        </Spec>
        <Spec t={t} w={2} h={2} label="Rio · hail">
          {W('xs', 'now', 2, 2, { wx: STORM })}
        </Spec>
        <Spec t={t} w={2} h={1} label="Long city">
          {W('xl', 'now', 2, 1, { wx: LONG })}
        </Spec>
        <Spec t={t} w={4} h={2} label="Daily · Yakutsk">
          {W('xd', 'days', 4, 2, { wx: COLD })}
        </Spec>
      </Block>
    </>
  )
}
