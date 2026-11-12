#!/usr/bin/env node
// Fails the commit if a staged source file is too large — split it by responsibility (same rule as Lazarus,
// docs/CLEAN_CODE.md §3 there). lint-staged passes the staged file paths.
import { readFileSync } from 'node:fs'
import { relative } from 'node:path'

const MAX = 400

// Oversized files that predate the rule: debt to pay down. This list only ever SHRINKS — split a file below the
// limit and drop it here. Never add an entry; write the new module small instead.
const GRANDFATHERED = new Set([
  'packages/core/src/steamLayout.ts',
  'packages/core/src/steamSocial.ts',
  'packages/core/src/waveTiles.ts',
  'packages/core/src/weatherTiles.ts',
  'packages/native/src/components/tiles/PlaylistGrid.tsx',
  'packages/native/src/components/tiles/QueueWidget.tsx',
  'packages/native/src/components/tiles/SteamTile.tsx',
  'packages/native/src/components/tiles/VoiceGridPopup.tsx',
  'packages/native/src/components/tiles/WaveTile.tsx',
  'packages/native/src/controls/feedback.tsx',
  'packages/native/src/controls/fields.tsx',
  'packages/native/src/controls/inputs.tsx',
  'packages/web/src/grid/GridCanvas.tsx',
  'apps/demo/src/dom/parity.web.tsx',
  'apps/demo/src/sections/parityNative.tsx',
])

const offenders = []
for (const arg of process.argv.slice(2)) {
  const rel = relative(process.cwd(), arg).replace(/\\/g, '/')
  if (GRANDFATHERED.has(rel) || rel.includes('.test.')) continue
  let lines
  try {
    lines = readFileSync(arg, 'utf8').split('\n').length
  } catch {
    continue // deleted / renamed — nothing to measure
  }
  if (lines > MAX) offenders.push(`${rel} (${lines} lines)`)
}

if (offenders.length) {
  console.error(`\n✖ File(s) over ${MAX} lines — split by responsibility:`)
  for (const o of offenders) console.error(`    ${o}`)
  console.error('')
  process.exit(1)
}
