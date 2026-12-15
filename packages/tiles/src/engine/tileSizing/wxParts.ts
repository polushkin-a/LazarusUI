// Weather on the sizing engine (canon rounds 15–16, `tile-sizing.js` wx*): the data the builders draw, the plugin's
// model mapped onto it, and the shared pieces — the glyph chip, detail cells, hour columns / rows, day rows / columns.
import { type WxData, type WxOpts, wxCondOf, wxTemp, wxWind } from '../weatherTiles'
import { I, R, T, type TileNode, tw } from './nodes'
import { txt } from '../text'

/** [label, temperature, glyph, rain %] — "Now" first. */
export type WxHourRow = [string, number, string, number]
/** [label, glyph, high, low, rain %] — "Today" first. */
export type WxDayRow = [string, string, number, number, number]
export interface WeatherData {
  /** Weather now (big tiles: the forecast), the hours or the days. */
  view?: 'now' | 'hours' | 'days'
  place: string
  /** Country code; none for a place the user named. */
  cc: string
  upd: string
  t: number
  feels: number
  cond: string
  g: string
  hi: number
  lo: number
  rain: number
  /** With its unit. */
  wind: string
  hum: number
  rise: string
  set: string
  hours: WxHourRow[]
  days: WxDayRow[]
  /** The "Details" setting: which detail cells show (feels / rain / wind / hum / rise / set); unset = all. */
  det?: string[]
}
type Cell = [string, string, string?, boolean?]

/** No reading yet: the weather kind's neutral data. */
export const NO_WEATHER: WeatherData = {
  place: '',
  cc: '',
  upd: '',
  t: 0,
  feels: 0,
  cond: '',
  g: 'cloud',
  hi: 0,
  lo: 0,
  rain: 0,
  wind: '',
  hum: 0,
  rise: '',
  set: '',
  hours: [],
  days: [],
}

export const deg = wxTemp
export const city = (d: WeatherData) => (d.cc ? `${d.place} · ${d.cc}` : d.place)
/** A glyph's colour: sun yellow, wet blue, the rest muted. */
export const wxGC = (g: string) =>
  /sunny|clear/.test(g) ? 'var(--warn)' : /rain|storm|snow|hail/.test(g) ? 'var(--primary)' : 'var(--on-var)'
export const chip = (x: number, y: number, z: number, g: string) => [
  R(x, y, z, z, 'var(--s2)', Math.round(z * 0.35)),
  I(x + z * 0.2, y + z * 0.2, z * 0.6, g, wxGC(g)),
]
/** A whole-tile target (the grid fires the tap: refresh). */
export const tap0 = (W: number, H: number, r: number) => R(0, 0, W, H, 'transparent', r, { hit: 'tap:tap' })
const KEYS = ['feels', 'rain', 'wind', 'hum', 'rise', 'set']
/** The detail cells the "Details" setting keeps, less the `skip` keys (drawn elsewhere). Picked by key, never by
 * their words: two details may share a word in some language. */
export function cells(d: WeatherData, skip: readonly string[] = []): Cell[] {
  const all: Cell[] = [
    [txt().feels, deg(d.feels)],
    [txt().rain, `${d.rain}%`, 'umbrella', d.rain >= 20],
    [txt().wind, d.wind, 'air'],
    [txt().humidity, `${d.hum}%`, 'humidity_percentage'],
    [txt().sunrise, d.rise, 'wb_twilight'],
    [txt().sunset, d.set, 'wb_twilight'],
  ]
  const det = d.det
  return all.filter((_, i) => (!det || det.includes(KEYS[i])) && !skip.includes(KEYS[i]))
}

/** Label-over-value cells, `cols` across, as many rows as fit `h` (`top`: from the top, else centred). */
export function grid(x: number, y: number, w: number, h: number, list: Cell[], cols: number, vfs: number, top = false) {
  const ch = 15.2 + vfs * 1.15
  const rg = 8
  const cg = 10
  const cw = (w - (cols - 1) * cg) / cols
  const rows = Math.max(0, Math.min(Math.ceil(list.length / cols), Math.floor((h + rg) / (ch + rg))))
  const gh = rows ? rows * (ch + rg) - rg : 0
  const y0 = top ? y : y + Math.max(0, (h - gh) / 2)
  const out: TileNode[] = []
  list.slice(0, rows * cols).forEach(([k, v, g, hot], i) => {
    const xx = x + (i % cols) * (cw + cg)
    const yy = y0 + Math.floor(i / cols) * (ch + rg)
    if (g) out.push(I(xx, yy, 14, g, 'var(--on-var)'))
    out.push(
      T(xx + (g ? 18 : 0), yy, cw - (g ? 18 : 0), 13.2, k, { fs: 11, c: 'var(--on-var)' }),
      T(xx, yy + 15.2, cw, vfs * 1.15, v, { mono: true, fs: vfs, fw: 700, c: hot ? 'var(--primary)' : 'var(--on)' }),
    )
  })
  return { out, h: gh }
}
const first = (i: number) => ({ fw: i ? 600 : 800, c: i ? 'var(--on-var)' : 'var(--on)' })

/** Hour (or day) columns, 42 wide each: time · glyph · temperature (too low for the glyph: time over temperature). */
export function cols(x: number, y: number, w: number, h: number, hrs: (WxHourRow | [string, number, string])[]) {
  const n = Math.max(1, Math.min(hrs.length, Math.floor(w / 42)))
  const cw = w / n
  const gz = h >= 64 ? 22 : h >= 54 ? 18 : 0
  const y0 = y + (h - (16.2 + (gz ? gz + 3 : 0) + 16)) / 2
  return hrs.slice(0, n).flatMap(([t, v, g], i) => {
    const xx = x + i * cw
    return [
      T(xx, y0, cw, 13.2, t, { fs: 11, ...first(i), ta: 'center' }),
      ...(gz ? [I(xx + (cw - gz) / 2, y0 + 16.2, gz, g, wxGC(g))] : []),
      T(xx, y0 + 16.2 + (gz ? gz + 3 : 0), cw, 16, deg(v), { mono: true, fs: 14, fw: 700, ta: 'center' }),
    ]
  })
}

/** Hour (or day) rows: time · glyph · rain (≥ 20 %) · temperature; narrow: time · temperature. */
export function list(x: number, y: number, w: number, h: number, hrs: WxHourRow[]) {
  const n = Math.max(1, Math.min(hrs.length, Math.floor(h / 32)))
  const rh = Math.min(44, h / n)
  const gl = w >= 110
  const tw0 = gl ? 44 : w * 0.45
  const vw = gl ? 40 : w - tw0 - 2
  return hrs.slice(0, n).flatMap(([t, v, g, r], i) => {
    const yy = y + i * rh
    return [
      T(x, yy, tw0, rh, t, { fs: 12.5, ...first(i) }),
      ...(gl ? [I(x + 46, yy + (rh - 20) / 2, 20, g, wxGC(g))] : []),
      T(x + w - vw, yy, vw, rh, deg(v), { mono: true, fs: 14, fw: 700, ta: 'right' }),
      ...(r >= 20 && w >= 150
        ? [T(x + 72, yy, w - 72 - 44, rh, `${r}%`, { mono: true, fs: 12, c: 'var(--primary)', ta: 'right' })]
        : []),
    ]
  })
}

const span = (days: WxDayRow[]) => {
  const lo0 = Math.min(...days.map((q) => q[3]))
  return { lo0, rng: Math.max(1, Math.max(...days.map((q) => q[2])) - lo0) }
}

/** Day rows with the low–high bar over the week's range ("hi / lo" when the bar has no room). */
export function days(x: number, y: number, w: number, h: number, list: WxDayRow[]) {
  const n = Math.max(1, Math.min(list.length, Math.floor(h / 30)))
  const rh = Math.min(44, h / n)
  const { lo0, rng } = span(list)
  const bx = x + 78
  const bw = w - 154
  return list.slice(0, n).flatMap(([dn, g, hi, lo], i) => {
    const yy = y + i * rh
    const cy = yy + rh / 2
    const head = [T(x, yy, 46, rh, dn, { fs: 13, fw: i ? 600 : 800 }), I(x + 50, cy - 10, 20, g, wxGC(g))]
    if (bw < 30)
      return [
        ...head,
        T(x + 76, yy, w - 76, rh, `${deg(hi)} / ${deg(lo)}`, { mono: true, fs: 12.5, fw: 700, ta: 'right' }),
      ]
    return [
      ...head,
      T(bx, yy, 34, rh, deg(lo), { mono: true, fs: 13, c: 'var(--on-var)', ta: 'right' }),
      R(bx + 38, cy - 2.5, bw, 5, 'var(--track)', 2.5),
      R(bx + 38 + (bw * (lo - lo0)) / rng, cy - 2.5, (bw * (hi - lo)) / rng, 5, 'var(--warn)', 2.5),
      T(bx + 42 + bw, yy, 34, rh, deg(hi), { mono: true, fs: 13, fw: 700, ta: 'right' }),
    ]
  })
}

/** Round 16 (the board's Daily 4×2): a column per day — name · glyph · rain · high · the day's bar on the week's scale · low. */
export function dayCols(x: number, y: number, w: number, h: number, list: WxDayRow[]) {
  const n = Math.max(1, Math.min(list.length, Math.floor(w / 40)))
  const cw = w / n
  const { lo0, rng } = span(list)
  const top = 13.2 + 3 + 20 + 14 + 16 + 4
  const by0 = y + top
  const bh = Math.max(16, h - top - 4 - 15)
  return list.slice(0, n).flatMap(([dn, g, hi, lo, r], i) => {
    const xx = x + i * cw
    const cx = xx + cw / 2
    return [
      T(xx, y, cw, 13.2, dn, { fs: 11, ...first(i), ta: 'center' }),
      I(cx - 10, y + 16.2, 20, g, wxGC(g)),
      ...(r >= 20
        ? [T(xx, y + 37.2, cw, 13, `${r}%`, { mono: true, fs: 11, fw: 700, c: 'var(--primary)', ta: 'center' })]
        : []),
      T(xx, y + 51.2, cw, 16, deg(hi), { mono: true, fs: 13, fw: 700, ta: 'center' }),
      R(cx - 2.5, by0, 5, bh, 'var(--track)', 2.5),
      R(
        cx - 2.5,
        by0 + bh * (1 - (hi - lo0) / rng),
        5,
        (bh * (hi - lo)) / rng,
        'linear-gradient(180deg, var(--primary), var(--tertiary))',
        2.5,
      ),
      T(xx, by0 + bh + 3, cw, 15, deg(lo), { mono: true, fs: 12, c: 'var(--on-var)', ta: 'center' }),
    ]
  })
}

/** The series head: glyph · place · temperature now. */
export function head(x: number, y: number, w: number, d: WeatherData) {
  const tt = deg(d.t)
  const tww = tw(tt, 13, true) + 4
  return [
    I(x, y + 1, 16, d.g, wxGC(d.g)),
    T(x + 21, y, w - 21 - tww - 6, 18, d.place, { fs: 12.5, fw: 700 }),
    T(x + w - tww, y, tww, 18, tt, { mono: true, fs: 13, fw: 700, ta: 'right' }),
  ]
}

/** The Weather plugin's model → what the engine draws. `cnt` caps the hours / days. */
export function wxTileData(d: WxData, view: 'now' | 'hours' | 'days', o: WxOpts = {}): WeatherData {
  const c = wxCondOf(d.now.k, d.night)
  const cap = <X>(xs: X[]) => (o.cnt && view !== 'now' ? xs.slice(0, o.cnt) : xs)
  return {
    view,
    place: d.place,
    cc: d.cc,
    upd: d.upd,
    t: d.now.t,
    feels: d.now.feels,
    cond: c.label,
    g: c.g,
    hi: d.today.hi,
    lo: d.today.lo,
    rain: d.today.rain,
    wind: wxWind(d.now.wind, o.units ?? 'c', o.wind),
    hum: d.now.hum,
    rise: d.today.rise,
    set: d.today.set,
    hours: cap([
      [txt().now, d.now.t, c.g, d.today.rain] as WxHourRow,
      ...d.hours.map(([hr, t, k, r, n]): WxHourRow => [String(hr).padStart(2, '0'), t, wxCondOf(k, n).g, r]),
    ]),
    days: cap(d.days.map(([l, k, hi, lo, r], i): WxDayRow => [l, wxCondOf(k, i === 0 && d.night).g, hi, lo, r])),
    ...(o.details ? { det: o.details } : {}),
  }
}
