import { ClockWidget, NetWidget, ScenesTile, type WxCond, type WxData, WeatherWidget } from '@lazarus-ui/tiles'
import { KIND_SAMPLES } from '@lazarus-ui/tiles/samples'
import { bool, type Entry, list, n, num, on, pick, series, str, text, type Values } from '../schema'

// Weather and the PC's own tiles: the clock, the network, OBS scenes. Demo data only.

const CONDS = [
  'clear',
  'partly',
  'overcast',
  'fog',
  'drizzle',
  'rain',
  'heavy',
  'snow',
  'sleet',
  'storm',
  'hail',
] as const
const DETAILS = ['feels', 'hum', 'wind', 'rain', 'rise', 'set'] as const
const DAYS = 'Today, Mon, Tue, Wed, Thu, Fri, Sat'

/** A day of weather from the settings: the hours and days walk the conditions list from the chosen one. */
function weather(v: Values): WxData {
  const k = str(v, 'cond') as WxCond
  const at = CONDS.indexOf(k)
  const c = (i: number) => CONDS[(at + i) % CONDS.length]
  const temp = n(v, 'temp')
  return {
    place: str(v, 'place'),
    cc: str(v, 'cc'),
    upd: str(v, 'upd'),
    now: { t: temp, feels: temp - 3, k, hum: n(v, 'hum'), wind: n(v, 'wind'), prec: n(v, 'prec') },
    today: { hi: temp + 3, lo: temp - 2, rain: n(v, 'rain'), rise: '07:15', set: '16:24' },
    hours: Array.from({ length: 11 }, (_, i) => [
      (12 + i) % 24,
      Math.round(temp + Math.sin(i / 2) * 2),
      c(i >> 1),
      (i * 10) % 80,
      on(v, 'night') || i > 5,
    ]),
    days: list(v, 'days').map((d, i) => [d, c(i), temp + 3 - (i % 3), temp - 2 - (i % 2), (i * 15) % 90]),
    night: on(v, 'night'),
  }
}

export const SYSTEM: Entry[] = [
  {
    id: 'weather',
    name: 'Weather',
    group: 'Weather',
    icon: 'partly_cloudy_day',
    size: [2, 2],
    fields: [
      pick('view', 'View', ['now', 'hours', 'days', 'cast']),
      pick('state', 'State', ['ok', 'refreshing', 'stale', 'loading', 'nocity', 'notfound', 'offline']),
      text('query', 'Searched city', 'Atlantis'),
      text('place', 'Place', 'Berlin'),
      text('cc', 'Country', 'DE'),
      text('upd', 'Updated', '11:00'),
      pick('cond', 'Condition', CONDS, 'overcast'),
      num('temp', 'Temperature', 4, -60, 60),
      num('hum', 'Humidity %', 85, 0, 100),
      num('wind', 'Wind', 7, 0, 200),
      num('prec', 'Precipitation, mm', 0, 0, 100, 0.1),
      num('rain', 'Rain chance %', 40, 0, 100),
      text('days', 'Days', DAYS),
      bool('night', 'Night', false),
      bool('scene', 'Scene', false),
      pick('units', 'Units', ['c', 'f']),
      pick('windUnit', 'Wind unit', ['kmh', 'ms', 'mph', 'kn']),
      num('cnt', 'Hours / days shown (0: auto)', 0, 0, 12),
      bool('pickDetails', 'Choose details', false),
      text('details', 'Details', DETAILS.join(', '), 'pickDetails'),
    ],
    render: ({ t, box, cell, v }) => {
      const st = str(v, 'state')
      return (
        <WeatherWidget
          t={t}
          box={box}
          cell={cell}
          data={{
            view: str(v, 'view') as 'now',
            state: st as 'ok',
            wx: ['loading', 'nocity', 'notfound', 'offline'].includes(st) ? null : weather(v),
            query: str(v, 'query'),
            units: str(v, 'units') as 'c',
            wind: str(v, 'windUnit') as 'kmh',
            scene: on(v, 'scene'),
            cnt: n(v, 'cnt') || undefined,
            details: on(v, 'pickDetails') ? list(v, 'details') : undefined,
          }}
        />
      )
    },
  },
  {
    id: 'clock',
    name: 'Clock',
    group: 'System',
    icon: 'schedule',
    size: [2, 1],
    fields: [
      text('time', 'Time', KIND_SAMPLES.clock.time),
      pick('ampm', 'AM / PM', ['none', 'AM', 'PM']),
      bool('hasDate', 'Date', true),
      text('date', 'Date text', KIND_SAMPLES.clock.date, 'hasDate'),
      bool('analog', 'Analog', false),
      num('h', 'Hour', 9, 0, 23, 1, 'analog'),
      num('m', 'Minute', 41, 0, 59, 1, 'analog'),
      num('s', 'Second', 12, 0, 59, 1, 'analog'),
    ],
    render: ({ t, box, cell, v }) => (
      <ClockWidget
        t={t}
        box={box}
        cell={cell}
        time={str(v, 'time')}
        ampm={str(v, 'ampm') === 'none' ? null : str(v, 'ampm')}
        date={on(v, 'hasDate') ? str(v, 'date') : null}
        analog={on(v, 'analog') ? { h: n(v, 'h'), m: n(v, 'm'), s: n(v, 's') } : null}
      />
    ),
  },
  {
    id: 'net',
    name: 'Network',
    group: 'System',
    icon: 'lan',
    size: [2, 2],
    fields: [
      text('label', 'Label', KIND_SAMPLES.net.label),
      num('down', 'Down', 12.4, 0, 10000, 0.1),
      bool('noDown', 'No down reading', false),
      num('up', 'Up', 0.8, 0, 10000, 0.1),
      text('unit', 'Unit', KIND_SAMPLES.net.du),
      num('digits', 'Digits', 1, 0, 3),
      bool('history', 'History', true),
      num('points', 'Points', 12, 2, 60, 1, 'history'),
    ],
    render: ({ t, box, cell, v }) => (
      <NetWidget
        t={t}
        box={box}
        cell={cell}
        label={str(v, 'label')}
        down={{ value: on(v, 'noDown') ? null : n(v, 'down'), unit: str(v, 'unit'), digits: n(v, 'digits') }}
        up={{ value: n(v, 'up'), unit: str(v, 'unit'), digits: n(v, 'digits') }}
        hd={on(v, 'history') ? series(n(v, 'points'), 0.55, 0.3) : undefined}
        hu={on(v, 'history') ? series(n(v, 'points'), 0.12, 0.06) : undefined}
      />
    ),
  },
  {
    id: 'scenes',
    name: 'OBS scenes',
    group: 'System',
    icon: 'videocam',
    size: [2, 2],
    fields: [
      text('scenes', 'Scenes (comma-separated)', KIND_SAMPLES.scenes.scenes.join(', ')),
      num('count', 'Scenes shown', 6, 0, 12),
      num('live', 'Live (−1: none)', 1, -1, 11),
      num('preview', 'Preview (−1: none)', 3, -1, 11),
    ],
    render: ({ t, box, cell, v }) => {
      const scenes = list(v, 'scenes').slice(0, n(v, 'count'))
      return (
        <ScenesTile
          t={t}
          box={box}
          cell={cell}
          scenes={scenes}
          live={scenes[n(v, 'live')] ?? null}
          preview={scenes[n(v, 'preview')] ?? null}
        />
      )
    },
  },
]
