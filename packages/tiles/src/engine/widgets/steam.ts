// A Steam tile drawn from its layout (`steamVM`; canon "Block - Steam Tiles"): art with its name-gradient fallback,
// a box of text / faces / rows / icons / a status picker, a centred avatar, badges, a corner and the launching veil.
// Zones: the tile (`tap`, when the layout has a verb), Resume (`tap:act`), a status (`tap:status:<value>`), a friend
// (`tap:friend:<id>`).
import type { StBox, SteamVM, StText, StTok } from '../steamLayout'
import { BX, type FlowNode, G, IC, PT, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import { widget } from './kit'
import { tileMsg } from './spotify'
import { artRect, badge, center, FILL, LIGHT, logo, row, statusPicker, stFace, stTok, tapFriend } from './steamParts'
export { stFace, stTok } from './steamParts'

/** The text column of the box: eyebrow, logo, title, big number, sub, bar, footer, action. */
function textCol(x: StText, b: StBox, color: string): FlowNode {
  const c = (k: StTok | undefined, d: string) => (k ? stTok(k) : d)
  const titleFs = x.titleFs ?? 15
  const bigFs = x.bigFs ?? 26
  return G(
    {
      ...(b.auto ? {} : { width: '100%' }),
      // Canon `flex: 0 0 auto`: the column keeps its height and overflows the box evenly (a 4×1 holds four rows).
      flexGrow: b.grow ? 1 : 0,
      flexShrink: 0,
      minWidth: 0,
      gap: b.gap,
      justifyContent: b.justify,
      alignItems: b.align === 'stretch' ? 'flex-start' : b.align,
    },
    [
      x.eye
        ? G({ flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' }, [
            x.eyeIcon ? IC(x.eyeIcon, 15, c(x.eyeTone, 'var(--on-var)')) : null,
            X(
              x.eye,
              { ff: 'uiBold', fs: 12, fw: 700, c: c(x.eyeTone, 'var(--on-var)') },
              { lc: 1, css: { flexShrink: 1 } },
            ),
          ])
        : null,
      x.logo ? logo(x.logo, x.logoUri, x.logoFs ?? 24, color) : null,
      x.title
        ? X(
            x.title,
            {
              ff: 'uiBold',
              fs: titleFs,
              fw: 800,
              ls: -0.025 * titleFs,
              lh: Math.round(titleFs * 1.15),
              c: color,
              ta: b.center ? 'center' : 'left',
            },
            { lc: x.titleLines ?? 1, css: { flexShrink: 0 } },
          )
        : null,
      x.big
        ? G({ flexDirection: 'row', alignItems: 'baseline', gap: 5, maxWidth: '100%' }, [
            X(x.big, { ff: 'monoBold', fs: bigFs, fw: 700, ls: -0.05 * bigFs, c: c(x.bigTone, color) }),
            x.bigUnit
              ? X(x.bigUnit, { ff: 'uiMed', fs: 12.5, fw: 600, c: 'var(--on-var)' }, { lc: 1, css: { flexShrink: 1 } })
              : null,
          ])
        : null,
      x.sub
        ? X(
            x.sub,
            {
              ff: 'ui',
              fs: x.subFs ?? 12.5,
              fw: 500,
              c: c(x.subTone, 'var(--on-var)'),
              ta: b.center ? 'center' : 'left',
            },
            { lc: 1, css: { maxWidth: '100%' } },
          )
        : null,
      x.bar !== undefined
        ? G(
            {
              alignSelf: 'stretch',
              height: x.barH ?? 6,
              borderRadius: 99,
              backgroundColor: c(x.barTrack, 'var(--track)'),
              overflow: 'hidden',
            },
            [
              BX({
                height: '100%',
                width: `${x.bar}%`,
                borderRadius: 99,
                backgroundColor: c(x.barTone, 'var(--primary)'),
              }),
            ],
          )
        : null,
      x.footL || x.footR
        ? G({ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, [
            X(
              x.footL ?? '',
              { ff: 'monoBold', fs: 11.5, fw: 600, c: 'var(--on-var)' },
              { lc: 1, css: { flexShrink: 1 } },
            ),
            X(x.footR ?? '', { ff: 'monoBold', fs: 11.5, fw: 600, c: 'var(--on-var)' }),
          ])
        : null,
      // The pill button (Resume): squares off and sinks to .94 while pressed.
      x.act
        ? G(
            { marginTop: 4 },
            [
              G(
                {
                  height: x.act.h,
                  paddingLeft: 12,
                  paddingRight: 16,
                  borderRadius: x.act.h / 2,
                  backgroundColor: 'var(--primary)',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                },
                [
                  IC(x.act.icon, 20, 'var(--on-primary)'),
                  X(x.act.label, { ff: 'uiBold', fs: 13.5, fw: 700, c: 'var(--on-primary)' }),
                ],
                { sink: 0.94, prIn: { borderRadius: 12 } },
              ),
            ],
            { hit: 'tap:act', lbl: x.act.label },
          )
        : null,
    ],
  )
}

export function steamNodes(W: number, H: number, vm: SteamVM, cells: [number, number]): TileNode[] {
  if (vm.msg) {
    const [cw, ch] = cells
    return [root(W, H, {}, [stMsg(cw, ch, vm.msg)])]
  }
  const b = vm.box
  const color = b ? stTok(b.tone) : 'var(--on)'
  const innerW = b ? W - b.l - b.r : 0
  const faces = vm.faces
  const { avatars, rows, icons } = vm
  return [
    root(W, H, {}, [
      vm.art ? artRect(vm.art) : null,
      vm.logoOver
        ? G({ position: 'absolute', left: vm.logoOver.l, right: vm.logoOver.r, bottom: vm.logoOver.b }, [
            logo(vm.logoOver.text, vm.logoOver.uri, vm.logoOver.fs, LIGHT),
          ])
        : null,
      b
        ? G(
            {
              position: 'absolute',
              left: b.l,
              top: b.t,
              right: b.r,
              bottom: b.b,
              flexDirection: b.dir,
              justifyContent: b.justify,
              alignItems: b.align,
              gap: b.gap,
              minWidth: 0,
            },
            [
              avatars
                ? G(
                    { flexDirection: 'row', alignItems: 'center' },
                    avatars.faces.map((f, i) =>
                      G({ marginLeft: i ? -10 : 0 }, [stFace({ ...f, ring: '0 0 0 2.5px var(--s1)' }, avatars.z)]),
                    ),
                  )
                : null,
              vm.text ? textCol(vm.text, b, color) : null,
              faces
                ? G(
                    {},
                    faces.list.map((f) => {
                      const w = (innerW - faces.cols * 4 + 4) / faces.cols
                      return G(
                        { width: w, alignItems: 'center', gap: 6, opacity: f.dim ? 0.55 : 1 },
                        [
                          stFace(f, faces.z, Math.round(faces.z * 0.42)),
                          G({ alignItems: 'center', maxWidth: '100%' }, [
                            X(f.name, { ff: 'uiBold', fs: faces.fs, fw: 700, c: 'var(--on)' }, { lc: 1 }),
                            faces.sub ? X(f.sub ?? '', { fs: 11, c: stTok(f.subTone) }, { lc: 1 }) : null,
                          ]),
                        ],
                        tapFriend(f.id),
                      )
                    }),
                    {
                      drag: { axis: 'y' },
                      scrollCss: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 4 },
                    },
                  )
                : null,
              rows
                ? rows.scroll
                  ? G(
                      { alignSelf: 'stretch' },
                      rows.list.map((r) => row(r, rows.h, rows.z)),
                      {
                        drag: { axis: 'y' },
                        scrollCss: { gap: 6 },
                      },
                    )
                  : G(
                      { gap: 6, alignSelf: 'stretch' },
                      rows.list.map((r) => row(r, rows.h, rows.z)),
                    )
                : null,
              icons
                ? G(
                    { flexDirection: 'row', gap: 6 },
                    icons.list.map((ic) =>
                      G(
                        {
                          width: icons.z,
                          height: icons.z,
                          borderRadius: 10,
                          overflow: 'hidden',
                          backgroundColor: stTok(ic.bg),
                          alignItems: 'center',
                          justifyContent: 'center',
                        },
                        [ic.img ? BX(FILL, { img: ic.img }) : IC(ic.glyph, icons.fs, stTok(ic.fg))],
                      ),
                    ),
                  )
                : null,
              vm.opts ? statusPicker(vm.opts) : null,
            ],
          )
        : null,
      center(vm),
      vm.badge ? badge(vm.badge) : null,
      vm.corner
        ? G(
            {
              position: 'absolute',
              right: vm.corner.inset,
              top: vm.corner.inset,
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: stTok(vm.corner.bg),
              alignItems: 'center',
              justifyContent: 'center',
            },
            [IC(vm.corner.icon, 18, stTok(vm.corner.fg))],
          )
        : null,
      // Launching: the morphing spinner on a scrim until Steam reports the game running.
      vm.veil
        ? G({ ...FILL, backgroundColor: 'var(--scrim)', alignItems: 'center', justifyContent: 'center', gap: 8 }, [
            G(
              {
                width: vm.veil.z,
                height: vm.veil.z,
                borderRadius: vm.veil.z / 2,
                backgroundColor: 'var(--s1)',
                alignItems: 'center',
                justifyContent: 'center',
              },
              [PT('spinner', 'var(--primary)', Math.round(vm.veil.z * 0.45))],
            ),
            vm.veil.text
              ? G(
                  {
                    height: 24,
                    paddingHorizontal: 10,
                    borderRadius: 12,
                    backgroundColor: 'var(--s1)',
                    justifyContent: 'center',
                  },
                  [X(vm.veil.text, { ff: 'uiBold', fs: 12, fw: 700, c: 'var(--on)' })],
                )
              : null,
          ])
        : null,
    ]),
  ]
}

const stMsg = (cw: number, ch: number, m: NonNullable<SteamVM['msg']>) => tileMsg(cw, ch, m.icon, m.title, m.sub)

export interface SteamVmData {
  vm: SteamVM
  cells: [number, number]
}

export const STEAM_TILE = widget<SteamVmData>(
  'Steam',
  { vm: { surface: 's1', tap: null }, cells: [1, 1] },
  (W, H, d) => steamNodes(W, H, d.vm, d.cells),
  (d) => ({
    ...(d.vm.surface === 'pc' && !d.vm.msg ? { tint: 'var(--pc)' } : {}),
    alert: false,
    ...(d.vm.tap ? { tap: 'tile', lbl: steamName(d.vm) } : {}),
  }),
)

/** What a screen reader calls a tile that is one button: its message, else the game it shows. */
const steamName = (v: SteamVM) =>
  v.msg?.title ?? v.text?.title ?? v.text?.logo ?? v.logoOver?.text ?? v.art?.seed ?? undefined
