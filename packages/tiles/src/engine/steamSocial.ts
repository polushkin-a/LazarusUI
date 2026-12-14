// Steam tiles, part two — the people / status / numbers tiles of canon "Block - Steam Tiles", and `steamVM`, which
// turns a Steam plugin payload into the layout for the tile's size. Geometry primitives live in steamLayout.ts.
import {
  art,
  band,
  box,
  center,
  corner,
  type DlState,
  type GameState,
  msg,
  type StFace,
  type SteamGame,
  type SteamVM,
  type StTok,
  steamDownloads,
  steamGame,
  steamNow,
  vm,
} from './steamLayout'

export type SteamStatus = 'online' | 'ingame' | 'away' | 'busy' | 'snooze' | 'invisible' | 'offline'
const SBOX: Record<SteamStatus, [StTok, string]> = {
  online: ['ok', 'Online'],
  ingame: ['ok', 'In game'],
  away: ['warn', 'Away'],
  busy: ['crit', 'Busy'],
  snooze: ['warn', 'Snooze'],
  invisible: ['onVar', 'Invisible'],
  offline: ['outline', 'Offline'],
}
const ORDER: Record<SteamStatus, number> = {
  ingame: 0,
  online: 1,
  busy: 2,
  away: 3,
  snooze: 3,
  invisible: 4,
  offline: 4,
}
export const STATUS_CYCLE = ['online', 'away', 'invisible', 'offline'] as const

export interface SteamPerson {
  id: string
  name: string
  avatar?: string
  status: SteamStatus
  /** The game they're in, and its header art. */
  game?: string
  gameArt?: string
  /** "2 h ago" — when an offline friend was last online. */
  ago?: string
}

/** A status ring around an avatar (a gap of the tile surface, then the colour); offline is a thin outline. `var(--x)`
 * names a token — the renderer resolves them. */
export const ringOf = (s: SteamStatus, gap = 3, w = 3) =>
  s === 'offline'
    ? `0 0 0 ${gap}px var(--s1), 0 0 0 ${gap + 2}px var(--outline)`
    : `0 0 0 ${gap}px var(--s1), 0 0 0 ${gap + w}px var(--${SBOX[s][0]})`
const face = (p: SteamPerson, gap?: number, w?: number): StFace => ({
  id: p.id,
  name: p.name,
  img: p.avatar,
  init: p.name.slice(0, 1).toUpperCase(),
  ring: ringOf(p.status, gap, w),
  sub:
    p.status === 'ingame'
      ? p.game
      : p.status === 'offline'
        ? `Offline${p.ago ? ` · ${p.ago}` : ''}`
        : SBOX[p.status][1],
  subTone: p.status === 'ingame' ? 'ok' : 'onVar',
  dim: p.status === 'offline',
})

/** A key-only tile without a key: the whole tile is a --pc button into Integrations → Steam. */
export function needKey(cw: number, ch: number, what: string): SteamVM {
  const one = cw === 1 && ch === 1
  const row = cw >= 2 && ch === 1
  const wide = cw >= 4
  return vm({
    surface: 'pc',
    tap: 'setup',
    center: center({
      z: one ? 38 : wide ? 64 : 48,
      iconFs: one ? 20 : wide ? 32 : 24,
      bg: 's1',
      fg: 'primary',
      icon: 'key',
      dir: row ? 'row' : 'column',
      gap: row ? 12 : 8,
      start: row,
      label: one ? 'Add key' : 'Add a Web API key',
      labelFs: one ? 11.5 : wide ? 17 : 14,
      sub: one ? undefined : what,
      subTone: 'onPc',
    }),
  })
}

/** Status: set your Steam status. 1×1 / 2×1 cycle on tap; 2×2 offers all four. Without a key we only know the
 * status we last set — its dot is hollow. */
export function steamStatus(
  cw: number,
  ch: number,
  H: number,
  o: { status: SteamStatus; key: boolean; me: SteamPerson },
): SteamVM {
  const { status: s, key } = o
  const [c, lab] = SBOX[s]
  if (cw >= 2 && ch >= 2)
    return vm({
      box: box(8, 8, 8, 8, { justify: 'flex-start', align: 'stretch', gap: 0 }),
      opts: STATUS_CYCLE.map((k) => ({
        value: k,
        label: SBOX[k][1],
        on: k === s,
        dot: k === 'offline' ? 'onVar' : SBOX[k][0],
        hollow: (k === s && !key) || k === 'offline',
      })),
    })
  // Sized from the tile, not fixed: on a 66 px phone cell the canon's 38 px avatar + 6 px ring + label overflow.
  const wide = cw >= 2
  const z = wide ? Math.min(44, Math.round(H * 0.56)) : Math.round(H * 0.44)
  const me = { ...face({ ...o.me, status: s }, 2, wide ? 3 : 2), sub: undefined }
  const dot = { tone: c, hollow: !key, z: wide ? 12 : 10, off: -2 }
  const common = { face: me, z, ring: me.ring, iconFs: Math.round(z * 0.45), label: lab, dot }
  return vm({
    tap: 'cycle',
    center: wide
      ? center({
          ...common,
          dir: 'row',
          gap: 12,
          start: true,
          labelFs: 15,
          sub: key ? 'Tap to change' : 'Last set here',
        })
      : center({ ...common, gap: Math.round(H * 0.09), labelFs: 11 }),
  })
}

/** Friend: one person — avatar, status ring, the game they're in. Tap opens chat. */
export function steamFriend(cw: number, ch: number, W: number, H: number, f: SteamPerson): SteamVM {
  const ig = f.status === 'ingame'
  const fc = face(f)
  const tap = 'chat'
  if (cw === 1 && ch === 1)
    return vm({
      tap,
      center: center({ face: fc, z: 38, ring: fc.ring, gap: 9, label: f.name, labelFs: 11 }),
      corner: ig ? corner(4, 'sports_esports', 'ok', 'onStatus') : undefined,
    })
  if (ch === 1)
    return vm({
      tap,
      center: center({
        face: fc,
        z: 44,
        ring: fc.ring,
        dir: 'row',
        gap: 14,
        start: true,
        label: f.name,
        labelFs: 15,
        sub: fc.sub,
        subTone: fc.subTone,
      }),
    })
  // The game's art band only from 150 px tall (`steamO`): under it the face and the lines fill the tile.
  if (ig && H >= 150) {
    const g: SteamGame = { id: '', name: f.game ?? '', art: { header: f.gameArt } }
    return vm({
      tap,
      art: art(g, 'header', 0, 0, W, Math.min(band(W), 77, H * 0.47), { scrim: 0.3 }),
      center: center({
        face: fc,
        z: 52,
        ring: fc.ring,
        gap: 8,
        label: f.name,
        labelFs: 15,
        sub: `In ${f.game}`,
        subTone: 'ok',
      }),
    })
  }
  return vm({
    tap,
    center: center({
      face: fc,
      z: Math.max(24, Math.min(56, W - 28, H - 60)),
      ring: fc.ring,
      gap: 10,
      label: f.name,
      labelFs: 15,
      sub: fc.sub,
      subTone: fc.subTone,
    }),
  })
}

/** Friends: a group, in game › online › away › offline, "+N" when it overflows. Faces on short tiles, rows on tall. */
export function steamFriends(cw: number, ch: number, H: number, people: SteamPerson[]): SteamVM {
  const list = [...people].sort((a, b) => ORDER[a.status] - ORDER[b.status])
  const on = list.filter((f) => f.status !== 'offline').length
  const ig = list.filter((f) => f.status === 'ingame').length
  if (!on && cw * ch <= 4) return msg('chat', 'bedtime', "Everyone's offline")
  const eye = {
    eye: on ? `${on} online${ig ? ` · ${ig} in game` : ''}` : "Everyone's offline",
    eyeIcon: 'group',
    eyeTone: (on ? 'ok' : 'onVar') as StTok,
  }
  // One cell thick (no canon size, but the grid allows it): the Friends-online row — an avatar stack and counts.
  if (ch === 1 || cw === 1) return steamOnline(cw, people)
  if (ch === 2) {
    const wide = cw >= 4
    // Faces sized from the tile height (the canon's 34 / 44 px overflow a 66 px phone cell): the room under the
    // eyebrow, per face row, less the name (and the status line on wide tiles) and the ring.
    const fs = wide ? 12 : 11
    const per = (H - 24 - 15 - 8 - (wide ? 0 : 8)) / (wide ? 1 : 2)
    const z = Math.max(20, Math.min(wide ? 44 : 34, Math.floor(per - 6 - 4 - fs * 1.35 - (wide ? 15 : 0))))
    // Not one button: each face opens that friend's chat. Everyone is there; the faces scroll.
    return vm({
      tap: null,
      box: box(12, 12, 12, 12, { justify: 'space-between', align: 'stretch', gap: 8 }),
      text: eye,
      faces: {
        list: list.map((p) => face(p, 2, 2)),
        cols: wide ? 5 : 2,
        z,
        fs,
        sub: wide,
      },
    })
  }
  return vm({
    tap: null, // each row opens that friend's chat; all of them, scrolling
    box: box(14, 12, 14, 12, { justify: 'flex-start', align: 'stretch', gap: 6 }),
    text: eye,
    rows: {
      h: 44,
      z: 34,
      scroll: true,
      list: list.map((p) => {
        const fc = face(p, 2, 2)
        return {
          title: p.name,
          sub: fc.sub ?? '',
          subTone: fc.subTone,
          dim: fc.dim,
          face: fc,
          art: cw >= 4 && p.status === 'ingame' ? p.gameArt : undefined,
        }
      }),
    },
  })
}

/** Friends online: a counter; tap opens Friends. */
export function steamOnline(cw: number, people: SteamPerson[], ingameOnly = false): SteamVM {
  const on = [...people].filter((f) => f.status !== 'offline').sort((a, b) => ORDER[a.status] - ORDER[b.status])
  const ingame = on.filter((f) => f.status === 'ingame')
  // "Count: in game" — the figure is who's playing, the faces too; the line under it gives the online total.
  const [n, faces, what, sub] = ingameOnly
    ? [ingame.length, ingame, 'in game', `${on.length} online`]
    : [on.length, on, 'online', `${ingame.length} in game`]
  if (cw === 1)
    return vm({
      tap: 'friends',
      box: box(8, 8, 8, 8, { justify: 'center', align: 'center', center: true }),
      text: { big: String(n), bigFs: 30, bigTone: 'ok', sub: what, subFs: 11.5 },
    })
  return vm({
    tap: 'friends',
    box: box(14, 8, 14, 8, { justify: 'flex-start', align: 'center', gap: 12, dir: 'row', auto: true }),
    avatars: { faces: faces.slice(0, 3).map((p) => face(p)), z: 32 },
    text: { title: `${n} ${what}`, titleFs: 15, sub, subTone: 'ok' },
  })
}

export interface SteamAch {
  name: string
  icon?: string
  /** Share of players who have it, %. */
  rarity: number
}

/** Achievements: N of M with a bar, the latest unlocked, the rarest with its global %. */
export function steamAch(
  cw: number,
  ch: number,
  o: {
    game: string
    n: number
    m: number
    latest: SteamAch[]
    rarest: SteamAch[]
    /** Still locked, the most-owned first — what's likely next. */
    next?: SteamAch[]
    /** The tall list: the rarest you have (default), your latest, or the likely next ones. */
    list?: 'rare' | 'latest' | 'next'
  },
): SteamVM {
  const pct = Math.round((o.n / o.m) * 100)
  const eye = { eye: o.game, eyeIcon: 'emoji_events' }
  const rare = o.rarest[0]
  const [rows, order] =
    o.list === 'latest'
      ? [o.latest, 'latest first']
      : o.list === 'next'
        ? [o.next ?? [], 'up next']
        : [o.rarest, 'rarest first']
  if (ch >= 4)
    return vm({
      box: box(14, 12, 14, 12, { justify: 'flex-start', align: 'stretch', gap: 6 }),
      text: { ...eye, big: `${o.n} / ${o.m}`, bigFs: 26, bar: pct, barH: 6, sub: `${pct}% complete · ${order}` },
      rows: {
        h: 42,
        z: 34,
        list: rows.slice(0, 5).map((a, i) => ({
          title: a.name,
          sub: o.list === 'next' ? `${a.rarity}% have it` : `${a.rarity}% of players`,
          subTone: i ? 'onVar' : 'tertiary',
          dim: false,
          icon: { img: a.icon, glyph: 'emoji_events', bg: i ? 's2' : 'tc', fg: i ? 'on' : 'tertiary' },
        })),
      },
    })
  const wide = cw >= 4
  return vm({
    box: box(14, 12, 14, 12, { justify: 'space-between', align: 'stretch', gap: 6 }),
    text: {
      ...eye,
      big: `${o.n} / ${o.m}`,
      bigUnit: wide ? `${pct}%` : undefined,
      bigFs: wide ? 28 : 24,
      bar: pct,
      barH: 6,
      footL: rare ? (wide ? `Rarest · ${rare.name}` : 'Rarest') : undefined,
      footR: rare ? `${rare.rarity}%` : undefined,
    },
    icons: {
      z: wide ? 34 : 30,
      fs: wide ? 19 : 17,
      list: o.latest
        .slice(0, wide ? 5 : 3)
        .map((a, i) => ({ img: a.icon, glyph: 'emoji_events', bg: i ? 's2' : 'pc', fg: i ? 'on' : 'onPc' })),
    },
  })
}

/** Game pulse (public, no key): players online now and the latest news title; tap opens the news. */
export function steamPulse(
  cw: number,
  ch: number,
  W: number,
  o: { g: SteamGame; players: string; news?: string; date?: string },
): SteamVM {
  const { g } = o
  if (ch === 1)
    return vm({
      tap: 'news',
      box: box(14, 8, 14, 9, { justify: 'center', gap: 1 }),
      text: { eye: g.name, eyeIcon: 'groups', big: o.players, bigFs: 22, bigUnit: 'playing' },
    })
  return vm({
    tap: 'news',
    art: art(g, 'header', 0, 0, W, 46, { scrim: 0 }),
    box: box(14, 10, 14, 12, { justify: 'space-between', gap: 3, grow: true }),
    text: {
      eye: g.name,
      eyeTone: 'light',
      big: o.players,
      bigFs: 24,
      bigUnit: cw >= 4 ? 'playing now' : 'playing',
      sub: o.news,
      subFs: 12.5,
      subTone: 'on',
      footL: o.date,
      footR: o.news ? 'News' : undefined,
    },
  })
}

/** What the Steam plugin sends for a tile (`data.kind === 'steam'`); `view` picks the tile. */
export interface SteamTileData {
  view: 'game' | 'now' | 'downloads' | 'status' | 'friend' | 'friends' | 'online' | 'ach' | 'pulse'
  /** Key-only tile without a key / a private friends list. */
  needKey?: string
  private?: boolean
  game?: SteamGame
  state?: string
  caption?: 'hours' | 'last' | 'none'
  /** Epoch ms the running game started — the session timer counts from it. */
  startedAt?: number
  /** The tile hides its session timer. */
  noSession?: boolean
  /** Game: the art the tile always uses (capsule / header / hero), over the footprint's pick. */
  art?: 'capsule' | 'header' | 'hero'
  ach?: { n: number; m: number; latest?: SteamAch[]; rarest?: SteamAch[]; next?: SteamAch[] }
  /** Achievements: which list the tall tile shows. */
  achList?: 'rare' | 'latest' | 'next'
  /** Friends online: count those in game, not everyone online. */
  ingameOnly?: boolean
  /** Downloads: the percentage only, no speed or sizes. */
  brief?: boolean
  dl?: { pct: number; speed: string; done: string; total: string; queue: number }
  status?: SteamStatus
  key?: boolean
  me?: SteamPerson
  friend?: SteamPerson
  friends?: SteamPerson[]
  players?: string
  news?: string
  date?: string
}

/** "1:12:04" since `startedAt`. */
export const sessionOf = (startedAt: number | undefined, now: number) => {
  const s = Math.max(0, Math.floor((now - (startedAt ?? now)) / 1000))
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** The layout for a Steam payload at `cw`×`cw` cells / `W`×`H` px, `now` = the clock for the session timer. */
export function steamVM(d: SteamTileData, cw: number, ch: number, W: number, H: number, now: number): SteamVM {
  if (d.needKey) return needKey(cw, ch, d.needKey)
  const session = d.noSession ? '' : sessionOf(d.startedAt, now)
  const g = d.game
  const none = (icon: string, title: string, sub?: string) => msg(null, icon, title, sub)
  switch (d.view) {
    case 'game':
      return g
        ? steamGame(cw, ch, W, H, {
            g,
            state: (d.state as GameState) ?? 'idle',
            caption: d.caption,
            session,
            pct: d.dl?.pct,
            speed: d.dl?.speed,
            art: d.art,
          })
        : none('sports_esports', 'Pick a game')
    case 'now':
      return steamNow(cw, ch, W, H, {
        g,
        state: (d.state as 'running' | 'idle' | 'closed') ?? 'closed',
        session,
        ach: d.ach,
      })
    case 'downloads':
      return steamDownloads(cw, ch, W, H, {
        g,
        state: (d.state as DlState) ?? 'idle',
        pct: 0,
        speed: '',
        done: '',
        total: '',
        queue: 0,
        ...d.dl,
        brief: d.brief,
      })
    case 'status':
      return steamStatus(cw, ch, H, {
        status: d.status ?? 'online',
        key: !!d.key,
        me: d.me ?? { id: '', name: '?', status: 'online' },
      })
    case 'friend':
      if (d.private)
        return none('lock', cw < 2 ? 'Private' : 'Friends list is private', 'Make it visible in Steam privacy settings')
      return d.friend ? steamFriend(cw, ch, W, H, d.friend) : none('person', 'Pick a friend')
    case 'friends':
      if (d.private) return msg('chat', 'lock', 'Friends list is private', 'Make it visible in Steam privacy settings')
      return steamFriends(cw, ch, H, d.friends ?? [])
    case 'online':
      return steamOnline(cw, d.friends ?? [], d.ingameOnly)
    case 'ach':
      if (d.state === 'none')
        return none(
          'emoji_events',
          'No game running',
          cw >= 4 || ch >= 4 ? 'Start a game to see its achievements' : undefined,
        )
      if (d.state === 'loading') return none('emoji_events', cw < 2 ? 'Loading…' : 'Loading achievements…')
      if (!d.ach?.m)
        return none('emoji_events', 'No achievements', cw >= 4 || ch >= 4 ? 'This game has none' : undefined)
      return steamAch(cw, ch, {
        game: g?.name ?? '',
        n: d.ach.n,
        m: d.ach.m,
        latest: d.ach.latest ?? [],
        rarest: d.ach.rarest ?? [],
        next: d.ach.next,
        list: d.achList,
      })
    case 'pulse':
      return g
        ? steamPulse(cw, ch, W, { g, players: d.players ?? '—', news: d.news, date: d.date })
        : none('groups', 'Pick a game')
  }
}
