// A Wave Link tile drawn from its layout (`WaveVM`; canon Block - Tile `isWv`): groups → stacks → items. A control's
// action is a tap zone `tap:act:<verb>:<id>:<n>`, the whole-tile button the shell's tap, a fader the `wfader` part
// (its stepped values reported under its target).
import type { WaveVM, WvAct, WvIcon, WvItem, WvStack, WvTok } from '../waveTiles'
import { BX, type Css, type FlowNode, G, IC, PT, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import type { TileText } from '../text'
import { cellsOf, tok as kitTok, widget } from './kit'
import { tileMsg } from './spotify'

const LIGHT = '#f7f6fb'
/** A Wave token as a paint; the tile's own --s2 rows step up to --s3 while the PC hovers the tile (`raise`). */
const wvTok = (k: WvTok | undefined, d = 'transparent') =>
  !k || k === 'none' ? d : k === 'light' ? LIGHT : k === 's2' ? 'var(--raise)' : kitTok(k)
const flexOf = (f: number | 'shrink' | undefined): Css =>
  f === undefined ? { flexGrow: 0, flexShrink: 0 } : f === 'shrink' ? { flexGrow: 0, flexShrink: 1 } : { flex: f }

/** An action as a tap id: `act:<verb>:<n>:<id>` (the id last: it may hold ':', a mixer column's `ch:<id>:<mix>`). */
export const actId = (a: WvAct) => `act:${a.verb}:${a.n ?? ''}:${a.id ?? ''}`
/** A tap id back to its action. */
export function actOf(id: string): WvAct | null {
  const [k, verb, n, ...rest] = id.split(':')
  if (k !== 'act' || !verb) return null
  const aid = rest.join(':')
  return { verb, ...(aid ? { id: aid } : {}), ...(n ? { n: Number(n) } : {}) }
}

/** A screen reader's name for an icon-only control; the rest (an effect, an output, a mix) are named by their text. */
const actLabel = (a: WvAct, tx: TileText): string | undefined =>
  a.verb === 'mute'
    ? a.id === 'mic'
      ? tx.muteMic
      : tx.mute
    : a.verb === 'unmuteMix'
      ? tx.unmuteMix
      : a.verb === 'lock'
        ? tx.lockGain
        : a.verb === 'page'
          ? tx.pageN((a.n ?? 0) + 1)
          : a.verb === 'open'
            ? tx.details
            : undefined

/** Anything pressable inside a tile: sinks to .92 while pressed. */
const press = (act: WvAct | undefined, tx: TileText) =>
  act ? { hit: `tap:${actId(act)}`, lbl: actLabel(act, tx), pr: { transform: [{ scale: 0.92 }] } } : {}

function pic(ic: WvIcon, z: number, r: number): FlowNode {
  if (ic.uri)
    return BX(
      { width: z, height: z, borderRadius: r, overflow: 'hidden', backgroundColor: wvTok(ic.bg) },
      { img: ic.uri },
    )
  return G(
    {
      width: z,
      height: z,
      borderRadius: r,
      backgroundColor: wvTok(ic.bg),
      alignItems: 'center',
      justifyContent: 'center',
    },
    [IC(ic.glyph, Math.round(z * 0.56), wvTok(ic.fg, 'var(--on)'))],
  )
}

function item(it: WvItem, fg: string, col: boolean, tx: TileText): FlowNode | null {
  // Canon's text rows are `flex: 1`: in a column stack the web ignores that (the stack is as tall as its content), but
  // Yoga grows the row into all the height it's offered. In a column they only take the width.
  const grow: Css = col ? { alignSelf: 'stretch' } : { flex: 1 }
  switch (it.k) {
    case 'pill': {
      const ink = it.muted ? 'var(--on-status)' : 'var(--on)'
      return G(
        {
          width: it.w ?? '100%',
          height: 30,
          padding: 3,
          borderRadius: 15,
          backgroundColor: it.muted ? 'var(--crit)' : 'var(--raise)',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
        },
        [
          G({}, [pic(it.ic, it.iz, Math.round(it.iz * 0.3))], press(it.open, tx)),
          G(
            { flex: 1, minWidth: 0, height: '100%', alignItems: 'center', justifyContent: 'center' },
            [
              it.muted
                ? IC('volume_off', 16, ink)
                : X(it.value, { ff: 'monoBold', fs: 12.5, fw: 700, ls: -0.6, c: ink }),
            ],
            press(it.mute, tx),
          ),
        ],
      )
    }
    case 'ic':
      return G({}, [pic(it.ic, it.z, Math.round(it.z * 0.3))], press(it.act, tx))
    case 'tx':
      return X(
        it.txt,
        {
          ff: it.mono ? 'monoBold' : it.fw >= 700 ? 'uiBold' : 'uiMed',
          fs: it.fs,
          fw: it.fw >= 700 ? 700 : 600,
          ls: it.mono ? -it.fs * 0.05 : -it.fs * 0.01,
          c: it.tone === 'on' ? fg : wvTok(it.tone),
          ta: it.ta ?? 'center',
        },
        { lc: 1, css: { ...flexOf(it.flex), minWidth: 0, maxWidth: '100%' } },
      )
    case 'tl':
      return G(
        { ...grow, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, minWidth: 0 },
        [
          X(it.t1, { ff: 'uiBold', fs: it.fs, fw: 700, c: fg }, { lc: 1, css: { flexShrink: 1 } }),
          X(
            it.t2,
            { ff: it.mono2 ? 'monoBold' : 'uiMed', fs: it.fs, fw: 600, c: wvTok(it.tone2) },
            { lc: 1, css: { flexShrink: 0 } },
          ),
        ],
      )
    case 'tt':
      return G({ ...grow, minWidth: 0, gap: 1 }, [
        X(it.t1, { ff: 'uiBold', fs: it.fs, fw: 700, ls: -it.fs * 0.015, c: fg }, { lc: 1 }),
        X(it.t2, { ff: 'ui', fs: it.fs2, c: wvTok(it.tone2) }, { lc: 1 }),
      ])
    case 'btn': {
      const ink = wvTok(it.fg, 'var(--on)')
      return G(
        {
          ...flexOf(it.flex),
          height: it.h,
          ...(it.w === 'fill' ? { width: '100%' } : it.w !== undefined ? { width: it.w } : {}),
          paddingHorizontal: it.pad ?? 0,
          borderRadius: it.r,
          backgroundColor: wvTok(it.bg),
          opacity: it.op ?? 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
          overflow: 'hidden',
        },
        [
          it.glyph ? IC(it.glyph, it.gfs, ink) : null,
          it.txt
            ? X(it.txt, { ff: it.mono ? 'monoBold' : 'uiBold', fs: it.fs, fw: 700, ls: -0.3, c: ink }, { lc: 1 })
            : null,
        ],
        press(it.act, tx),
      )
    }
    case 'seg':
      return G(
        {
          flexShrink: 1,
          height: it.h,
          padding: 3,
          borderRadius: 99,
          backgroundColor: 'var(--raise)',
          flexDirection: 'row',
          gap: 2,
          minWidth: 0,
        },
        it.opts.map((o) =>
          G(
            {
              flexGrow: 1, // grow, never squeeze the label (a content-sized row has no room to share)
              paddingHorizontal: 11,
              borderRadius: o.on ? 10 : 99,
              backgroundColor: o.on ? 'var(--primary)' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            },
            [X(o.label, { ff: 'uiBold', fs: 12, fw: 700, c: o.on ? 'var(--on-primary)' : 'var(--on-var)' }, { lc: 1 })],
            press(o.act, tx),
          ),
        ),
      )
    case 'dots':
      // A static position marker (the output switch's place in its list): narrow pills, nothing to press.
      if (it.small)
        return G(
          { flexDirection: 'row', alignItems: 'center', gap: 3 },
          Array.from({ length: it.n }, (_, i) =>
            BX({
              width: i === it.at ? 14 : 5,
              height: 5,
              borderRadius: 3,
              backgroundColor: i === it.at ? 'var(--primary)' : 'var(--track)',
            }),
          ),
        )
      return G(
        { flexDirection: 'row', alignItems: 'center' },
        Array.from({ length: it.n }, (_, i) =>
          G(
            { paddingVertical: 8, paddingHorizontal: 3 },
            [
              BX({
                width: i === it.at ? 18 : 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: i === it.at ? 'var(--primary)' : 'var(--track)',
              }),
            ],
            press({ verb: 'page', n: i }, tx),
          ),
        ),
      )
    case 'sp':
      return BX({ flex: 1 })
    case 'gone':
      return G(
        {
          ...flexOf(it.flex),
          width: '100%',
          borderRadius: 12,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: 'var(--outline)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 6,
          minHeight: 0,
        },
        [X(it.txt, { ff: 'uiMed', fs: 10.5, fw: 600, lh: 13, c: 'var(--on-var)', ta: 'center' })],
      )
    case 'f':
      return PT('wfader', 'var(--primary)', undefined, {
        fd: it.fd,
        id: it.target,
        locked: it.locked,
        lbl: it.lbl,
        css: it.flex !== undefined ? flexOf(it.flex) : undefined,
      })
  }
  return null
}

function stack(sk: WvStack, fg: string, tx: TileText): FlowNode {
  return G(
    {
      ...flexOf(sk.flex),
      flexDirection: sk.dir,
      ...(sk.w !== undefined ? { width: sk.w } : {}),
      ...(sk.h !== undefined ? { height: sk.h } : sk.fill ? { height: '100%' } : {}),
      gap: sk.gap,
      alignItems: sk.ai,
      justifyContent: sk.jc,
      opacity: sk.op ?? 1,
      backgroundColor: wvTok(sk.bg),
      borderRadius: sk.r,
      ...(sk.ring ? { borderWidth: 2, borderColor: wvTok(sk.ring) } : {}),
      ...(sk.pad ? { paddingHorizontal: sk.pad[1], paddingVertical: sk.pad[0] } : {}),
      minWidth: 0,
      minHeight: 0,
    },
    sk.items.map((it) => item(it, fg, sk.dir !== 'row', tx)),
    press(sk.act, tx),
  )
}

export function waveNodes(W: number, H: number, vm: WaveVM, tx: TileText): TileNode[] {
  if (vm.msg)
    return [root(W, H, {}, [tileMsg(cellsOf(W), cellsOf(H), vm.msg.glyph, vm.msg.title, vm.msg.sub || undefined)])]
  const fg = wvTok(vm.fg, 'var(--on)')
  const [pt, pr, pb, pl] = vm.pad
  return [
    root(
      W,
      H,
      {
        paddingTop: pt,
        paddingRight: pr,
        paddingBottom: pb,
        paddingLeft: pl,
        gap: vm.gap,
        justifyContent: vm.center ? 'center' : 'flex-start',
      },
      [
        ...vm.groups.map((g) =>
          G(
            {
              ...flexOf(g.flex),
              ...(g.h !== undefined ? { height: g.h } : {}),
              flexDirection: 'row',
              gap: g.gap,
              alignItems: g.ai,
              justifyContent: g.jc,
              minWidth: 0,
              minHeight: 0,
            },
            g.stacks.map((sk) => stack(sk, fg, tx)),
          ),
        ),
        // The crit "Stream muted · tap to unmute" banner over a muted mix.
        vm.ban
          ? G(
              {
                position: 'absolute',
                alignSelf: 'center',
                top: '55%',
                marginTop: -20,
                height: 40,
                paddingLeft: 12,
                paddingRight: 16,
                borderRadius: 20,
                backgroundColor: 'var(--crit)',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              },
              [
                IC('volume_off', 20, 'var(--on-status)'),
                X(
                  vm.ban.txt,
                  { ff: 'uiBold', fs: 13.5, fw: 700, c: 'var(--on-status)' },
                  { sp: [{ txt: tx.tapToUnmute, ink: { ff: 'uiMed', fw: 600, op: 0.8 } }] },
                ),
              ],
              { hit: `tap:${actId(vm.ban.act)}`, lbl: vm.ban.txt },
            )
          : null,
      ],
    ),
  ]
}

export const WAVE_TILE = widget<{ vm: WaveVM }>(
  'Wave Link',
  { vm: { pad: [0, 0, 0, 0], gap: 0, groups: [] } as unknown as WaveVM },
  (W, H, d, c) => waveNodes(W, H, d.vm, c.tx),
  (d) =>
    d.vm.msg
      ? {}
      : {
          ...(d.vm.bg ? { tint: d.vm.bg === 's2' ? 'var(--s2)' : wvTok(d.vm.bg) } : {}),
          alert: false,
          ...(d.vm.tap ? { tap: actId(d.vm.tap) } : {}),
        },
)
