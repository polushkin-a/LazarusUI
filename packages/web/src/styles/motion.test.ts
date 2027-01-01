// motion.css is generated from @unspoken/vessel-ui-core's MOTION_CSS (scripts/gen-css.mjs). This fails when someone edits
// one side only: change src/css.ts in core, then run `npm run css`.
import { readFileSync } from 'node:fs'
import { MOTION_CSS } from '@unspoken/vessel-ui-core/internal'
import { describe, expect, it } from 'vitest'

// Formatting aside (the file is biome-formatted, the string is compact): comments, whitespace and the
// spacing around punctuation don't count.
const norm = (css: string) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};:,()/])\s*/g, '$1')
    .trim()

describe('motion.css', () => {
  it('matches the core source (run `npm run css` after editing core/src/css.ts)', () => {
    const file = readFileSync(new URL('./motion.css', import.meta.url), 'utf8')
    expect(norm(file)).toBe(norm(`@layer vessel { ${MOTION_CSS} }`))
  })
})
