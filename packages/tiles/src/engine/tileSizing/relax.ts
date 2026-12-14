// After a build (canon round 14 `relax`): a one-line text that had to scroll gets 2–3 lines when its plate (or the
// tile) has the height and nothing is in the way; a text that runs into a fader's top edge moves up off it.
import { nLines, type TileNode } from './nodes'

interface Box {
  x: number
  y: number
  w: number
  h: number
}
const hit = (a: Box, b: Box) =>
  a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5
const inn = (a: Box, b: Box) =>
  a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5
const painted = (r: TileNode) => r.k === 'r' && !!r.bg && r.bg !== 'transparent'
const isFader = (r: TileNode) => !!r.hit?.startsWith('fader:')

export function relax(nodes: TileNode[], dw: number, dh: number): TileNode[] {
  const full = (q: Box) => q.w >= dw - 1 && q.h >= dh - 1
  for (const q of nodes) {
    if (q.k !== 't' || !q.mq || q.deco || q.lc !== 1 || q.txt.includes('\n')) continue
    const n = nLines(q.txt, q.w * 0.94, q.fs, q.mono)
    if (n < 2 || n > 3) continue
    const lh = q.fs * 1.2
    const nh = n * lh
    const one = q.y + (q.h - lh) / 2
    // The smallest painted plate it sits in, else the tile.
    const cont = nodes
      .filter((r) => r !== q && painted(r) && !full(r) && inn(q, r))
      .sort((a, b) => a.w * a.h - b.w * b.h)[0]
    const B = cont ? { x: cont.x, y: cont.y + 2, w: cont.w, h: cont.h - 4 } : { x: 0, y: 2, w: dw, h: dh - 4 }
    const obs = nodes.filter(
      (r) =>
        r !== q &&
        r !== cont &&
        !full(r) &&
        (r.k === 't' || r.k === 'i' || painted(r) || !!r.hit) &&
        !inn(q, r) &&
        !(cont && !inn(r, cont) && !hit(r, cont)),
    )
    for (const y of [one, one - (nh - lh) / 2, one - (nh - lh)]) {
      const c = { x: q.x, y, w: q.w, h: nh }
      if (!inn(c, B) || obs.some((r) => hit(c, r))) continue
      Object.assign(q, { y, h: nh, lc: n, lh: 1.2, ai: 'center' })
      delete q.mq
      break
    }
  }
  for (const q of nodes) {
    if (q.k !== 't' || q.deco) continue
    for (const F of nodes) {
      if (!isFader(F) || !hit(q, F) || inn(q, F)) continue
      const lh = q.lc * q.fs * 1.2
      const top = q.y + (q.h - lh) / 2
      if (top < F.y && top + lh > F.y - 1 && F.y - 1 - lh >= 0.5) {
        q.y = F.y - 1 - lh
        q.h = lh
      }
    }
  }
  return nodes
}
