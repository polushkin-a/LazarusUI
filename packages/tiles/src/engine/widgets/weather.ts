// The Weather tiles' states that aren't the weather itself (the sizing engine's `weather` kind draws that): a message
// (set a city, not found, offline), the loading skeleton, and what lies over the weather: refreshing (dimmed under a
// turning sync chip), stale (a warn dot, or a footer saying so).
import type { WxVM } from '../weatherTiles'
import { BX, G, IC, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import { cellsOf, widget } from './kit'
import { tileMsg } from './spotify'

/** A message or the skeleton, from the board's view-model. */
export function wxStateNodes(W: number, H: number, vm: WxVM): TileNode[] {
  if (vm.msg) return [root(W, H, {}, [tileMsg(cellsOf(W), cellsOf(H), vm.msg.glyph, vm.msg.title, vm.msg.sub)])]
  const sk = vm.sk
  if (!sk) return []
  return [
    root(
      W,
      H,
      { padding: 10, flexDirection: sk.dir, alignItems: sk.ai, gap: sk.gap },
      sk.boxes.map((b) =>
        BX(
          {
            ...(b.flex !== null ? { flex: b.flex } : { flexGrow: 0, flexShrink: 0 }),
            ...(b.w === 'auto' ? {} : { width: b.w }),
            ...(b.h === 'auto' ? {} : { height: b.h }),
            borderRadius: b.r,
            backgroundColor: 'var(--s2)',
          },
          { anim: 'skel', dur: 1600, delay: b.delay },
        ),
      ),
    ),
  ]
}

export const WX_STATE_TILE = widget<{ vm: WxVM }>('Weather', { vm: {} as WxVM }, (W, H, d) => wxStateNodes(W, H, d.vm))

/** What lies over the weather: refreshing, stale (`plate`: the stale footer's fill). */
export function wxOverlay(W: number, H: number, vm: WxVM, stale: boolean, plate: string): TileNode[] {
  const kids = [
    vm.refr
      ? BX({
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'var(--surface)',
          opacity: 0.5,
        })
      : null,
    vm.refr
      ? G(
          {
            position: 'absolute',
            top: 6,
            right: 6,
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: 'var(--s3)',
            alignItems: 'center',
            justifyContent: 'center',
          },
          [IC('sync', 16, 'var(--primary)', { anim: 'spin', dur: 1000 })],
        )
      : null,
    vm.staleDot
      ? BX({
          position: 'absolute',
          top: 7,
          right: 7,
          width: 12,
          height: 12,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: 'var(--surface)',
          backgroundColor: 'var(--warn)',
        })
      : stale && vm.foot
        ? G(
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              paddingHorizontal: 12,
              paddingVertical: 8,
              backgroundColor: plate,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
            },
            [
              IC(vm.foot.glyph, 14, 'var(--warn)'),
              X(vm.foot.text, { ff: 'uiMed', fs: 11, fw: 600, c: 'var(--warn)' }, { lc: 1, css: { flexShrink: 1 } }),
            ],
          )
        : null,
  ]
  return kids.some(Boolean) ? [root(W, H, {}, kids)] : []
}
