// Weather scene backgrounds — canon "Block - Weather Tiles" §00 (tiles.js `wxScene`): a sky gradient plus plain
// shapes (sun, moon, stars, clouds, rain, snow, fog) in a FIXED weather palette, the same in every app palette and
// in light / dark. Text on a scene is fixed white. Shapes are boxes so React Native draws them as Views; the
// renderer animates `anim` (and stops it under Reduce motion).
import { oklch, oklcha } from '@lazarus-ui/core'

export type WxCond =
  | 'clear'
  | 'partly'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy'
  | 'snow'
  | 'sleet'
  | 'storm'
  | 'hail'

export interface WxShape {
  l: number
  t: number
  w: number
  h: number
  /** Corner radius, px; null = a circle. */
  r: number | null
  /** A solid colour, or `glow` (the sun's halo: a radial fade of `bg`). */
  bg: string
  glow?: boolean
  op: number
  /** Rotation, degrees. */
  rot: number
  anim: { kind: 'fall' | 'snow' | 'fog' | 'pulse'; dur: number; delay: number } | null
}

export interface WxScene {
  /** Top → bottom sky gradient. */
  sky: [string, string]
  shapes: WxShape[]
}

const C = (L: number, c: number, h: number) => oklch(L / 100, c, h)
const SKY = {
  clear: [C(64, 0.12, 238), C(46, 0.13, 252)],
  clearN: [C(30, 0.07, 272), C(17, 0.05, 275)],
  overcast: [C(58, 0.02, 250), C(42, 0.025, 252)],
  overcastN: [C(36, 0.02, 255), C(22, 0.02, 258)],
  fog: [C(64, 0.012, 240), C(48, 0.015, 245)],
  fogN: [C(38, 0.01, 250), C(24, 0.012, 252)],
  rain: [C(48, 0.045, 245), C(32, 0.045, 250)],
  rainN: [C(32, 0.04, 255), C(19, 0.035, 258)],
  heavy: [C(40, 0.045, 248), C(25, 0.045, 254)],
  snow: [C(62, 0.04, 238), C(44, 0.05, 248)],
  snowN: [C(38, 0.04, 255), C(22, 0.04, 258)],
  storm: [C(32, 0.06, 285), C(18, 0.05, 290)],
} satisfies Record<string, [string, string]>
/** The scene's fixed colours (tiles.js WX_C). */
export const WX_C = {
  white: C(98, 0, 0),
  sun: C(88, 0.16, 85),
  moon: C(95, 0.03, 90),
  cloudD: C(96, 0.01, 240),
  cloudG: C(74, 0.015, 250),
  cloudR: C(58, 0.03, 250),
  cloudN: C(46, 0.03, 262),
  cloudS: C(40, 0.04, 284),
  drop: C(86, 0.06, 228),
  ice: C(95, 0.02, 220),
}
/** Theme tokens a scene overrides so the text reads on the sky (tiles.js WX_TEXT). */
export const WX_TEXT = {
  on: WX_C.white,
  onVar: oklcha(0.98, 0, 0, 0.74),
  primary: WX_C.drop,
  warn: WX_C.sun,
  crit: oklch(0.8, 0.14, 28),
  tertiary: WX_C.sun,
  track: 'rgba(255, 255, 255, 0.24)',
  s1: 'rgba(0, 0, 0, 0.22)',
}

/** The scene for condition `k` (`n` = night) on a W×H px tile; `seed` keeps each tile's random layout stable. */
export function wxScene(k: WxCond, n: boolean, W: number, H: number, seed: number): WxScene {
  let s0 = seed || 7
  const rnd = () => {
    s0 = (s0 * 9301 + 49297) % 233280
    return s0 / 233280
  }
  const sh: WxShape[] = []
  const S = (l: number, t: number, w: number, h: number, o: Partial<WxShape> = {}) =>
    sh.push({
      l: Math.round(l),
      t: Math.round(t),
      w: Math.round(w),
      h: Math.round(h),
      r: null,
      bg: 'transparent',
      op: 1,
      rot: 0,
      anim: null,
      ...o,
    })
  const cloud = (cx: number, cy: number, s: number, bg: string, op: number) => {
    S(cx - s * 1.05, cy - s * 0.1, s * 2.1, s * 0.62, { r: Math.round(s * 0.31), bg, op })
    S(cx - s * 0.95, cy - s * 0.55, s * 1.05, s * 1.05, { bg, op })
    S(cx - s * 0.35, cy - s * 0.95, s * 1.3, s * 1.3, { bg, op })
    S(cx + s * 0.35, cy - s * 0.45, s * 0.85, s * 0.85, { bg, op })
  }
  const m = Math.min(W, H)
  const sun = () => {
    const z = m * 1.15
    S(W - z * 0.62, -z * 0.42, z, z, { bg: WX_C.sun, glow: true, op: 0.5 })
    S(W - z * 0.29, -z * 0.09, z * 0.34, z * 0.34, { bg: WX_C.sun, op: 0.95 })
  }
  const stars = (c: number) => {
    for (let i = 0; i < Math.min(12, c); i++) {
      const z = 1.5 + rnd() * 2
      S(rnd() * W, rnd() * H * 0.7, z, z, {
        bg: WX_C.white,
        op: 0.35 + rnd() * 0.45,
        anim: { kind: 'pulse', dur: 2.4 + rnd() * 2, delay: -rnd() * 3 },
      })
    }
  }
  const moon = (top: string) => {
    const z = m * 0.36
    S(W - z * 1.35, z * 0.3, z, z, { bg: WX_C.moon, op: 0.95 })
    S(W - z * 1.12, z * 0.18, z, z, { bg: top, op: 1 })
  }
  const clouds = (bg: string, op: number, rows: number) => {
    const c = Math.min(3, Math.max(2, Math.round(W / 130)))
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < c; i++)
        cloud(
          ((i + 0.5 + (r % 2) * 0.5) * W) / c + (rnd() - 0.5) * 20,
          H * (0.12 + r * 0.16) + rnd() * 8,
          Math.min(46, m * 0.22) * (0.8 + rnd() * 0.4),
          bg,
          op * (1 - r * 0.2),
        )
  }
  const rain = (c: number, len: number, op: number, heavy: boolean) => {
    const n0 = Math.min(heavy ? 14 : 11, Math.round(W / (heavy ? 22 : 30)) + 4)
    for (let i = 0; i < Math.round(n0 * c); i++)
      S(rnd() * (W + H * 0.3), -H - rnd() * H, heavy ? 2.5 : 2, len * (0.7 + rnd() * 0.6), {
        r: 2,
        bg: WX_C.drop,
        op: op * (0.6 + rnd() * 0.4),
        rot: 14,
        anim: { kind: 'fall', dur: (heavy ? 0.55 : 0.9) + rnd() * 0.4, delay: -rnd() * 2 },
      })
  }
  const snow = (c: number, col?: string) => {
    for (let i = 0; i < Math.min(12, c); i++) {
      const z = 3 + rnd() * 4
      S(rnd() * W, -H - rnd() * H, z, z, {
        bg: col || WX_C.white,
        op: 0.55 + rnd() * 0.35,
        anim: { kind: 'snow', dur: 6 + rnd() * 5, delay: -rnd() * 10 },
      })
    }
  }
  const fog = () => {
    for (let i = 0; i < 4; i++)
      S(-W * 0.2 + rnd() * W * 0.2, H * (0.25 + i * 0.18), W * 1.3, Math.max(10, H * 0.09), {
        r: 999,
        bg: WX_C.white,
        op: 0.14,
        anim: { kind: 'fog', dur: 9 + i * 2, delay: -i * 2 },
      })
  }
  const sky = (key: keyof typeof SKY) => SKY[key]
  let s: [string, string]
  if (k === 'clear' || k === 'partly') {
    s = sky(n ? 'clearN' : 'clear')
    if (n) {
      stars(Math.round((W * H) / (k === 'clear' ? 1400 : 2400)))
      moon(s[0])
    } else sun()
    if (k === 'partly') clouds(n ? WX_C.cloudN : WX_C.cloudD, n ? 0.9 : 0.92, 1)
  } else if (k === 'overcast') {
    s = sky(n ? 'overcastN' : 'overcast')
    clouds(n ? WX_C.cloudN : WX_C.cloudG, 0.85, 2)
  } else if (k === 'fog') {
    s = sky(n ? 'fogN' : 'fog')
    fog()
  } else if (k === 'drizzle' || k === 'rain' || k === 'heavy') {
    s = sky(k === 'heavy' ? 'heavy' : n ? 'rainN' : 'rain')
    clouds(n ? WX_C.cloudN : WX_C.cloudR, 0.9, k === 'heavy' ? 2 : 1)
    rain(k === 'drizzle' ? 0.6 : 1, k === 'heavy' ? 20 : 14, k === 'drizzle' ? 0.4 : 0.55, k === 'heavy')
  } else if (k === 'snow') {
    s = sky(n ? 'snowN' : 'snow')
    clouds(n ? WX_C.cloudN : WX_C.cloudG, 0.8, 1)
    snow(Math.round((W * H) / 900))
  } else if (k === 'sleet') {
    s = sky(n ? 'rainN' : 'rain')
    clouds(n ? WX_C.cloudN : WX_C.cloudR, 0.9, 1)
    rain(0.5, 12, 0.5, false)
    snow(Math.min(6, Math.round((W * H) / 3600)), WX_C.ice)
  } else {
    s = sky('storm')
    clouds(WX_C.cloudS, 0.95, 2)
    rain(1, 18, 0.55, true)
    if (k === 'hail') snow(Math.min(6, Math.round((W * H) / 3200)), WX_C.ice)
  }
  return { sky: s, shapes: sh }
}
