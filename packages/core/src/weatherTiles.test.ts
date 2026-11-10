import { describe, expect, it } from 'vitest'
import { type WxCond, wxScene, WX_TEXT } from './weatherScene'
import { type WxData, wxDaily, wxDays, wxForecast, wxHourly, wxHours, wxTemp, wxWeather } from './weatherTiles'

// Canon WXD: Berlin, a November morning.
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
  ],
  days: [
    ['Today', 'rain', 7, 2, 60],
    ['Mon', 'fog', 5, 0, 10],
    ['Tue', 'rain', 4, 1, 70],
    ['Wed', 'overcast', 6, 2, 20],
    ['Thu', 'partly', 8, 3, 0],
    ['Fri', 'clear', 9, 2, 0],
    ['Sat', 'storm', 7, 4, 80],
  ],
  night: false,
}
const box = (w: number, h: number) => ({ w, h })
const at = (k: WxCond, night = false, rain = 0): WxData => ({
  ...D,
  night,
  now: { ...D.now, k },
  today: { ...D.today, rain },
})

describe('wxTemp', () => {
  it('a real minus, rounded', () => {
    expect(wxTemp(-23.4)).toBe('−23°')
    expect(wxTemp(104)).toBe('104°')
  })
})

describe('wxWeather', () => {
  it('1×1: glyph chip + temperature, centred', () => {
    const v = wxWeather(box(1, 1), D)
    expect(v.now).toMatchObject({ dir: 'column', temp: '4°', tfs: 22, chip: { z: 28, glyph: 'cloud', bg: 's2' } })
    expect(v.det).toBeNull()
  })
  it('1×2: condition + high / low under it', () => {
    const v = wxWeather(box(1, 2), D)
    expect(v.now).toMatchObject({ tfs: 28, l2: { text: 'Overcast' }, l3: { text: '7° / 2°', mono: true } })
  })
  it('2×1: condition beside the temperature, the city under', () => {
    const v = wxWeather(box(2, 1), D)
    expect(v.now).toMatchObject({ tfs: 26, tr: { text: 'Overcast' }, l3: { text: 'Berlin · DE' } })
  })
  it('2×2: feels-like + wind, or rain from 20 %; the city as a footer', () => {
    const dry = wxWeather(box(2, 2), D)
    expect(dry.det?.cells.map((c) => c.k)).toEqual(['Feels', 'Wind'])
    expect(dry.foot).toMatchObject({ text: 'Berlin · DE', glyph: 'location_on' })
    const wet = wxWeather(box(2, 2), at('rain', false, 60))
    expect(wet.det?.cells[1]).toMatchObject({ k: 'Rain', v: '60%', c: 'primary' })
    expect(wet.now?.chip).toMatchObject({ bg: 'pc', c: 'onPc' })
  })
  it('4×2 and 2×4: six details; mph in °F', () => {
    const w = wxWeather(box(4, 2), at('clear'), { units: 'f' })
    expect(w.dir).toBe('row')
    expect(w.det?.cells.map((c) => c.v)).toEqual(['1°', '85%', '7 mph', '0%', '07:15', '16:24'])
    expect(w.now).toMatchObject({ l3: { text: 'Berlin · DE · 11:00' }, chip: { bg: 'warnC', c: 'warn' } })
    const t = wxWeather(box(2, 4), at('rain', false, 40))
    expect(t.det?.cells[3]).toMatchObject({ c: 'primary' })
    expect(t.foot).toMatchObject({ text: 'Updated 11:00', glyph: 'schedule' })
  })
  it('the tile’s own details, in the canon order', () => {
    const keys = (v: { det: { cells: { k: string }[] } | null }) => v.det?.cells.map((c) => c.k)
    expect(keys(wxWeather(box(4, 2), D, { details: ['set', 'hum', 'nope'] }))).toEqual(['Humidity', 'Sunset'])
    expect(keys(wxWeather(box(2, 2), D, { details: ['rise', 'set', 'feels'] }))).toEqual(['Feels', 'Sunrise'])
    expect(wxForecast(box(4, 4), D, { details: ['hum'] }).now?.nd?.cells.map((c) => c.k)).toEqual(['Humidity'])
  })
  it('wind in the tile’s own unit; a named place without a country', () => {
    expect(wxWeather(box(4, 2), D, { wind: 'ms' }).det?.cells[2].v).toBe('7 m/s')
    expect(wxWeather(box(4, 2), D, { units: 'f', wind: 'kn' }).det?.cells[2].v).toBe('7 kn')
    expect(wxWeather(box(2, 1), { ...D, place: 'Home', cc: '' }).now?.l3?.text).toBe('Home')
  })
  it('a storm tints the tile; snow, night, fog chips', () => {
    expect(wxWeather(box(2, 1), at('hail')).bg).toBe('critC')
    expect(wxWeather(box(2, 1), at('snow')).now?.chip).toMatchObject({ bg: 's3', c: 'on' })
    expect(wxWeather(box(2, 1), at('clear', true)).now?.chip).toMatchObject({ glyph: 'clear_night', bg: 's2' })
    expect(wxWeather(box(2, 1), at('fog')).now?.chip.glyph).toBe('foggy')
  })
  it('messages: no city, not found (short / long), offline, no data', () => {
    expect(wxWeather(box(2, 2), null, { state: 'nocity' }).msg?.title).toBe('Set a city')
    expect(wxWeather(box(2, 1), null, { state: 'notfound', query: 'Qz' }).msg?.title).toBe('Not found')
    expect(wxWeather(box(2, 2), null, { state: 'notfound', query: 'Qz' }).msg?.title).toBe('Can’t find “Qz”')
    expect(wxWeather(box(2, 2), null, { state: 'notfound' }).msg?.title).toBe('Can’t find “”')
    expect(wxWeather(box(2, 2), null, { state: 'offline' }).msg?.glyph).toBe('cloud_off')
    expect(wxWeather(box(2, 2), null).msg?.title).toBe('Offline')
  })
  it('loading: a skeleton in the size’s shape, staggered', () => {
    const v = wxWeather(box(2, 1), null, { state: 'loading' })
    expect(v.sk).toMatchObject({ dir: 'row', ai: 'center', boxes: [{ w: 40 }, { flex: 1, delay: 90 }] })
    expect(v.now).toBeNull()
    expect(wxWeather(box(1, 1), null, { state: 'loading' }).sk?.ai).toBe('center')
    expect(wxWeather(box(2, 2), D, { state: 'loading' }).sk).toMatchObject({ dir: 'column', ai: 'stretch', gap: 8 })
  })
  it('refreshing dims with a spinner; stale: a dot on 1-row / tiny tiles, an amber footer on the rest', () => {
    expect(wxWeather(box(2, 2), D, { state: 'refreshing' })).toMatchObject({ op: 0.5, refr: true })
    expect(wxWeather(box(2, 1), D, { state: 'stale' })).toMatchObject({ staleDot: true, foot: null })
    expect(wxWeather(box(1, 2), D, { state: 'stale' }).staleDot).toBe(true)
    expect(wxWeather(box(2, 2), D, { state: 'stale' }).foot).toEqual({
      text: 'Updated 11:00 · couldn’t refresh',
      glyph: 'history',
      c: 'warn',
    })
  })
  it('scene: the sky behind, the chip goes transparent with a sun / moon / white glyph', () => {
    const day = wxWeather(box(2, 2), at('clear'), { scene: true })
    expect(day.scene?.sky).toHaveLength(2)
    expect(day.now?.chip.bg).toBe('transparent')
    const night = wxWeather({ w: 2, h: 2, width: 164, height: 164 }, at('partly', true), { scene: true })
    const rain = wxWeather(box(2, 2), at('rain'), { scene: true })
    expect(new Set([day.now?.chip.c, night.now?.chip.c, rain.now?.chip.c]).size).toBe(3)
    // a message never gets a scene
    expect(wxWeather(box(2, 2), null, { state: 'nocity', scene: true }).scene).toBeNull()
  })
})

describe('wxHourly', () => {
  it('4×1: 6 tight hours, rain hidden', () => {
    const v = wxHourly(box(4, 1), D)
    expect(v.hrs?.items.map((h) => h.t)).toEqual(['Now', '12', '13', '14', '15', '16'])
    expect(v.hrs?.items.every((h) => h.rHide)).toBe(true)
    expect(v.hrs?.items[0]).toMatchObject({ tc: 'on', tfw: 800 })
  })
  it('4×2: values ride a curve; rain from 20 %', () => {
    const v = wxHourly({ w: 4, h: 2, width: 344, height: 164 }, D)
    expect(v.hrs?.curve?.line.startsWith('M')).toBe(true)
    expect(v.hrs?.curve?.area.endsWith('Z')).toBe(true)
    expect(v.hrs?.items[4]).toMatchObject({ r: '30%', rShow: true, mode: 'ride' })
    expect(v.hrs?.items.every((h) => typeof h.tb === 'number')).toBe(true)
    expect(wxHourly(box(4, 2), D).hrs?.curve?.h).toBe(164 - 20 - 16 - 54)
  })
  it('2×4: 7 rows and the city; How many caps it; night glyphs per hour', () => {
    const v = wxHourly(box(2, 4), D)
    expect(v.hrs?.items).toHaveLength(7)
    expect(v.hrs?.items[0]).toMatchObject({ dir: 'row', tw: 34 })
    expect(v.foot?.text).toBe('Berlin')
    expect(wxHourly(box(2, 4), D, { cnt: 3 }).hrs?.items).toHaveLength(3)
    expect(wxHours(D, 7, 'row')[6].g).toBe('rainy')
  })
  it('a condition the table doesn’t know reads as overcast', () => {
    expect(wxHours(at('zzz' as WxCond), 1, 'row')[0].g).toBe('cloud')
  })
  it('a storm tints it too; messages', () => {
    expect(wxHourly(box(4, 2), at('storm')).bg).toBe('critC')
    expect(wxHourly(box(4, 2), null, { state: 'nocity' }).msg).toBeTruthy()
  })
  it('scene: the inset strip (if any) turns to the scene’s dark glass', () => {
    expect(wxHourly(box(4, 2), D, { scene: true }).hrs?.bg).toBeNull()
  })
})

describe('wxDaily', () => {
  it('4×2: 7 columns, today bright', () => {
    const v = wxDaily(box(4, 2), D)
    expect(v.days?.dir).toBe('row')
    expect(v.days?.items).toHaveLength(7)
    expect(v.days?.items[0]).toMatchObject({ col: true, lc: 'on', r: '60%', rShow: true })
    expect(v.days?.items[1]).toMatchObject({ lc: 'onVar', r: '·', rShow: false })
  })
  it('2×2: 3 rows with a now dot; 2×4: 7 rows and the city; How many caps', () => {
    const s = wxDaily(box(2, 2), D)
    expect(s.days?.items).toHaveLength(3)
    expect(s.days?.items[0].nowX).toBeCloseTo(((4 - 0) / 7) * 100)
    expect(s.days?.items[1].nowX).toBeNull()
    expect(s.foot).toBeNull()
    const t = wxDaily(box(2, 4), D)
    expect(t.days?.items).toHaveLength(7)
    expect(t.foot?.text).toBe('Berlin')
    expect(wxDaily(box(2, 4), D, { cnt: 5 }).days?.items).toHaveLength(5)
    expect(wxDaily(box(4, 2), D, { cnt: 5 }).days?.items).toHaveLength(5)
  })
  it('range bars scale to the shown days; glyph colours by condition', () => {
    const it = wxDays(D, 7, 'row', 'c', 4)
    expect(it.map((d) => d.gc)).toEqual(['primary', 'onVar', 'primary', 'onVar', 'warn', 'warn', 'crit'])
    expect(it[1]).toMatchObject({ l: 0, w: (5 / 9) * 100 })
    expect(wxDays({ ...D, night: true, days: [['Today', 'clear', 1, 1, 0]] }, 1, 'row', 'c')[0]).toMatchObject({
      g: 'clear_night',
      gc: 'onVar',
      w: 6,
      nowX: null,
    })
    expect(wxDays(D, 2, 'wide', 'f', 99)[0]).toMatchObject({ lw: 46, vw: 30, nowX: 100 })
    expect(wxDays(D, 2, 'row', 'f', -9)[0]).toMatchObject({ vw: 28, nowX: 0 })
    expect(wxDays(D, 2, 'wide', 'c')[0].vw).toBe(28)
    expect(wxDays(D, 2, 'row', 'c')[0].vw).toBe(26)
  })
  it('messages and loading', () => {
    expect(wxDaily(box(2, 2), null, { state: 'offline' }).msg).toBeTruthy()
    expect(wxDaily(box(4, 2), null, { state: 'loading' }).sk?.dir).toBe('row')
  })
})

describe('wxForecast', () => {
  it('4×4: now with feels / wind beside, a 6-hour strip, 5 days wide', () => {
    const v = wxForecast(box(4, 4), D)
    expect(v.now).toMatchObject({ tfs: 40, nd: { cells: [{ k: 'Feels' }, { k: 'Wind' }] } })
    expect(v.hrs).toMatchObject({ bg: 's2', pad: [8, 4] })
    expect(v.hrs?.items).toHaveLength(6)
    expect(v.hrs?.items[0].mode).toBe('strip')
    expect(v.days?.items).toHaveLength(5)
    expect(v.days?.items[0].lw).toBe(46)
  })
  it('4×3: 3 days, tight hours; 3×4: no side details, 5 hours, 5 days', () => {
    const s = wxForecast(box(4, 3), at('rain', false, 50))
    expect(s.days?.items).toHaveLength(3)
    expect(s.hrs?.items[0].mode).toBe('tight')
    expect(s.now?.nd?.cells[1].k).toBe('Rain')
    const t = wxForecast(box(3, 4), D)
    expect(t.now?.nd).toBeNull()
    expect(t.now?.tfs).toBe(36)
    expect(t.hrs?.items).toHaveLength(5)
  })
  it('storm tint, scene strip, messages, loading', () => {
    expect(wxForecast(box(4, 4), at('storm')).bg).toBe('critC')
    expect(wxForecast(box(4, 4), D, { scene: true }).hrs?.bg).toBe('s1')
    expect(wxForecast(box(4, 4), null, { state: 'notfound', query: 'X' }).msg).toBeTruthy()
    expect(wxForecast(box(4, 3), null, { state: 'loading' }).sk?.boxes[1].h).toBe(56)
    expect(wxForecast(box(4, 4), null, { state: 'loading' }).sk?.boxes[1].h).toBe(74)
  })
})

describe('wxScene', () => {
  const conds: WxCond[] = [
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
  ]
  it('every condition, day and night, draws a sky and (seeded) shapes', () => {
    for (const k of conds)
      for (const n of [false, true]) {
        const s = wxScene(k, n, 164, 164, 5)
        expect(s.sky).toHaveLength(2)
        expect(s.shapes.length).toBeGreaterThan(0)
        expect(wxScene(k, n, 164, 164, 5)).toEqual(s) // same seed, same layout
      }
  })
  it('sun glows by day; night clear has stars + moon; rain falls; snow drifts; fog sways', () => {
    expect(wxScene('clear', false, 164, 164, 1).shapes.some((x) => x.glow)).toBe(true)
    const night = wxScene('clear', true, 344, 164, 1).shapes
    expect(night.some((x) => x.anim?.kind === 'pulse')).toBe(true)
    expect(wxScene('heavy', false, 164, 164, 1).shapes.some((x) => x.anim?.kind === 'fall')).toBe(true)
    expect(wxScene('snow', false, 164, 164, 1).shapes.some((x) => x.anim?.kind === 'snow')).toBe(true)
    expect(wxScene('fog', false, 164, 164, 1).shapes.every((x) => x.anim?.kind === 'fog')).toBe(true)
    expect(wxScene('hail', false, 164, 164, 1).shapes.some((x) => x.anim?.kind === 'snow')).toBe(true)
    expect(wxScene('storm', false, 164, 164, 0).shapes.some((x) => x.anim?.kind === 'snow')).toBe(false)
  })
  it('a fixed text palette, hex / rgba so React Native can paint it', () => {
    expect(WX_TEXT.on).toMatch(/^#/)
    expect(WX_TEXT.onVar).toMatch(/^rgba/)
  })
})
