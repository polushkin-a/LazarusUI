// Steam tiles — canon "Block - Steam Tiles" (tiles.js `LZT.steam.*`). Every Steam tile is one data-driven layout
// (art rect + text box + centre piece + badge / corner / veil), built here from the plugin's data and the tile's
// size so the phone and the PC draw it the same. Pure: the renderer (`SteamTile`) only paints a `SteamVM`.
// Round 16 kept these views (the engine's `steamO` is their copy); its px thresholds pick the cells (`stCells`).

import { nLines } from './tileSizing/nodes'
import { txt } from './text'

/** Game art as Steam ships it: header 460×215, capsule 600×900, hero 3840×1240 (no title), logo PNG. */
export interface SteamArtSet {
  header?: string
  capsule?: string
  hero?: string
  logo?: string
}
export interface SteamGame {
  id: string
  name: string
  art?: SteamArtSet
  /** Total hours played. */
  hours?: number
  /** "Today", "3 Oct" — formatted on the PC. */
  last?: string
  sizeGb?: number
  installed?: boolean
  running?: boolean
  /** Download / update progress 0…100 while one runs. */
  dl?: number
}

/** A colour token of the theme, or the near-white ink set over art (`light`) and its 30% track. */
export type StTok =
  | 'on'
  | 'onVar'
  | 'onPc'
  | 'onPrimary'
  | 'onStatus'
  | 'ok'
  | 'warn'
  | 'crit'
  | 'primary'
  | 'tertiary'
  | 'outline'
  | 's1'
  | 's2'
  | 'pc'
  | 'tc'
  | 'track'
  | 'light'
  | 'lightTrack'

export type ArtKind = 'header' | 'capsule' | 'hero'
export interface StArt {
  x: number
  y: number
  w: number
  h: number
  /** Image to draw; absent → the name gradient with initials (`seed`, `init`). */
  uri?: string
  seed: string
  init: string
  /** Initials size and corner (small fallbacks sit top-left so text can go under them). */
  initFs: number
  initSmall: boolean
  /** Not installed / Steam off / idle: faded and desaturated. */
  dim: number
  /** A bottom scrim from this fraction down (for text over the art). */
  scrim?: number
}
export interface StText {
  eye?: string
  eyeIcon?: string
  eyeTone?: StTok
  /** The game's title over art: its logo PNG when there is one, else the name set large. */
  logo?: string
  logoUri?: string
  logoFs?: number
  title?: string
  titleFs?: number
  titleLines?: number
  big?: string
  bigUnit?: string
  bigTone?: StTok
  bigFs?: number
  sub?: string
  subTone?: StTok
  subFs?: number
  /** Progress 0…100. */
  bar?: number
  barTone?: StTok
  barTrack?: StTok
  barH?: number
  footL?: string
  footR?: string
  act?: { label: string; icon: string; h: number }
}
export interface StBox {
  l: number
  t: number
  r: number
  b: number
  dir: 'row' | 'column'
  justify: 'flex-start' | 'flex-end' | 'center' | 'space-between'
  align: 'flex-start' | 'center' | 'stretch'
  gap: number
  tone: StTok
  center: boolean
  /** The text column grows to fill the box (`flex: 1`) / sizes to its content (beside an avatar stack). */
  grow: boolean
  auto: boolean
}
/** A person's face: photo or initials on a gradient, with their status ring. */
export interface StFace {
  /** The friend's SteamID — a face in a Friends list is its own button (opens that chat). */
  id?: string
  name: string
  img?: string
  init: string
  ring: string
  sub?: string
  subTone: StTok
  dim: boolean
}
export interface StRow {
  title: string
  sub: string
  subTone: StTok
  dim: boolean
  face?: StFace
  /** An achievement: its icon image (`img`) or a glyph on a token square. */
  icon?: { img?: string; glyph: string; bg: StTok; fg: StTok }
  art?: string
}
export interface StCenter {
  dir: 'row' | 'column'
  gap: number
  z: number
  bg: StTok
  fg: StTok
  ring?: string
  face?: StFace
  icon?: string
  iconFs: number
  /** A status dot on the avatar: filled, or hollow when it is only the status we last set. */
  dot?: { tone: StTok; hollow: boolean; z: number; off: number }
  label?: string
  labelFs: number
  sub?: string
  subTone: StTok
  start: boolean
}
export interface StBadge {
  x: number
  y: number
  /** Anchored to the right edge instead of the left. */
  right?: boolean
  bg: StTok
  fg: StTok
  live: boolean
  text?: string
}
export interface SteamVM {
  surface: 's1' | 'pc'
  art?: StArt
  logoOver?: { text: string; uri?: string; fs: number; l: number; r: number; b: number }
  box?: StBox
  text?: StText
  avatars?: { faces: StFace[]; z: number }
  /** Every friend as a face; the grid scrolls. */
  faces?: { list: StFace[]; cols: number; z: number; fs: number; sub: boolean }
  /** `scroll`: every row is there and the list scrolls (Friends); otherwise the rows fit. */
  rows?: { list: StRow[]; h: number; z: number; scroll?: boolean }
  icons?: { list: { img?: string; glyph: string; bg: StTok; fg: StTok }[]; z: number; fs: number }
  opts?: { value: string; label: string; on: boolean; dot: StTok; hollow: boolean }[]
  center?: StCenter
  badge?: StBadge
  corner?: { inset: number; icon: string; bg: StTok; fg: StTok }
  veil?: { z: number; text?: string }
  msg?: { icon: string; title: string; sub?: string }
  /** What a tap on the tile does (the plugin's verb); null = the tile isn't a button (its controls are). */
  tap: string | null
}

export const initials = (n: string) =>
  n
    .split(/[\s&:-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase()

/** Which art a slot gets: a missing hero falls back to the header (its title is baked in), a missing capsule to
 * nothing — a portrait slot can't take a wide image — so it draws the name gradient. */
export const artUri = (g: SteamGame, kind: ArtKind) =>
  kind === 'hero' ? (g.art?.hero ?? g.art?.header) : g.art?.[kind]

export function art(g: SteamGame, kind: ArtKind, x: number, y: number, w: number, h: number, o: Partial<StArt> = {}) {
  const small = !!o.initSmall
  return {
    x,
    y,
    w,
    h,
    uri: artUri(g, kind),
    seed: g.name,
    init: initials(g.name),
    initFs: Math.round(Math.min(w, h) * (small ? 0.22 : 0.38)),
    initSmall: small,
    dim: 1,
    ...o,
  } satisfies StArt
}

export const vm = (o: Partial<SteamVM>): SteamVM => ({ surface: 's1', tap: null, ...o })
export const box = (l: number, t: number, r: number, b: number, o: Partial<StBox> = {}): StBox => ({
  l,
  t,
  r,
  b,
  dir: 'column',
  justify: 'flex-end',
  align: 'flex-start',
  gap: 4,
  tone: 'on',
  center: false,
  grow: false,
  auto: false,
  ...o,
})
export const live = (x: number, text?: string): StBadge => ({ x, y: x, bg: 'ok', fg: 'onStatus', live: true, text })
export const corner = (inset: number, icon: string, bg: StTok = 's1', fg: StTok = 'on') => ({ inset, icon, bg, fg })
export const msg = (tap: string | null, icon: string, title: string, sub?: string) =>
  vm({ msg: { icon, title, sub: sub || undefined }, tap })
/** The header band across the top of a square-ish tile (header art is ≈2.14:1). */
export const band = (W: number) => Math.round(W / 2.14)
/** The cells a Steam tile lays out as, by its real size (the engine's `steamO`, round 15): 100 / 220 / 300 px wide,
 * 100 / 230 / 300 tall — the canon's 1–4 cells at 74 px, and the same look on 52 or 64 px cells. */
export const stCells = (W: number, H: number): [number, number] => [
  W < 100 ? 1 : W < 220 ? 2 : W < 300 ? 3 : 4,
  H < 100 ? 1 : H < 230 ? 2 : H < 300 ? 3 : 4,
]
const playedOf = (g: SteamGame) => txt().hours(g.hours ?? 0)

export type GameState = 'idle' | 'running' | 'launching' | 'updating' | 'notInstalled' | 'steamOff'

/** Game: one game; tap launches (installs when it isn't), hold opens its library page. */
export function steamGame(
  cw: number,
  ch: number,
  W: number,
  H: number,
  o: {
    g: SteamGame
    state: GameState
    caption?: 'hours' | 'last' | 'none'
    session: string
    pct?: number
    speed?: string
    /** The tile's own art pick, over the footprint's (portrait capsule / wide header / big hero). */
    art?: 'capsule' | 'header' | 'hero'
  },
): SteamVM {
  const { g, state: st, session } = o
  const cap = o.caption ?? 'hours'
  const capT = cap === 'hours' ? txt().played(playedOf(g)) : cap === 'last' ? txt().lastPlayed(g.last ?? '') : ''
  const dim = st === 'notInstalled' || st === 'steamOff' ? 0.45 : 1
  const pct = o.pct ?? g.dl ?? 0
  const speed = o.speed ?? ''
  const run = st === 'running'
  const upd = st === 'updating'
  const tap = st === 'notInstalled' ? 'install' : 'launch'
  const offIcon = st === 'notInstalled' ? 'download' : 'power_settings_new'
  const corn = (i: number) => (dim < 1 ? corner(i, offIcon) : undefined)
  const veil =
    st === 'launching'
      ? { z: cw === 1 || ch === 1 ? 34 : 46, text: cw >= 2 && ch >= 2 ? txt().starting : undefined }
      : undefined
  const thinBar = upd ? { box: box(8, 0, 8, 8, { gap: 0 }), text: { bar: pct, barH: 5, barTrack: 's1' as StTok } } : {}
  const rate = `${pct}% · ${speed}`
  const sub = (long: boolean) =>
    run
      ? long
        ? txt().sessionOf(session, playedOf(g))
        : txt().session(session)
      : upd
        ? long
          ? txt().updatingAt(rate)
          : rate
        : st === 'notInstalled'
          ? txt().notInstalled(g.sizeGb ?? 0, long)
          : st === 'steamOff'
            ? txt().steamClosedLong(long)
            : capT
  const common = { tap, veil }
  // 1×1 and 1×2: art only — the game is recognised by its capsule.
  if (cw === 1)
    return vm({
      ...common,
      art: art(g, o.art ?? 'capsule', 0, 0, W, H, { dim }),
      badge: run ? live(6) : undefined,
      corner: corn(6),
      ...thinBar,
    })
  if (ch === 1) {
    const fb = !g.art?.header
    return vm({
      ...common,
      art: art(g, o.art ?? 'header', 0, 0, W, H, { dim, scrim: fb || upd ? 0.3 : undefined, initSmall: fb }),
      ...(fb ? { box: box(12, 8, 12, 9, { tone: 'light', gap: 2 }), text: { title: g.name, titleFs: 14 } } : {}),
      ...(upd
        ? {
            box: box(12, 8, 12, 10, { tone: 'light', gap: 5 }),
            text: { eye: txt().updatingPct(pct), eyeTone: 'light', bar: pct, barH: 5, barTrack: 'lightTrack' },
          }
        : {}),
      badge: run ? live(8, session.replace(/^0:/, '')) : undefined,
      corner: corn(8),
    })
  }
  if (cw >= 4 && ch <= 2)
    return vm({
      ...common,
      art: art(g, o.art ?? 'hero', 0, 0, W, H, { dim, scrim: 0.25, initSmall: true }),
      box: box(16, 12, 16, 14, { tone: 'light', gap: 6 }),
      text: {
        logo: g.name,
        logoUri: g.art?.logo,
        logoFs: 26,
        sub: sub(true),
        subTone: 'light',
        subFs: 13,
        bar: upd ? pct : undefined,
        barTrack: 'lightTrack',
      },
      badge: run ? live(8, txt().playingNow) : undefined,
      corner: corn(8),
    })
  // Round 15: the title is always text under the art (a tall tile's cover crop cut the art's own logo). A tall tile
  // gives the art all but the text; the rest ~47 %. The art is the capsule when its slot is portrait.
  const s0 = sub(false)
  const tl = Math.min(2, nLines(g.name, W - 28, 15))
  const ah =
    H >= 1.4 * W
      ? Math.max(77, H - 30 - tl * 15 * 1.15 - (s0 ? 4 + 12.5 * 1.3 : 0) - (upd ? 9 : 0))
      : Math.round(Math.max(77, H * 0.47))
  return vm({
    ...common,
    art: art(g, o.art ?? (W / ah < 0.9 ? 'capsule' : 'header'), 0, 0, W, ah, { dim }),
    box: box(14, ah + 6, 14, 12, { justify: 'center', gap: 4 }),
    text: {
      title: g.name,
      titleFs: 15,
      titleLines: 2,
      sub: s0,
      subTone: run ? 'ok' : 'onVar',
      bar: upd ? pct : undefined,
      barH: 5,
    },
    badge: run ? live(8, txt().playingNow) : undefined,
    corner: corn(8),
  })
}

/** Now Playing: follows whatever Steam runs. Wide shapes put the hero behind the name, tall ones the capsule. */
export function steamNow(
  cw: number,
  ch: number,
  W: number,
  H: number,
  o: { g?: SteamGame; state: 'running' | 'idle' | 'closed'; session: string; ach?: { n: number; m: number } },
): SteamVM {
  const { state: st, session } = o
  if (st === 'closed' || !o.g) {
    // Steam runs but the tile shows nothing while no game does (its "Without a game: empty").
    const on = st !== 'closed'
    if (cw === 1 && ch === 1)
      return vm({
        center: center({
          icon: 'sports_esports',
          z: 40,
          iconFs: 22,
          fg: 'onVar',
          label: on ? txt().noGame : txt().steamOff,
          labelFs: 11,
        }),
      })
    const row = ch === 1
    return vm({
      center: center({
        icon: 'sports_esports',
        z: row ? 40 : 56,
        iconFs: row ? 22 : 28,
        fg: 'onVar',
        dir: row ? 'row' : 'column',
        gap: row ? 12 : 10,
        start: row,
        label: on ? txt().nothingPlaying : row && cw < 3 ? txt().steamClosed : txt().steamIsClosed,
        labelFs: row ? 14 : 15,
        sub: cw >= 3 || ch >= 3 ? txt().startGame : undefined,
      }),
    })
  }
  const g = o.g
  const idle = st === 'idle'
  const dim = idle ? 0.55 : 1
  const badge = idle ? undefined : live(8, cw >= 4 || (cw >= 2 && ch >= 3) ? txt().playingNow : undefined)
  const ach = o.ach
  const achT = ach ? `${ach.n} / ${ach.m}` : ''
  const achP = ach ? Math.round((ach.n / ach.m) * 100) : undefined
  const last = txt().lastPlayedAt(g.last ?? '')
  const resume = (h = 36) => ({ act: { label: txt().resume, icon: 'play_arrow', h } })
  const play = (i: number) => corner(i, 'play_arrow', 'primary', 'onPrimary')
  if (cw === 1 && ch === 1)
    return vm({
      art: art(g, 'capsule', 0, 0, W, H, { dim }),
      ...(idle ? { corner: play(6), tap: 'resume' } : { badge: live(6) }),
    })
  if (ch === 1)
    return vm({
      art: art(g, 'header', 0, 0, W, H, { dim }),
      ...(idle ? { corner: play(8), tap: 'resume' } : { badge: live(8, session) }),
    })
  if (cw > ch) {
    if (ch === 2)
      return vm({
        art: art(g, 'hero', 0, 0, W, H, { dim, scrim: 0.2, initSmall: true }),
        badge,
        box: box(16, 12, 16, 14, { tone: 'light', gap: 6 }),
        text: idle
          ? { eye: last, eyeTone: 'light', logo: g.name, logoUri: g.art?.logo, logoFs: 24, ...resume() }
          : {
              logo: g.name,
              logoUri: g.art?.logo,
              logoFs: 26,
              sub: txt().sessionAch(session, playedOf(g), ach ? achT : undefined),
              subTone: 'light',
              subFs: 13,
            },
      })
    const ah = Math.round(H * 0.56)
    return vm({
      art: art(g, 'hero', 0, 0, W, ah, { dim, scrim: 0.45, initSmall: true }),
      badge,
      logoOver: { text: g.name, uri: g.art?.logo, fs: 24, l: 16, r: 16, b: H - ah + 12 },
      box: box(16, ah + 10, 16, 14, { justify: 'center', gap: 6 }),
      text: idle
        ? { eye: last, sub: txt().total(playedOf(g)), ...resume(40) }
        : {
            big: session,
            bigUnit: 'session',
            bigFs: 30,
            sub: txt().total(playedOf(g)),
            bar: achP,
            barH: 5,
            footL: ach ? txt().achievements : undefined,
            footR: achT || undefined,
          },
    })
  }
  const ah = Math.round(H * (cw === 2 ? 0.64 : 0.58))
  return vm({
    art: art(g, 'capsule', 0, 0, W, ah, { dim }),
    badge,
    box: box(14, ah + 8, 14, 14, { justify: 'center', gap: 6 }),
    text: idle
      ? { eye: last, title: g.art?.capsule ? undefined : g.name, sub: txt().total(playedOf(g)), ...resume() }
      : {
          big: session,
          bigUnit: cw >= 3 ? 'session' : undefined,
          bigFs: cw >= 3 ? 30 : 24,
          sub: txt().total(playedOf(g)),
          bar: achP,
          barH: 5,
          footL: ach ? (cw >= 3 ? txt().achievements : txt().achShort) : undefined,
          footR: achT || undefined,
        },
  })
}

export type DlState = 'downloading' | 'updating' | 'installing' | 'paused' | 'idle'
const DL: Record<Exclude<DlState, 'idle'>, [string, 'downloading' | 'updating' | 'installing' | 'pausedDl']> = {
  downloading: ['download', 'downloading'],
  updating: ['system_update_alt', 'updating'],
  installing: ['install_desktop', 'installing'],
  paused: ['pause', 'pausedDl'],
}

/** Downloads: the active download / update; tap opens Steam's Downloads. */
export function steamDownloads(
  cw: number,
  ch: number,
  W: number,
  H: number,
  o: {
    g?: SteamGame
    state: DlState
    pct: number
    speed: string
    done: string
    total: string
    queue: number
    /** Just the percentage: no speed, no sizes (the tile's "Details: progress only"). */
    brief?: boolean
  },
): SteamVM {
  if (o.state === 'idle' || !o.g)
    return msg('downloads', 'download_done', txt().nothingDownloading, cw >= 4 ? txt().downloadsHere : undefined)
  const { g, state: st, pct } = o
  const [icon, key] = DL[st]
  const label = txt()[key]
  const col: StTok = st === 'paused' ? 'onVar' : st === 'updating' ? 'tertiary' : 'primary'
  const rate = st === 'paused' ? txt().pausedDl : o.brief ? '' : o.speed
  const badge: StBadge | undefined = o.queue
    ? {
        x: 8,
        y: 8,
        right: true,
        bg: 's1',
        fg: 'on',
        live: false,
        text: txt().inQueue(o.queue, cw >= 4),
      }
    : undefined
  const tap = 'downloads'
  if (ch === 1) {
    const aw = Math.round(cw >= 4 ? H * 2.14 : H * 0.76)
    return vm({
      tap,
      art: art(g, cw >= 4 ? 'header' : 'capsule', 0, 0, aw, H),
      box: box(aw + 12, 9, 14, 10, { justify: 'center', gap: 5 }),
      text: {
        eye: cw >= 4 ? label : `${pct}%`,
        eyeIcon: icon,
        eyeTone: col,
        title: g.name,
        titleFs: 13.5,
        bar: pct,
        barTone: col,
        barH: 5,
        footR: cw >= 4 ? (rate ? `${pct}% · ${rate}` : `${pct}%`) : undefined,
      },
    })
  }
  if (cw >= 4) {
    const ah = Math.round(H * 0.475)
    const more = o.brief
      ? ''
      : st === 'installing'
        ? txt().ofTotal(o.total)
        : st === 'updating'
          ? txt().patchOf(o.total)
          : ''
    return vm({
      tap,
      art: art(g, 'hero', 0, 0, W, ah, { scrim: 0.1 }),
      badge,
      box: box(16, ah + 8, 16, 14, { justify: 'center', gap: 5 }),
      text: {
        eye: label + more,
        eyeIcon: icon,
        eyeTone: col,
        title: g.name,
        titleFs: 15,
        bar: pct,
        barTone: col,
        footL: o.brief ? `${pct}%` : `${pct}% · ${o.done} / ${o.total}`,
        footR: rate,
      },
    })
  }
  const ah = band(W)
  return vm({
    tap,
    art: art(g, 'header', 0, 0, W, ah),
    badge,
    box: box(14, ah + 6, 14, 12, { justify: 'center', gap: 4 }),
    text: {
      eye: label,
      eyeIcon: icon,
      eyeTone: col,
      title: g.name,
      titleFs: 14,
      bar: pct,
      barTone: col,
      barH: 5,
      footL: `${pct}%`,
      footR: rate,
    },
  })
}

/** The centre piece (an avatar or glyph in a circle, with a label beside or under it). */
export const center = (o: Partial<StCenter>): StCenter => ({
  dir: 'column',
  gap: 6,
  z: 40,
  bg: 's2',
  fg: 'on',
  iconFs: 22,
  labelFs: 12,
  subTone: 'onVar',
  start: false,
  ...o,
})
