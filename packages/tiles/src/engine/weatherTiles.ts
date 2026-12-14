// Weather tiles — canon "Block - Weather Tiles" (tiles.js `LZT.wx`): Weather · Hourly · Daily · Forecast. Pure
// view-models, px as numbers; colours are theme token names (a scene swaps their values for its fixed palette, see
// weatherScene) or literal colours. Values arrive already in the tile's units (the plugin asks Open-Meteo for °F /
// mph), so nothing here converts — `units` only picks the wind label and the Daily value column widths.
import { type WxCond, type WxScene, WX_C, wxScene } from './weatherScene'
import { txt } from './text'

export type WxState = 'ok' | 'loading' | 'refreshing' | 'stale' | 'nocity' | 'notfound' | 'offline'

/** The plugin's model of one place (canon WXD). Hours start after "now"; days start with "Today". */
export interface WxData {
  place: string
  cc: string
  /** Update time, HH:MM (the place's). */
  upd: string
  now: { t: number; feels: number; k: WxCond; hum: number; wind: number; prec: number }
  today: { hi: number; lo: number; rain: number; rise: string; set: string }
  /** [hour 0–23, temperature, condition, rain %, night] */
  hours: [number, number, WxCond, number, boolean][]
  /** [label, condition, high, low, rain %] */
  days: [string, WxCond, number, number, number][]
  night: boolean
}
export interface WxOpts {
  state?: WxState
  units?: 'c' | 'f'
  scene?: boolean
  /** The city a "not found" names. */
  query?: string
  /** Hourly / Daily "How many": a ceiling on what the size shows. */
  cnt?: number
  /** The wind unit (the value is already in it); unset: km/h for °C, mph for °F. */
  wind?: 'kmh' | 'ms' | 'mph' | 'kn'
  /** The details the tile shows (`WxDetail` keys, drawn in the canon order); unset = the size's own. */
  details?: string[]
}
export interface WxBox {
  w: number
  h: number
  width?: number
  height?: number
}

export interface WxCell {
  k: string
  v: string
  g?: string
  c: string
}
export interface WxHour {
  t: string
  v: string
  g: string
  gc: string
  r: string
  rShow: boolean
  tc: string
  tfw: 600 | 800
  mode: 'tight' | 'strip' | 'row' | 'ride'
  dir: 'row' | 'column'
  jc: 'space-between' | 'flex-start' | 'center'
  gap: number
  tfs: number
  gfs: number
  vfs: number
  tw?: number
  vw?: number
  rw?: number
  /** Rain line hidden (tight). */
  rHide: boolean
  /** Ride mode: the value's distance from the bottom, px. */
  tb?: number
  norm: number
}
export interface WxDay {
  d: string
  g: string
  gc: string
  hi: string
  lo: string
  /** Range bar start and width, % of the shown days' span. */
  l: number
  w: number
  r: string
  rShow: boolean
  col: boolean
  /** col */
  lc?: string
  /** row */
  hasR?: boolean
  gap?: number
  lw?: number
  lfs?: number
  gw?: number
  gfs?: number
  vfs?: number
  vw?: number
  /** Today's dot at the current temperature, %. */
  nowX?: number | null
}
type Size = number | `${number}%` | 'auto'
/** One skeleton block (flex null = its own size). */
export interface WxSkBox {
  flex: number | null
  w: Size
  h: Size
  r: number
  delay: number
}
export interface WxVM {
  msg?: { glyph: string; title: string; sub: string }
  bg: string
  scene: WxScene | null
  pad: [number, number, number, number]
  dir: 'row' | 'column'
  gap: number
  op: number
  now: null | {
    flex: number | null
    dir: 'row' | 'column'
    ai: 'center' | 'flex-start'
    jc: 'center' | 'flex-start'
    gap: number
    chip: { z: number; r: number; fs: number; glyph: string; bg: string; c: string }
    mFlex: number | null
    mAi: 'center' | 'flex-start'
    temp: string
    tfs: number
    tr: null | { text: string; mono: boolean; fs: number; c: string }
    l2: null | { text: string; fs: number }
    l3: null | { text: string; fs: number; mono: boolean }
    nd: null | { cells: WxCell[]; vfs: number }
  }
  det: null | { flex: number; cols: number; rowGap: number; colGap: number; vfs: number; cells: WxCell[] }
  hrs: null | {
    flex: number | null
    dir: 'row' | 'column'
    gap: number
    bg: string | null
    pad: [number, number]
    items: WxHour[]
    curve: null | { area: string; line: string; b: number; h: number }
  }
  days: null | { dir: 'row' | 'column'; gap: number; items: WxDay[] }
  foot: null | { text: string; glyph: string; c: string }
  sk: null | { dir: 'row' | 'column'; ai: 'center' | 'stretch'; gap: number; boxes: WxSkBox[] }
  refr: boolean
  staleDot: boolean
}

/** A condition's dictionary key (`TILE_TEXT.cond`), its day glyph and its night glyph. */
const WXK: Record<WxCond, [WxCond, string, string]> = {
  clear: ['clear', 'sunny', 'clear_night'],
  partly: ['partly', 'partly_cloudy_day', 'partly_cloudy_night'],
  overcast: ['overcast', 'cloud', 'cloud'],
  fog: ['fog', 'foggy', 'foggy'],
  drizzle: ['drizzle', 'rainy', 'rainy'],
  rain: ['rain', 'rainy', 'rainy'],
  heavy: ['heavy', 'rainy_heavy', 'rainy_heavy'],
  snow: ['snow', 'weather_snowy', 'weather_snowy'],
  sleet: ['sleet', 'weather_mix', 'weather_mix'],
  storm: ['storm', 'thunderstorm', 'thunderstorm'],
  hail: ['hail', 'weather_hail', 'weather_hail'],
}
const WET = ['drizzle', 'rain', 'heavy', 'sleet']
const sunny = (k: WxCond) => k === 'clear' || k === 'partly'
/** The glyph chip's colours by condition; a storm also tints the tile (canon wxTone). */
const tone = (k: WxCond, n: boolean): { bg: string; c: string; tile?: string } =>
  sunny(k)
    ? n
      ? { bg: 's2', c: 'onVar' }
      : { bg: 'warnC', c: 'warn' }
    : WET.includes(k)
      ? { bg: 'pc', c: 'onPc' }
      : k === 'snow'
        ? { bg: 's3', c: 'on' }
        : k === 'storm' || k === 'hail'
          ? { bg: 'crit', c: 'onStatus', tile: 'critC' }
          : { bg: 's2', c: 'onVar' }
/** A glyph's colour in the hour / day lists (no chip). */
const glyphC = (k: WxCond, n: boolean) =>
  sunny(k) ? (n ? 'onVar' : 'warn') : [...WET, 'hail'].includes(k) ? 'primary' : k === 'storm' ? 'crit' : 'onVar'
const cond = (k: WxCond, n: boolean) => {
  const e = WXK[k] ?? WXK.overcast
  return { g: e[n ? 2 : 1], label: txt().cond[e[0]] }
}
/** −23° with a real minus. */
export const wxTemp = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(Math.round(v))}°`
/** Wind in the tile's unit — its own wind setting, else the one its °C / °F system implies. */
const wind = (v: number, u: 'c' | 'f', w?: WxOpts['wind']) =>
  `${Math.round(v)} ${txt().windUnit[w ?? (u === 'f' ? 'mph' : 'kmh')]}`
/** The glyph and label of a condition, and the wind in the tile's unit — the sizing engine's weather uses them too. */
export { cond as wxCondOf, wind as wxWind }
const cell = (k: string, v: string, g?: string, c = 'on'): WxCell => ({ k, v, g, c })
const px = (n: number) => 74 * n + 16 * (n - 1)

function msgOf(st: WxState, w: number, h: number, q?: string): WxVM | null {
  const m = (glyph: string, title: string, sub: string): WxVM => ({ ...blank(), msg: { glyph, title, sub } })
  if (st === 'nocity') return m('location_on', txt().setCity, txt().inTileSettings)
  if (st === 'notfound')
    return m('location_on', w * h <= 2 ? txt().notFound : txt().cantFind(q || ''), txt().checkSpelling)
  if (st === 'offline') return m('cloud_off', txt().offline, txt().noSavedWeather)
  return null
}
const blank = (): WxVM => ({
  bg: 's1',
  scene: null,
  pad: [10, 10, 10, 10],
  dir: 'column',
  gap: 8,
  op: 1,
  now: null,
  det: null,
  hrs: null,
  days: null,
  foot: null,
  sk: null,
  refr: false,
  staleDot: false,
})
const P = (v: number, hz = v): [number, number, number, number] => [v, hz, v, hz]
type SkIn = Omit<WxSkBox, 'delay'>
const bx = (flex: number | null, w: Size, h: Size, r: number): SkIn => ({ flex, w, h, r })
type Sk = { dir?: 'row' | 'column'; ai?: 'center' | 'stretch'; gap?: number; boxes: SkIn[] }

/** Stand-in data while loading: only the skeleton shows, but each builder needs a shape to pick its layout. */
const FILLER: WxData = {
  place: '',
  cc: '',
  upd: '',
  now: { t: 0, feels: 0, k: 'overcast', hum: 0, wind: 0, prec: 0 },
  today: { hi: 0, lo: 0, rain: 0, rise: '', set: '' },
  hours: [],
  days: [['', 'overcast', 0, 0, 0]],
  night: false,
}
/** The message a state shows instead of weather, else the data to draw (the filler while loading). */
function guard(b: WxBox, d: WxData | null, o: WxOpts): WxVM | WxData {
  const st = o.state ?? 'ok'
  const m = msgOf(st, b.w, b.h, o.query)
  if (m) return m
  if (d) return d
  return st === 'loading' ? FILLER : (msgOf('offline', b.w, b.h) as WxVM)
}
const isVM = (x: WxVM | WxData): x is WxVM => 'pad' in x

/** The state layer over a finished view-model: skeleton, scene, refreshing, stale (canon wxState). */
function finish(vm: WxVM, b: WxBox, d: WxData, o: WxOpts, sk: Sk): WxVM {
  const st = o.state ?? 'ok'
  if (st === 'loading')
    return {
      ...blank(),
      sk: {
        dir: sk.dir ?? 'column',
        ai: sk.ai ?? 'stretch',
        gap: sk.gap ?? 8,
        boxes: sk.boxes.map((x, i) => ({ ...x, delay: i * 90 })),
      },
    }
  let out = vm
  if (o.scene) {
    const k = d.now.k
    const n = d.night
    const sc = wxScene(k, n, b.width ?? px(b.w), b.height ?? px(b.h), b.w * 31 + b.h * 7 + k.length)
    out = {
      ...vm,
      scene: sc,
      now: vm.now && {
        ...vm.now,
        chip: { ...vm.now.chip, bg: 'transparent', c: sunny(k) ? (n ? WX_C.moon : WX_C.sun) : WX_C.white },
      },
      hrs: vm.hrs && { ...vm.hrs, bg: vm.hrs.bg ? 's1' : null },
    }
  }
  if (st === 'refreshing') return { ...out, op: 0.5, refr: true }
  if (st === 'stale') {
    const text = txt().updated(d.upd)
    return b.w * b.h <= 2 || b.h === 1
      ? { ...out, staleDot: true }
      : { ...out, foot: { text: txt().couldntRefresh(text), glyph: 'history', c: 'warn' } }
  }
  return out
}

function nowOf(d: WxData) {
  const n = d.night
  const k = cond(d.now.k, n)
  return {
    k,
    tn: tone(d.now.k, n),
    temp: wxTemp(d.now.t),
    hl: `${wxTemp(d.today.hi)} / ${wxTemp(d.today.lo)}`,
    // a place the user named ("Home") comes without a country
    city: d.cc ? `${d.place} · ${d.cc}` : d.place,
  }
}
type NowIn = Partial<NonNullable<WxVM['now']>> & { tfs: number }
const nowBlock = (N: ReturnType<typeof nowOf>, z: number, r: number, fs: number, x: NowIn): WxVM['now'] => ({
  flex: null,
  dir: 'row',
  ai: 'center',
  jc: 'flex-start',
  gap: 10,
  chip: { z, r, fs, glyph: N.k.g, bg: N.tn.bg, c: N.tn.c },
  mFlex: 1,
  mAi: 'flex-start',
  temp: N.temp,
  tr: null,
  l2: null,
  l3: null,
  nd: null,
  ...x,
})

/** A detail a tile may show (the "Details" setting picks and orders them). */
export type WxDetail = 'feels' | 'hum' | 'wind' | 'rain' | 'rise' | 'set'
/** Every detail cell, in the canon order. */
function details(d: WxData, u: 'c' | 'f', o: WxOpts): Record<WxDetail, WxCell> {
  return {
    feels: cell(txt().feels, wxTemp(d.now.feels)),
    hum: cell(txt().humidity, `${d.now.hum}%`, 'humidity_percentage'),
    wind: cell(txt().wind, wind(d.now.wind, u, o.wind), 'air'),
    rain: cell(txt().rain, `${d.today.rain}%`, 'umbrella', d.today.rain >= 20 ? 'primary' : 'on'),
    rise: cell(txt().sunrise, d.today.rise, 'wb_twilight'),
    set: cell(txt().sunset, d.today.set, 'wb_twilight'),
  }
}
/** The picked details, in the canon order (unknown keys ignored). */
const pick = (all: Record<WxDetail, WxCell>, keys: string[]) =>
  (Object.keys(all) as WxDetail[]).filter((k) => keys.includes(k)).map((k) => all[k])

/** Weather — conditions now. 1×1 · 2×1◆ · 2×2 · 4×2 · 1×2 · 2×4. */
export function wxWeather(b: WxBox, data: WxData | null, o: WxOpts = {}): WxVM {
  const d = guard(b, data, o)
  if (isVM(d)) return d
  const u = o.units ?? 'c'
  const N = nowOf(d)
  const rainOrWind =
    d.today.rain >= 20
      ? cell(txt().rain, `${d.today.rain}%`, 'umbrella', 'primary')
      : cell(txt().wind, wind(d.now.wind, u, o.wind), 'air')
  const all = details(d, u, o)
  const six = o.details ? pick(all, o.details) : Object.values(all)
  const pair = o.details ? six.slice(0, 2) : [all.feels, rainOrWind]
  const bg = N.tn.tile ?? 's1'
  const city = { text: N.city, fs: 11.5, mono: false }
  let vm: WxVM
  let sk: Sk
  if (b.w === 1 && b.h === 1) {
    const now = nowBlock(N, 28, 10, 19, {
      flex: 1,
      dir: 'column',
      jc: 'center',
      gap: 4,
      mFlex: null,
      mAi: 'center',
      tfs: 22,
    })
    vm = { ...blank(), bg, pad: P(8), now }
    sk = { ai: 'center', gap: 6, boxes: [bx(null, 28, 28, 10), bx(null, 34, 18, 6)] }
  } else if (b.w === 1) {
    const now = nowBlock(N, 40, 14, 26, {
      ...{ flex: 1, dir: 'column', jc: 'center', gap: 8, mFlex: null, mAi: 'center', tfs: 28 },
      l2: { text: N.k.label, fs: 11.5 },
      l3: { text: N.hl, fs: 11, mono: true },
    })
    vm = { ...blank(), bg, pad: P(10, 6), now }
    sk = {
      ai: 'center',
      gap: 8,
      boxes: [bx(null, 40, 40, 14), bx(null, 40, 26, 8), bx(null, 52, 12, 6), bx(null, 38, 12, 6)],
    }
  } else if (b.h === 1) {
    const now = nowBlock(N, 40, 14, 25, {
      flex: 1,
      tfs: 26,
      tr: { text: N.k.label, mono: false, fs: 12.5, c: 'on' },
      l3: city,
    })
    vm = { ...blank(), bg, pad: P(0, 12), now }
    sk = { dir: 'row', ai: 'center', gap: 10, boxes: [bx(null, 40, 40, 14), bx(1, 'auto', 34, 8)] }
  } else if (b.w === 2 && b.h === 2) {
    const now = nowBlock(N, 40, 14, 25, {
      tfs: 34,
      l2: { text: N.k.label, fs: 12.5 },
      l3: { text: N.hl, fs: 12, mono: true },
    })
    vm = {
      ...blank(),
      bg,
      pad: P(12),
      gap: 10,
      now,
      det: { flex: 1, cols: 2, rowGap: 4, colGap: 8, vfs: 14, cells: pair },
      foot: { text: N.city, glyph: 'location_on', c: 'onVar' },
    }
    sk = { boxes: [bx(null, '100%', 40, 14), bx(null, '70%', 14, 6), bx(1, '100%', 'auto', 10)] }
  } else if (b.w >= 4 && b.h === 2) {
    const now = nowBlock(N, 40, 14, 25, {
      flex: 1,
      dir: 'column',
      ai: 'flex-start',
      jc: 'center',
      gap: 8,
      tfs: 40,
      tr: { text: N.hl, mono: true, fs: 12, c: 'onVar' },
      l2: { text: N.k.label, fs: 14 },
      l3: { ...city, text: `${N.city} · ${d.upd}` },
    })
    vm = {
      ...blank(),
      bg,
      pad: P(12, 14),
      dir: 'row',
      gap: 14,
      now,
      det: { flex: 1.25, cols: 2, rowGap: 8, colGap: 10, vfs: 15, cells: six },
    }
    sk = { dir: 'row', gap: 14, boxes: [bx(1, 'auto', '100%', 14), bx(1.25, 'auto', '100%', 14)] }
  } else {
    // 2×4 — the rotated 4×2
    const now = nowBlock(N, 44, 15, 28, {
      dir: 'column',
      ai: 'flex-start',
      tfs: 44,
      tr: { text: N.hl, mono: true, fs: 12, c: 'onVar' },
      l2: { text: N.k.label, fs: 14 },
      l3: city,
    })
    vm = {
      ...blank(),
      bg,
      pad: P(14, 12),
      gap: 12,
      now,
      det: { flex: 1, cols: 2, rowGap: 10, colGap: 8, vfs: 15, cells: six },
      foot: { text: txt().updated(d.upd), glyph: 'schedule', c: 'onVar' },
    }
    sk = {
      boxes: [bx(null, 44, 44, 15), bx(null, '60%', 44, 10), bx(null, '80%', 14, 6), bx(1, '100%', 'auto', 12)],
    }
  }
  return finish(vm, b, d, o, sk)
}

/** The hour list: "Now" + the next hours, `cnt` long (canon hrsVM). */
export function wxHours(d: WxData, cnt: number, mode: WxHour['mode']): WxHour[] {
  type Row = [string, number, WxCond, number, boolean]
  const now: Row = [txt().now, d.now.t, d.now.k, d.today.rain, d.night]
  const list = [now, ...d.hours.map(([hr, t, k, r, n]): Row => [String(hr).padStart(2, '0'), t, k, r, n])].slice(0, cnt)
  const temps = list.map((x) => x[1])
  const lo = Math.min(...temps)
  const rng = Math.max(1, Math.max(...temps) - lo)
  return list.map(([t, v, k, r, night], i): WxHour => {
    const show = r >= 20
    const base = {
      t,
      v: wxTemp(v),
      g: cond(k, night).g,
      gc: glyphC(k, night),
      r: show ? `${r}%` : '·',
      rShow: show,
      tc: i === 0 ? 'on' : 'onVar',
      tfw: (i === 0 ? 800 : 600) as 600 | 800,
      mode,
      norm: (v - lo) / rng,
      rHide: false,
    }
    if (mode === 'row')
      return { ...base, dir: 'row', jc: 'space-between', gap: 6, tfs: 12, tw: 34, gfs: 20, vfs: 15, vw: 36, rw: 30 }
    if (mode === 'ride') return { ...base, dir: 'column', jc: 'flex-start', gap: 6, tfs: 11, gfs: 22, vfs: 14 }
    const tight = mode === 'tight'
    return {
      ...base,
      dir: 'column',
      jc: 'center',
      gap: tight ? 3 : 5,
      tfs: tight ? 10.5 : 11,
      gfs: tight ? 18 : 21,
      vfs: tight ? 13 : 14,
      rHide: tight,
    }
  })
}

/** The temperature curve behind a 4×2 Hourly; sets each hour's `tb` (canon curve). */
function curve(hrs: WxHour[], zoneB: number, zoneH: number) {
  const n = hrs.length
  const pts = hrs.map((x, i) => [((i + 0.5) / n) * 100, 36 - x.norm * 26])
  let line = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < n; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const cx = (x0 + x1) / 2
    line += ` C${cx} ${y0} ${cx} ${y1} ${x1} ${y1}`
  }
  for (const x of hrs) x.tb = Math.round(zoneB + ((x.norm * 26) / 40) * zoneH + 8)
  return { area: `${line} L${pts[n - 1][0]} 40 L${pts[0][0]} 40 Z`, line, b: zoneB, h: zoneH }
}

/** Hourly — now and the next hours. 4×1 · 4×2◆ · 2×4. */
export function wxHourly(b: WxBox, data: WxData | null, o: WxOpts = {}): WxVM {
  const d = guard(b, data, o)
  if (isVM(d)) return d
  const bg = tone(d.now.k, d.night).tile ?? 's1'
  const cap = (c: number) => Math.min(c, o.cnt ?? c)
  const six = { dir: 'row' as const, gap: 6, boxes: Array.from({ length: 6 }, () => bx(1, 'auto', '100%', 12)) }
  let vm: WxVM
  let sk: Sk
  if (b.h === 1) {
    const items = wxHours(d, cap(6), 'tight')
    vm = {
      ...blank(),
      bg,
      pad: P(8, 10),
      hrs: { flex: 1, dir: 'row', gap: 2, bg: null, pad: [0, 0], items, curve: null },
    }
    sk = six
  } else if (b.w >= 4) {
    const items = wxHours(d, cap(6), 'ride')
    const H = b.height ?? px(b.h)
    const c = curve(items, 16, H - 20 - 16 - 54)
    vm = {
      ...blank(),
      bg,
      pad: P(10, 12),
      gap: 6,
      hrs: { flex: 1, dir: 'row', gap: 0, bg: null, pad: [0, 0], items, curve: c },
    }
    sk = six
  } else {
    const items = wxHours(d, cap(7), 'row')
    vm = {
      ...blank(),
      bg,
      pad: P(10, 12),
      gap: 6,
      hrs: { flex: 1, dir: 'column', gap: 2, bg: null, pad: [0, 0], items, curve: null },
      foot: { text: d.place, glyph: 'location_on', c: 'onVar' },
    }
    sk = { boxes: [...Array.from({ length: 7 }, () => bx(1, '100%', 'auto', 10)), bx(null, '50%', 12, 6)] }
  }
  return finish(vm, b, d, o, sk)
}

/** The day list (canon daysVM): range bars scaled across the shown days, today's dot at the current temperature. */
export function wxDays(d: WxData, cnt: number, mode: 'col' | 'row' | 'wide', u: 'c' | 'f', nowT?: number): WxDay[] {
  const list = d.days.slice(0, cnt)
  const lo = Math.min(...list.map((x) => x[3]))
  const rng = Math.max(1, Math.max(...list.map((x) => x[2])) - lo)
  return list.map(([dd, k, h1, l1, r], i): WxDay => {
    const n = i === 0 && d.night
    const show = r >= 30
    const o = {
      d: dd,
      g: cond(k, n).g,
      gc: glyphC(k, n),
      hi: wxTemp(h1),
      lo: wxTemp(l1),
      l: ((l1 - lo) / rng) * 100,
      w: Math.max(6, ((h1 - l1) / rng) * 100),
      r: show ? `${r}%` : '·',
      rShow: show,
    }
    if (mode === 'col') return { ...o, col: true, lc: i === 0 ? 'on' : 'onVar' }
    const np = i === 0 && nowT !== undefined ? Math.max(0, Math.min(100, ((nowT - lo) / rng) * 100)) : null
    const wd = mode === 'wide'
    const f = u === 'f'
    return {
      ...o,
      col: false,
      hasR: show,
      gap: wd ? 10 : 3,
      lw: wd ? 46 : 37,
      lfs: wd ? 13 : 11.5,
      gw: wd ? 22 : 18,
      gfs: wd ? 18 : 16,
      vfs: wd ? 13 : 12,
      vw: wd ? (f ? 30 : 28) : f ? 28 : 26,
      nowX: np,
    }
  })
}

/** Daily — the week. 2×2 · 4×2◆ · 2×4. */
export function wxDaily(b: WxBox, data: WxData | null, o: WxOpts = {}): WxVM {
  const d = guard(b, data, o)
  if (isVM(d)) return d
  const u = o.units ?? 'c'
  let vm: WxVM
  let sk: Sk
  if (b.w >= 4) {
    const items = wxDays(d, Math.min(7, o.cnt ?? 7), 'col', u)
    vm = { ...blank(), pad: P(10, 8), days: { dir: 'row', gap: 2, items } }
    sk = { dir: 'row', gap: 6, boxes: Array.from({ length: 7 }, () => bx(1, 'auto', '100%', 12)) }
  } else {
    const c = Math.min(b.h >= 4 ? 7 : 3, o.cnt ?? 7)
    vm = {
      ...blank(),
      pad: P(10, 12),
      gap: 6,
      days: { dir: 'column', gap: 2, items: wxDays(d, c, 'row', u, d.now.t) },
      foot: b.h >= 4 ? { text: d.place, glyph: 'location_on', c: 'onVar' } : null,
    }
    sk = { boxes: Array.from({ length: c }, () => bx(1, '100%', 'auto', 10)) }
  }
  return finish(vm, b, d, o, sk)
}

/** Forecast — now, an inset hour strip and the days. 4×4◆ · 4×3 · 3×4. */
export function wxForecast(b: WxBox, data: WxData | null, o: WxOpts = {}): WxVM {
  const d = guard(b, data, o)
  if (isVM(d)) return d
  const u = o.units ?? 'c'
  const N = nowOf(d)
  const wide = b.w >= 4
  const tall = b.h >= 4
  const nd = o.details
    ? pick(details(d, u, o), o.details).slice(0, 2)
    : [
        cell(txt().feels, wxTemp(d.now.feels)),
        d.today.rain >= 20
          ? cell(txt().rain, `${d.today.rain}%`, 'umbrella', 'primary')
          : cell(txt().wind, wind(d.now.wind, u, o.wind), 'air'),
      ]
  const now = nowBlock(N, 44, 15, 28, {
    tfs: wide ? 40 : 36,
    tr: { text: N.hl, mono: true, fs: 12, c: 'onVar' },
    l2: { text: N.k.label, fs: 13 },
    l3: { text: N.city, fs: 11.5, mono: false },
    nd: wide ? { cells: nd, vfs: 13.5 } : null,
  })
  const vm: WxVM = {
    ...blank(),
    bg: N.tn.tile ?? 's1',
    pad: P(12),
    gap: 10,
    now,
    hrs: {
      flex: null,
      dir: 'row',
      gap: 0,
      bg: 's2',
      pad: [8, 4],
      items: wxHours(d, wide ? 6 : 5, tall ? 'strip' : 'tight'),
      curve: null,
    },
    days: { dir: 'column', gap: 2, items: wxDays(d, tall ? 5 : 3, wide ? 'wide' : 'row', u, d.now.t) },
  }
  const sk = { boxes: [bx(null, '100%', 48, 15), bx(null, '100%', tall ? 74 : 56, 16), bx(1, '100%', 'auto', 12)] }
  return finish(vm, b, d, o, sk)
}
