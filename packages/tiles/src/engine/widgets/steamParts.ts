// The pieces a Steam tile is drawn from (canon "Block - Tile" `isSt`): art with its name-gradient fallback, faces with
// status rings, badges, rows, the status picker and the centred avatar.
import type { StArt, StBadge, StFace, SteamVM, StRow, StTok } from '../steamLayout'
import { BX, type Css, type FlowNode, G, IC, X } from '../tileSizing/flow'
import { tok as kitTok } from './kit'
import { genArt, genColors } from './spotify'

export const FILL: Css = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }
/** Near-white ink set over game art, and its 30% bar track. */
export const LIGHT = '#f7f6fb'
/** A Steam token as a paint. */
export const stTok = (k: StTok) => (k === 'light' ? LIGHT : k === 'lightTrack' ? 'rgba(247, 246, 251, 0.3)' : kitTok(k))

/** The name gradient with initials: a game without art (or whose art failed to load). */
export function fallback(a: StArt): FlowNode {
  const fs = a.initFs
  return G(FILL, [
    genArt(a.seed, 'tr'),
    G(
      {
        ...FILL,
        ...(a.initSmall ? { padding: 10, paddingHorizontal: 14 } : { alignItems: 'center', justifyContent: 'center' }),
      },
      [X(a.init, { ff: 'uiBold', fs, fw: 800, ls: -0.04 * fs, lh: fs, c: genColors(a.seed).ink })],
    ),
  ])
}

/** One art rect: the image (the fallback when there is none or it fails), a scrim for text over it. */
export function artRect(a: StArt): FlowNode {
  const dim: Css = a.dim < 1 ? { opacity: a.dim, filter: 'saturate(0.35)' } : {}
  return G({ position: 'absolute', left: a.x, top: a.y, width: a.w, height: a.h, overflow: 'hidden', ...dim }, [
    a.uri ? BX(FILL, { img: a.uri, imgAlt: [fallback(a)] }) : fallback(a),
    a.scrim !== undefined
      ? BX(FILL, { grad: { c: ['rgba(14, 12, 22, 0)', 'rgba(14, 12, 22, 0.86)'], at: [a.scrim, 1] } })
      : null,
  ])
}

/** A game's title over art: its logo PNG when Steam has one (the name when it fails), else the name set large. */
export function logo(text: string, uri: string | undefined, fs: number, c: string): FlowNode {
  const name = X(
    text,
    {
      ff: 'uiBold',
      fs,
      fw: 800,
      ls: 0.03 * fs,
      lh: Math.round(fs),
      up: true,
      c,
      tsh: ['rgba(10, 8, 18, 0.55)', 14, 2],
    },
    { lc: 2 },
  )
  if (!uri) return name
  return BX(
    { width: '62%', height: Math.round(fs * 2.2), maxWidth: '100%' },
    { img: uri, fit: 'contain', imgAt: 'left bottom', imgAlt: [name] },
  )
}

/** A person: photo, or the initial on their name's gradient; the status ring a box-shadow outside the circle. */
export function stFace(f: StFace, z: number, fs = 13): FlowNode {
  const c = genColors(f.name)
  return G({ width: z, height: z, borderRadius: z / 2, boxShadow: f.ring }, [
    G(
      { width: z, height: z, borderRadius: z / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
      [
        BX(FILL, { grad: { c: [c.from, c.to], s: [0.25, 0], e: [0.75, 1] } }),
        f.img ? BX(FILL, { img: f.img }) : X(f.init, { ff: 'uiBold', fs, fw: 800, c: c.ink }),
      ],
    ),
  ])
}

export const tapFriend = (id: string | undefined) =>
  id === undefined ? {} : { hit: `tap:friend:${id}`, pr: { opacity: 0.6 } }

export function badge(b: StBadge): FlowNode {
  const fg = stTok(b.fg)
  return G(
    {
      position: 'absolute',
      [b.right ? 'right' : 'left']: b.x,
      top: b.y,
      height: 24,
      minWidth: 24,
      paddingLeft: b.text ? (b.live ? 8 : 9) : 0,
      paddingRight: b.text ? 9 : 0,
      borderRadius: 12,
      backgroundColor: stTok(b.bg),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: b.text ? 'flex-start' : 'center',
      gap: 5,
    },
    [
      b.live ? BX({ width: 8, height: 8, borderRadius: 4, backgroundColor: fg }, { anim: 'skel' }) : null,
      b.text ? X(b.text, { ff: 'monoBold', fs: 11.5, fw: 700, c: fg }) : null,
    ],
  )
}

export function row(r: StRow, h: number, z: number): FlowNode {
  return G(
    { flexDirection: 'row', alignItems: 'center', gap: 12, height: h, opacity: r.dim ? 0.6 : 1 },
    [
      r.face ? G({ marginLeft: 4 }, [stFace(r.face, z)]) : null,
      r.icon
        ? G(
            {
              width: z,
              height: z,
              borderRadius: 10,
              overflow: 'hidden',
              backgroundColor: stTok(r.icon.bg),
              alignItems: 'center',
              justifyContent: 'center',
            },
            [r.icon.img ? BX(FILL, { img: r.icon.img }) : IC(r.icon.glyph, 19, stTok(r.icon.fg))],
          )
        : null,
      G({ flex: 1, minWidth: 0 }, [
        X(r.title, { ff: 'uiBold', fs: 13.5, fw: 700, c: 'var(--on)' }, { lc: 1 }),
        X(r.sub, { fs: 12, fw: 500, c: stTok(r.subTone) }, { lc: 1 }),
      ]),
      r.art ? BX({ width: 64, height: 30, borderRadius: 8, overflow: 'hidden' }, { img: r.art }) : null,
    ],
    r.face ? tapFriend(r.face.id) : {},
  )
}

/** Status 2×2: all four as direct choices; the current one squares off on --pc. */
export function statusPicker(opts: NonNullable<SteamVM['opts']>): FlowNode {
  const cell = (o: (typeof opts)[number]) =>
    G(
      {
        flex: 1,
        borderRadius: o.on ? 16 : 24,
        backgroundColor: o.on ? 'var(--pc)' : 'var(--s2)',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      },
      [
        BX({
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: o.hollow ? 'transparent' : stTok(o.dot),
          ...(o.hollow ? { boxShadow: `inset 0 0 0 ${o.on ? 2.5 : 2}px ${stTok(o.dot)}` } : {}),
        }),
        X(o.label, { ff: 'uiBold', fs: 12.5, fw: 700, c: o.on ? 'var(--on-pc)' : 'var(--on)' }),
      ],
      { hit: `tap:status:${o.value}`, lbl: o.label },
    )
  return G({ flex: 1, alignSelf: 'stretch', gap: 6 }, [
    G({ flex: 1, flexDirection: 'row', gap: 6 }, opts.slice(0, 2).map(cell)),
    G({ flex: 1, flexDirection: 'row', gap: 6 }, opts.slice(2).map(cell)),
  ])
}

export function center(vm: SteamVM): FlowNode | null {
  const ctr = vm.center
  if (!ctr) return null
  const d = ctr.dot
  return G(
    {
      ...FILL,
      flexDirection: ctr.dir,
      alignItems: 'center',
      justifyContent: 'center',
      gap: ctr.gap,
      paddingHorizontal: 14,
    },
    [
      G({ width: ctr.z, height: ctr.z }, [
        ctr.face
          ? stFace({ ...ctr.face, ring: ctr.ring ?? 'none' }, ctr.z, ctr.iconFs)
          : G(
              {
                width: ctr.z,
                height: ctr.z,
                borderRadius: ctr.z / 2,
                backgroundColor: stTok(ctr.bg),
                alignItems: 'center',
                justifyContent: 'center',
              },
              [IC(ctr.icon ?? 'sports_esports', ctr.iconFs, stTok(ctr.fg))],
            ),
        // The status dot: filled, or hollow (a ring) when it is only the status we last set.
        d
          ? BX({
              position: 'absolute',
              right: d.off,
              bottom: d.off,
              width: d.z,
              height: d.z,
              borderRadius: d.z / 2,
              backgroundColor: d.hollow ? 'var(--s1)' : stTok(d.tone),
              boxShadow: d.hollow ? `inset 0 0 0 2.5px ${stTok(d.tone)}, 0 0 0 3px var(--s1)` : '0 0 0 3px var(--s1)',
            })
          : null,
      ]),
      ctr.label
        ? G({ alignItems: ctr.start ? 'flex-start' : 'center', flexShrink: 1, minWidth: 0, gap: 1 }, [
            X(
              ctr.label,
              {
                ff: 'uiBold',
                fs: ctr.labelFs,
                fw: 700,
                ls: -0.01 * ctr.labelFs,
                c: vm.surface === 'pc' ? 'var(--on-pc)' : 'var(--on)',
              },
              { lc: 1 },
            ),
            ctr.sub ? X(ctr.sub, { fs: 12, fw: 500, c: stTok(ctr.subTone) }, { lc: 1 }) : null,
          ])
        : null,
    ],
  )
}
