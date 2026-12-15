#!/usr/bin/env node
// Compares two folders of fixture shots (shoot.mjs) pixel by pixel and writes a before | after | diff strip for each
// shot that changed (`<shot>.diff.png`; only those are ever cleared from the diff dir). Exits 1 when any shot changed, is missing or changed size.
//
//   node scripts/visual/compare.mjs <before-dir> <after-dir> [diff-dir] [fixture-id-prefix]
//
// shoot.mjs holds every animation still, so what is left between two shoots of one build is rasterisation: gradients
// and edges off by a level or two, and a stray pixel up to ~14. A pixel counts when a channel moves by more than 8, and
// a shot changed when 8 or more pixels did: a changed digit, a glyph or a 1-px border all count. Without a diff dir it
// makes a new one in the system temp folder (kept only if it holds strips); a given one must be empty or one this script made (it leaves a marker
// file), never a folder of shots, and its old strips are cleared first, so every strip in it is from this run.
// Comparing nothing is an error.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'

const [before, after, given, only = ''] = process.argv.slice(2)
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
const gone = readdirSync(before).filter((f) => f.endsWith('.png') && f.startsWith(only) && !shots.includes(f))
if (!shots.length && !gone.length) {
  console.error(`nothing to compare: no shots${only ? ` starting "${only}"` : ''} in ${before} or ${after}`)
  process.exit(2)
}
// Without a diff dir, a new one of its own in the temp folder. A given one gets its strips cleared only if it is ours
// (the marker) or empty: a mistyped argument must never wipe a folder of shots.
const diffDir = given || mkdtempSync(join(tmpdir(), 'lazarus-visual-diffs-'))
const MARK = '.lazarus-visual-diffs-2' // (-2: strips named *.diff.png; an older folder isn't reused)
const STRIP = '.diff.png'
if (existsSync(diffDir) && !statSync(diffDir).isDirectory()) {
  console.error(`${diffDir} is a file, not a folder: give a diff dir`)
  process.exit(2)
}
const ours = existsSync(join(diffDir, MARK))
if (
  (existsSync(diffDir) && [before, after].some((d) => realpathSync(d) === realpathSync(diffDir))) ||
  (!ours && existsSync(diffDir) && readdirSync(diffDir).length)
) {
  const older = existsSync(join(diffDir, '.lazarus-visual-diffs'))
    ? ' (it is from an older compare.mjs: delete it)'
    : ''
  console.error(`${diffDir} is not an empty folder or one compare.mjs made${older}: give another diff dir`)
  process.exit(2)
}
mkdirSync(diffDir, { recursive: true })
writeFileSync(join(diffDir, MARK), '')
// Only its own strips go (shoot.mjs keeps dots out of shot names, so no shot is *.diff.png), whatever else is there.
for (const f of readdirSync(diffDir)) if (f.endsWith(STRIP)) rmSync(join(diffDir, f))
let same = 0
let strips = 0
const changed = []
// Its own temp folder goes again unless it holds a strip (also when a shot can't be read).
process.on('exit', () => {
  if (!given && !strips) rmSync(diffDir, { recursive: true, force: true })
})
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
    writeFileSync(join(diffDir, f.replace(/\.png$/, STRIP)), strip(a, b, mask))
    strips++
  } else same++
}
for (const f of gone) changed.push(`GONE  ${f}`)
for (const line of changed) console.log(line)
const kept = given ? '' : ' (kept to look at: delete it when done)'
console.log(
  `${same}/${shots.length} same (rasterisation noise ignored)${strips ? `; strips in ${diffDir}${kept}` : ''}`,
)
process.exitCode = changed.length ? 1 : 0
