// Weather on the sizing engine, real px (canon round 15 `wxNow` / `wxSeries`, round 16 `wxFore` / `wxDayCols` from
// the boards). Every shape; the view picks now (the forecast on big tiles), the hours or the days.
import { each, type Kind } from './kind'
import { I, R, T, type TileNode, tw } from './nodes'
import {
  type WeatherData,
  cells,
  chip,
  city,
  cols,
  dayCols,
  days,
  deg,
  grid,
  head,
  list,
  tap0,
  wxGC,
  type WxHourRow,
} from './wxParts'

const BIG = { mono: true, fw: 700, ls: -0.07, big: true } as const
const VAR = 'var(--on-var)'

/** Round 16 (the board's Forecast, 4×4 / 4×3 / 3×4): the now head (feels · wind on the right when wide), the hours in
 * a panel, the week's rows (today's bar carries a dot at the temperature now), the details when the whole week fits. */
function fore(W: number, H: number, d: WeatherData, r: number): TileNode[] {
  const p = 12
  const w1 = W - 2 * p
  const tt = deg(d.t)
  const tfs = 36
  const side = W >= 300 ? 72 : 0
  const x1 = p + 44 + 10
  const ttw = tw(tt, tfs, true) * 0.93 + 6
  const hh = tfs * 1.05 + 2 + 15.6 + 2 + 14.4
  const out: TileNode[] = [
    ...chip(p, p + 4, 44, d.g),
    T(x1, p, ttw, tfs * 1.05, tt, { ...BIG, fs: tfs, fit: false }),
    T(x1 + ttw + 4, p + 6, W - p - side - x1 - ttw - 4, 16, `${deg(d.hi)} / ${deg(d.lo)}`, {
      mono: true,
      fs: 12,
      c: VAR,
    }),
    T(x1, p + tfs * 1.05 + 2, W - p - side - x1, 15.6, d.cond, { fs: 13, fw: 700 }),
    T(x1, p + tfs * 1.05 + 19.6, W - p - side - x1, 14.4, city(d), { fs: 11.5, c: VAR }),
  ]
  if (side)
    (
      [
        ['Feels', deg(d.feels)],
        ['Wind', d.wind, 'air'],
      ] as [string, string, string?][]
    ).forEach(([k, v, g], i) => {
      const yy = p + i * 36
      out.push(T(W - p - side, yy, side, 13.2, k, { fs: 11, c: VAR, ta: 'right' }))
      if (g) out.push(I(W - p - tw(k, 11) - 18, yy, 14, g, VAR))
      out.push(T(W - p - side, yy + 14.5, side, 16, v, { mono: true, fs: 13, fw: 700, ta: 'right' }))
    })
  // Sizes first: the hours panel, the day rows, the details (only when the whole week fits); what is left goes evenly
  // into the gaps.
  const y0 = p + hh
  const ph = H - y0 - p >= 240 ? 92 : 66
  const rain = ph >= 90
  const room0 = H - p - y0 - 10 - ph - 8
  const all = d.days.length
  const n = Math.max(0, Math.min(all, Math.floor(room0 / 23)))
  const dc = cells(d).filter((q) => !side || (q[0] !== 'Feels' && q[0] !== 'Wind'))
  const detH = n === all ? grid(0, 0, w1, 999, dc, 2, 15, true).h : 0
  const rh = n ? Math.min(n === all ? 40 : 34, (room0 - (detH && room0 - n * 40 >= detH + 18 ? detH + 18 : 0)) / n) : 0
  const det = detH > 0 && room0 - n * rh >= detH + 18
  const ex = n === all ? Math.max(0, room0 - n * rh - (det ? detH + 18 : 0)) : 0
  const gp = ex / (det ? 3 : 2)
  let y = y0 + 10 + gp
  const hn = Math.max(1, Math.min(d.hours.length, Math.floor((w1 - 16) / 46)))
  const hw = (w1 - 16) / hn
  out.push(R(p, y, w1, ph, 'var(--s2)', 14))
  const hb = 13.2 + 4 + 22 + (rain ? 15 : 3) + 16
  const hy = y + (ph - hb) / 2
  d.hours.slice(0, hn).forEach(([t, v, g, rr], i) => {
    const xx = p + 8 + i * hw
    out.push(
      T(xx, hy, hw, 13.2, t, { fs: 11, fw: i ? 600 : 800, c: i ? VAR : 'var(--on)', ta: 'center' }),
      I(xx + (hw - 22) / 2, hy + 17.2, 22, g, wxGC(g)),
    )
    if (rain && rr >= 20)
      out.push(T(xx, hy + 40.2, hw, 13, `${rr}%`, { mono: true, fs: 11, fw: 700, c: 'var(--primary)', ta: 'center' }))
    out.push(T(xx, hy + hb - 16, hw, 16, deg(v), { mono: true, fs: 13, fw: 700, ta: 'center' }))
  })
  y += ph + 8 + gp
  const lo0 = Math.min(...d.days.map((q) => q[3]))
  const rng = Math.max(1, Math.max(...d.days.map((q) => q[2])) - lo0)
  const bx = p + 108
  const bw = w1 - 108 - 38
  d.days.slice(0, n).forEach(([dn, g, hi, lo], i) => {
    const yy = y + i * rh
    const cy = yy + rh / 2
    out.push(
      T(p, yy, 50, rh, dn, { fs: 13, fw: i ? 600 : 800 }),
      I(p + 52, cy - 9, 18, g, wxGC(g)),
      T(p + 74, yy, 28, rh, deg(lo), { mono: true, fs: 12, c: VAR, ta: 'right' }),
      R(bx, cy - 2.5, bw, 5, 'var(--track)', 2.5),
      R(
        bx + (bw * (lo - lo0)) / rng,
        cy - 2.5,
        (bw * (hi - lo)) / rng,
        5,
        'linear-gradient(90deg, var(--tertiary), var(--primary))',
        2.5,
      ),
      T(W - p - 32, yy, 32, rh, deg(hi), { mono: true, fs: 13, fw: 700, ta: 'right' }),
    )
    if (i === 0) {
      const tx = bx + bw * Math.max(0, Math.min(1, (d.t - lo0) / rng))
      out.push(R(tx - 6, cy - 6, 12, 12, 'var(--on)', 6, { sh: '0 0 0 2px var(--s1)' }))
    }
  })
  if (det) {
    const yd = y + n * rh + gp
    out.push(R(p, yd + 8, w1, 1, 'var(--outline)', 0), ...grid(p, yd + 18, w1, detH, dc, 2, 15, true).out)
  }
  return [...out, tap0(W, H, r)]
}

/** Weather now: 1×1 chip + temperature · 1-wide the column (details under it when tall) · 1-high chip · temperature +
 * condition / city · bigger the now block, the details in two columns, the hours (and the week) when tall, the city at
 * the foot; side by side when wide; the forecast from 240 × 330. */
function now(W: number, H: number, d: WeatherData, r: number): TileNode[] {
  const out: TileNode[] = []
  const cityT = city(d)
  const hl = `${deg(d.hi)} / ${deg(d.lo)}`
  const det = cells(d)
  if (W < 100 && H < 100) {
    const z = Math.min(28, H - 32)
    const tf = Math.min(22, (H - z - 10) / 1.1)
    const y0 = (H - z - 4 - tf * 1.1) / 2
    return [
      ...chip((W - z) / 2, y0, z, d.g),
      T(2, y0 + z + 4, W - 4, tf * 1.1, deg(d.t), { ...BIG, fs: tf, ta: 'center', fit: false }),
      tap0(W, H, r),
    ]
  }
  if (W < 100) {
    const z = 40
    const h0 = z + 8 + 30.8 + 4 + 13.8 + 2 + 13.2
    const nd = Math.max(0, Math.min(det.length, Math.floor((H - 24 - h0 - 8) / 34)))
    let y = 12 + (H - 24 - h0 - (nd ? 8 + nd * 34 : 0)) / 2
    out.push(...chip((W - z) / 2, y, z, d.g))
    y += z + 8
    out.push(T(2, y, W - 4, 30.8, deg(d.t), { ...BIG, fs: 28, ta: 'center' }))
    y += 30.8 + 4
    out.push(T(4, y, W - 8, 13.8, d.cond, { fs: 11.5, fw: 700, ta: 'center' }))
    y += 13.8 + 2
    out.push(T(4, y, W - 8, 13.2, hl, { mono: true, fs: 11, c: VAR, ta: 'center' }))
    y += 13.2 + 8
    for (const [k, v] of det.slice(0, nd)) {
      out.push(
        T(4, y, W - 8, 13.2, k, { fs: 11, c: VAR, ta: 'center' }),
        T(2, y + 14, W - 4, 16, v, { mono: true, fs: 13, fw: 700, ta: 'center' }),
      )
      y += 34
    }
    return [...out, tap0(W, H, r)]
  }
  if (H < 100) {
    const z = W >= 150 ? 40 : 28
    const px = W >= 150 ? 12 : 10
    const x1 = px + z + 10
    const sd = W >= 300 ? det.slice(0, 2) : []
    const sw = sd.length ? 84 : 0
    const tt = deg(d.t)
    const ttw = tw(tt, 26, true) * 0.93 + 4
    const y0 = (H - 27.3 - 2 - 13.8) / 2
    // No room beside the temperature: the condition takes the city's line.
    const cw = W - x1 - ttw - 4 - px - sw
    out.push(...chip(px, (H - z) / 2, z, d.g), T(x1, y0, ttw, 27.3, tt, { ...BIG, fs: 26, fit: false }))
    if (cw >= 40) out.push(T(x1 + ttw + 4, y0, cw, 27.3, d.cond, { fs: 12.5, fw: 700 }))
    out.push(T(x1, y0 + 29.3, W - x1 - px - sw, 13.8, cw >= 40 ? cityT : d.cond, { fs: 11.5, c: VAR }))
    sd.forEach(([k, v], i) => {
      const yy = (H - 60) / 2 + i * 30
      out.push(
        T(W - px - sw, yy, sw, 13.2, k, { fs: 11, c: VAR, ta: 'right' }),
        T(W - px - sw, yy + 13, sw, 16, v, { mono: true, fs: 13, fw: 700, ta: 'right' }),
      )
    })
    return [...out, tap0(W, H, r)]
  }
  if (Math.min(W, H) >= 240 && Math.max(W, H) >= 330) return fore(W, H, d, r)
  const wide = W >= 1.6 * H
  const p = W >= 300 || H >= 300 ? 14 : 12
  const tfs = Math.round(Math.max(34, Math.min(72, (wide ? W * 0.45 : W) * 0.2, H * 0.22)))
  const z = Math.round(Math.max(40, Math.min(64, tfs * 1.1)))
  const nh = Math.max(z, tfs * 1.05 + 4 + 15.6 + 2 + 14.4)
  const nowB = (x: number, y: number, w: number) => {
    const x1 = x + z + 10
    out.push(
      ...chip(x, y, z, d.g),
      // Fitted, unlike the canon's (fit: false): its 34 px floor ran out of a 2×2 at cell 52.
      T(x1, y, w - z - 10, tfs * 1.05, deg(d.t), { ...BIG, fs: tfs }),
      T(x1, y + tfs * 1.05 + 4, w - z - 10, 15.6, d.cond, { fs: 13, fw: 700 }),
      T(x1, y + tfs * 1.05 + 21.6, w - z - 10, 14.4, hl, { mono: true, fs: 12, c: VAR }),
    )
  }
  // Under 130 wide the city drops its pin (the canon's clipped "Lisbon · PT" at cell 52).
  const pin = W >= 130 ? 19 : 0
  const foot = (y: number) => {
    if (pin) out.push(I(p, y + 1, 14, 'location_on', VAR))
    out.push(T(p + pin, y, W - 2 * p - pin, 16, cityT, { fs: 11.5, c: VAR }))
  }
  if (wide) {
    const lw = (W - 2 * p) * 0.45
    const y0 = (H - nh - 22) / 2
    nowB(p, y0, lw)
    foot(y0 + nh + 6)
    out.push(...grid(p + lw + 14, p, W - 2 * p - lw - 14, H - 2 * p, det, 2, 15).out)
    return [...out, tap0(W, H, r)]
  }
  // Stacked top-down, no hole in the middle: now · details · hours (when tall) · the week (very tall) · the city.
  const fy = H - p - 16
  const y1 = p + nh + 14
  const room = fy - 10 - y1
  const hrsH = H >= 1.3 * W && room >= 190 ? 70 : 0
  nowB(p, p, W - 2 * p)
  const gr = grid(p, y1, W - 2 * p, room - (hrsH ? hrsH + 16 : 0), det, 2, W >= 250 ? 16 : 14, true)
  out.push(...gr.out)
  if (hrsH)
    out.push(
      R(p, y1 + gr.h + 14, W - 2 * p, 1, 'var(--outline)', 0),
      ...cols(p, y1 + gr.h + 22, W - 2 * p, hrsH, d.hours),
    )
  const y3 = y1 + gr.h + (hrsH ? 22 + hrsH + 14 : 14)
  const rest = fy - 10 - y3
  if (hrsH && rest >= 130)
    out.push(
      R(p, y3, W - 2 * p, 1, 'var(--outline)', 0),
      ...days(p, y3 + 8, W - 2 * p, Math.min(rest - 8, d.days.length * 40), d.days),
    )
  foot(fy)
  return [...out, tap0(W, H, r)]
}

/** Hourly / daily: 1-high a row of columns · 1-wide a list · bigger the head over columns (wide) or a list; the daily
 * board's columns (round 16) on wide tiles from 140 tall. */
function series(W: number, H: number, d: WeatherData, r: number, isDays: boolean): TileNode[] {
  const s: WxHourRow[] = isDays ? d.days.map(([dn, g, hi, , rr]) => [dn, hi, g, rr]) : d.hours
  const p = W < 100 ? 8 : 12
  if (H < 100) return [...cols(p, 4, W - 2 * p, H - 8, s), tap0(W, H, r)]
  if (W < 100)
    return [
      ...list(
        p,
        p,
        W - 2 * p,
        H - 2 * p,
        s.map((q) => [q[0], q[1], q[2], 0]),
      ),
      tap0(W, H, r),
    ]
  if (isDays && W >= 1.6 * H && H >= 140) return [...dayCols(p, p, W - 2 * p, H - 2 * p, d.days), tap0(W, H, r)]
  const y = p + 18 + 10
  const h = H - p - y
  const body =
    W >= 1.6 * H && h < 120
      ? cols(p, y, W - 2 * p, h, s)
      : isDays
        ? days(p, y, W - 2 * p, h, d.days)
        : list(p, y, W - 2 * p, h, s)
  return [...head(p, p, W - 2 * p, d), ...body, tap0(W, H, r)]
}

const SHAPES = [
  'square:52:52',
  'square:114:114',
  'square:176:176',
  'wide:114:52',
  'wide:176:114',
  'wide:238:114',
  'strip:176:52',
  'strip:238:52',
  'tall:52:114',
  'tall:114:176',
  'tall:114:238',
  'column:52:176',
]
export const WEATHER: Kind<WeatherData> = {
  name: 'Weather',
  grow: 'stretch',
  d: {
    view: 'now',
    place: 'Lisbon',
    cc: 'PT',
    upd: '14:05',
    t: 21,
    feels: 19,
    cond: 'Partly cloudy',
    g: 'partly_cloudy_day',
    hi: 24,
    lo: 15,
    rain: 40,
    wind: '14 km/h',
    hum: 62,
    rise: '07:12',
    set: '20:41',
    hours: [
      ['Now', 21, 'partly_cloudy_day', 0],
      ['15', 22, 'sunny', 0],
      ['16', 22, 'sunny', 0],
      ['17', 21, 'partly_cloudy_day', 10],
      ['18', 19, 'cloud', 20],
      ['19', 18, 'rainy', 40],
      ['20', 17, 'rainy', 60],
      ['21', 16, 'cloud', 20],
      ['22', 15, 'cloud', 10],
      ['23', 15, 'bedtime', 0],
    ],
    days: [
      ['Today', 'partly_cloudy_day', 24, 15, 40],
      ['Fri', 'sunny', 26, 16, 0],
      ['Sat', 'rainy', 20, 14, 70],
      ['Sun', 'cloud', 19, 13, 30],
      ['Mon', 'sunny', 23, 14, 0],
      ['Tue', 'partly_cloudy_day', 22, 15, 10],
      ['Wed', 'rainy', 18, 12, 80],
    ],
  },
  layouts: each('wx', SHAPES),
  real: (W, H, d, c) =>
    d.view === 'hours' || d.view === 'days' ? series(W, H, d, c.R, d.view === 'days') : now(W, H, d, c.R),
}
