#!/usr/bin/env node
// Compares two folders of fixture shots (shoot.mjs) pixel by pixel and writes a before | after | diff strip for each
// shot that changed. Exits 1 when any shot changed, is missing or changed size.
//
//   node scripts/visual/compare.mjs <before-dir> <after-dir> [diff-dir] [fixture-id-prefix]
//
// shoot.mjs holds every animation still, so what is left between two shoots of one build is rasterisation: gradients
// and edges off by a level or two, and a stray pixel up to ~14. A pixel counts when a channel moves by more than 8, and
// a shot changed when 8 or more pixels did: a changed digit, a glyph or a 1-px border all count. The diff dir defaults
// to one in the system temp folder; its old strips are cleared first, so every strip in it is from this run.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'

const [before, after, diffDir = join(tmpdir(), 'lazarus-visual-diffs'), only = ''] = process.argv.slice(2)
if (!before || !after) {
  console.error('usage: compare.mjs <before-dir> <after-dir> [diff-dir] [fixture-id-prefix]')
  process.exit(2)
}

const PX = 8
const MIN_PX = 8
const GAP = 4

const read = (f) => PNG.sync.read(readFileSync(f))

/** Before, after and the differing pixels (white on black) side by side. */
function strip(a, b, mask) {
  const out = new PNG({ width: a.width * 3 + GAP * 2, height: a.height })
  out.data.fill(0)
  const put = (img, x0) => {
    for (let y = 0; y < img.height; y++)
      for (let x = 0; x < img.width; x++) {
        const s = (y * img.width + x) * 4
        const d = (y * out.width + x0 + x) * 4
        out.data[d] = img.data[s]
        out.data[d + 1] = img.data[s + 1]
        out.data[d + 2] = img.data[s + 2]
        out.data[d + 3] = 255
      }
  }
  put(a, 0)
  put(b, a.width + GAP)
  put(mask, (a.width + GAP) * 2)
  return PNG.sync.write(out)
}

const shots = readdirSync(after).filter((f) => f.endsWith('.png') && f.startsWith(only))
let same = 0
const changed = []
mkdirSync(diffDir, { recursive: true })
for (const f of readdirSync(diffDir)) if (f.endsWith('.png')) rmSync(join(diffDir, f))
for (const f of shots.sort()) {
  if (!existsSync(join(before, f))) {
    changed.push(`NEW   ${f}`)
    continue
  }
  const a = read(join(before, f))
  const b = read(join(after, f))
  if (a.width !== b.width || a.height !== b.height) {
    changed.push(`SIZE  ${f} ${a.width}×${a.height} → ${b.width}×${b.height}`)
    continue
  }
  const mask = new PNG({ width: a.width, height: a.height })
  let px = 0
  for (let i = 0; i < a.data.length; i += 4) {
    const off =
      Math.abs(a.data[i] - b.data[i]) > PX ||
      Math.abs(a.data[i + 1] - b.data[i + 1]) > PX ||
      Math.abs(a.data[i + 2] - b.data[i + 2]) > PX
    if (off) px++
    mask.data.fill(off ? 255 : 0, i, i + 3)
    mask.data[i + 3] = 255
  }
  const share = px / (a.width * a.height)
  if (px >= MIN_PX) {
    changed.push(`${(share * 100).toFixed(2).padStart(6)}% ${String(px).padStart(6)}px ${f}`)
    writeFileSync(join(diffDir, f), strip(a, b, mask))
  } else same++
}
const gone = readdirSync(before).filter((f) => f.endsWith('.png') && f.startsWith(only) && !shots.includes(f))
for (const f of gone) changed.push(`GONE  ${f}`)
for (const line of changed) console.log(line)
console.log(`${same}/${shots.length} same (rasterisation noise ignored); strips in ${diffDir}`)
process.exitCode = changed.length ? 1 : 0
