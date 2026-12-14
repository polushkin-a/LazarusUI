import { describe, expect, it } from 'vitest'
import { SAMPLE_KINDS as KINDS } from '../../samples'
import { gapFor, spanPx } from '@lazarus-ui/core'
import { deviceSlider, frameTile, type Kind, type TileNode } from '.'

// The design sweep as a test (the canon's tile-sizing lint and the acceptance criteria of its 11 review rounds):
// every kind × footprint 1–4 × 1–8 that fits the phone × 8 cells × data variants; no text clipped or over other text, nothing outside the tile, type ≥ 11 px, no offered size blocked. The
// text widths are the lint's own estimate (Onest ≈ 0.58 em, capitals 0.72, narrow glyphs 0.3, mono 0.6).

const CELLS = [52, 64, 74, 96, 128, 180, 240, 308]
const colsOf = (cell: number) => Math.max(1, Math.floor((344 + gapFor(cell)) / (cell + gapFor(cell))))
const rowsOf = (cell: number) => Math.floor((874 - 110 - 60 + gapFor(cell)) / (cell + gapFor(cell)))

const tw = (s: string, fs: number, mono: boolean) =>
  [...s].reduce((a, ch) => a + (mono ? 0.6 : /[A-Z]/.test(ch) ? 0.72 : /[ilj.,:;'|!]/.test(ch) ? 0.3 : 0.58), 0) * fs
type Box = { x: number; y: number; w: number; h: number }
function textBox(n: Extract<TileNode, { k: 't' }>) {
  let lines = 1
  let cur = 0
  let clip = false
  let maxW = 0
  if (n.lc === 1) {
    const t = tw(n.txt, n.fs, n.mono)
    clip = t > n.w + 0.5
    maxW = Math.min(t, n.w)
  }
  // `\n` breaks a line (a clock's hours over minutes).
  else
    n.txt.split('\n').forEach((para, pi) => {
      if (pi) {
        lines++
        cur = 0
      }
      for (const wd of para.split(' ').filter(Boolean)) {
        const ww = tw(wd, n.fs, n.mono)
        if (ww > n.w + 0.5) clip = true
        const add = cur ? tw(' ', n.fs, n.mono) + ww : ww
        if (cur + add <= n.w + 0.5) cur += add
        else {
          lines++
          cur = ww
        }
        maxW = Math.max(maxW, Math.min(cur, n.w))
      }
    })
  if (lines > n.lc) clip = true
  const th = Math.min(lines, n.lc) * n.fs * n.lh
  const x = n.ta === 'right' ? n.x + n.w - maxW : n.ta === 'center' ? n.x + (n.w - maxW) / 2 : n.x
  const y = n.ai === 'flex-end' ? n.y + n.h - th : n.ai === 'flex-start' ? n.y : n.y + (n.h - th) / 2
  return { x, y, w: maxW, h: th, clip, vclip: th > n.h + 1 }
}
// The overlap's area; a touch under 0.5 deep on either axis (as `relax` allows) counts as none.
const inter = (a: Box, b: Box) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return ox < 0.5 || oy < 0.5 ? 0 : ox * oy
}
const inside = (a: Box, b: Box) =>
  a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5

const dev = deviceSlider('Speakers (2- Logitech G733 Gaming Headset)', 'headphones', 0.8)
const LOUD: [number, number][] = [
  [0.62, 0.58],
  [0.66, 0.7],
  [0.56, 0.61],
  [0.48, 0.44],
  [0.4, 0.36],
  [0.72, 0.68],
]
const VARIANTS: Record<string, [string, unknown, boolean?, boolean?][]> = {
  slider: [
    ['spotify', KINDS.slider.d],
    ['device', dev],
    ['muted', { ...dev, muted: true }],
    ['meters', { ...dev, lv: [0.62, 0.58] }, true],
    ['dragging', { ...dev, drag: true }],
    ['icons out', dev, false, true],
    ['media', { ...dev, id: 'media.volume' }],
    ['wl channel', { name: 'Music', sub: 'Personal', g: 'music_note', hue: 150, v: 0.3, val: '30', id: 'wl.channel' }],
    ['wl mix', { name: 'Stream Mix', sub: 'Mix master', g: 'podcasts', v: 0.65, val: '65', id: 'wl.mix', muted: true }],
    ['wl out', { name: 'Headphones', sub: 'Wave:XLR out', g: 'headphones', v: 0.72, val: '72', id: 'wl.out' }],
  ],
  mixer: [
    ['6ch', KINDS.mixer.d],
    ['meters', { channels: KINDS.mixer.d.channels.map((c, i) => ({ ...c, lv: LOUD[i] })) }, true],
    ['icons out', KINDS.mixer.d, false, true],
    ['mix switch', { ...KINDS.mixer.d, head: { txt: 'Personal muted', g: 'headphones', alert: true } }],
  ],
  mic: [
    ['mic', KINDS.mic.d],
    ['muted', { ...KINDS.mic.d, muted: true }],
    ['meters', KINDS.mic.d, true],
    ['no balance', { ...KINDS.mic.d, mix: undefined }],
  ],
}
/** Sizes the app offers (catalog / plugin manifests): none may be blocked. */
const OFFERED: Record<string, string> = {
  value: '1x1 2x1 1x2 2x2',
  graph: '2x2 3x2 4x2 2x3 3x3 4x3 3x4 4x4',
  speedo: '2x1 3x1 2x2 3x2 2x3 3x3 4x3 3x4 4x4',
  bar: '2x1 3x1 4x1 2x2 3x2 4x2 1x3 1x4',
  mixer: '2x2 3x2 4x2 4x3 4x4 2x4 3x4 3x3',
  slider: '2x1 3x1 4x1 1x2 1x3 1x4 2x2 2x3',
  mic: '1x1 2x1 2x2 1x3 2x4',
  scenes: '1x1 2x1 2x2 4x2 4x4 4x8 2x4',
  playlists: '1x1 2x2 4x2 4x4 4x8',
  voice: '2x2 4x2 4x3 4x4',
  friend: '1x1 2x1 2x2 4x2 4x4 2x4',
  game: '1x1 2x1 2x2 4x2 2x3',
  action: '1x1 2x1 3x1 4x1 2x2',
  nowPlaying: '1x1 4x1 4x2 4x3 2x4 3x4',
  lyrics: '2x2 4x2 4x3 4x4',
}

function sweep() {
  const issues: string[] = []
  let frames = 0
  for (const [kid, sizes] of Object.entries(OFFERED))
    for (const [w, h] of sizes.split(' ').map((x) => x.split('x').map(Number)))
      for (const cell of CELLS) {
        if (w > colsOf(cell)) continue
        const k = KINDS[kid as keyof typeof KINDS] as Kind<unknown>
        if (frameTile(k, spanPx(w, cell), spanPx(h, cell), { cell }).id === 'blocked')
          issues.push(`${kid} | offered size blocked :: ${w}x${h}@${cell}`)
      }
  for (const [kid, k] of Object.entries(KINDS) as [string, Kind<unknown>][])
    for (const [vn, d, met, iconsOut] of VARIANTS[kid] ?? [['default', k.d]])
      for (const cell of CELLS)
        for (let w = 1; w <= Math.min(4, colsOf(cell)); w++)
          for (let h = 1; h <= Math.min(8, rowsOf(cell)); h++) {
            const f = frameTile(k, spanPx(w, cell), spanPx(h, cell), { cell, d, met, iconsOut })
            frames++
            const at = (what: string, ex: string) =>
              issues.push(`${kid}/${f.id} | ${what} :: ${vn} ${w}x${h}@${cell} ${ex}`)
            const ts = f.nodes.flatMap((n) => (n.k === 't' && n.txt ? [{ n, b: textBox(n) }] : []))
            // A fader's handle (drawn just before its zone) overhangs the track: not a plate (canon lint: `hd`).
            const rs = f.nodes.filter(
              (n, i) =>
                n.k === 'r' && n.bg !== 'transparent' && n.op > 0.2 && !f.nodes[i + 1]?.hit?.startsWith('fader:'),
            )
            const is = f.nodes.filter((n) => n.k === 'i')
            for (const { n, b } of ts) {
              // Too long at 11 px scrolls whole (`mq`, user 2026-11-30): only one line is allowed then.
              if (b.clip && !(n.mq && n.lc === 1)) at('text clipped', `"${n.txt}"`)
              if (b.vclip) at('text taller than its box', `"${n.txt}"`)
              if (n.fs * f.s < 10.5) at('text under 11px', `"${n.txt}" ${(n.fs * f.s).toFixed(1)}px`)
              if (b.x < -1 || b.y < -1 || b.x + b.w > f.dw + 1 || b.y + b.h > f.dh + 1)
                at('text outside tile', `"${n.txt}"`)
            }
            for (let i = 0; i < ts.length; i++)
              for (let j = i + 1; j < ts.length; j++)
                // A deco text is glyph art (a gauge's number, initials): its line box may touch the label under it.
                if (!ts[i].n.deco && !ts[j].n.deco && inter(ts[i].b, ts[j].b) > 6)
                  at('text over text', `"${ts[i].n.txt}" / "${ts[j].n.txt}"`)
            // …and a badge may sit on its corner (the voice grid's mic_off on a face).
            for (const { n, b } of ts)
              for (const p of rs)
                if (!n.deco && inter(b, p) > 6 && !inside(b, p)) at('text crosses a plate', `"${n.txt}"`)
            for (const ic of is)
              for (const { n, b } of ts)
                if (!n.deco && inter(ic, b) > 6) at('icon over text', `${ic.k === 'i' && ic.g} / "${n.txt}"`)
            for (const p of [...rs, ...is])
              if (p.x < -3 || p.y < -3 || p.x + p.w > f.dw + 3 || p.y + p.h > f.dh + 3) at('element outside tile', '')
            // Faders (their whole box — the `fader:` zone, not a half that is short beside the handle): ≥ 28 px thick.
            for (const z of f.nodes)
              if (z.hit?.startsWith('fader:')) {
                const thick = Math.min(z.w, z.h) * f.s
                if (thick < 27.5) at('fader thinner than 28px', `${thick.toFixed(0)}px`)
              }
          }
  return { frames, issues }
}

describe('the design sweep (tile-sizing-lint.js)', () => {
  it('finds nothing in any kind, size, cell or data variant', () => {
    const { frames, issues } = sweep()
    expect(frames).toBeGreaterThan(2700)
    // Grouped, a few examples each, so a failure reads like the lint's report.
    const groups = new Map<string, string[]>()
    for (const s of issues) {
      const [key, ex] = s.split(' :: ')
      groups.set(key, [...(groups.get(key) ?? []), ex])
    }
    expect([...groups].map(([k, ex]) => `${ex.length} ${k} :: ${ex.slice(0, 4).join(' ; ')}`)).toEqual([])
  })
})
