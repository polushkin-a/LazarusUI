// The motion of the design, read from the stylesheets: what moves on which curve and for how long.
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const css = (f: string) => readFileSync(new URL(`./${f}.css`, import.meta.url), 'utf8')
/** The declarations of the rule with exactly this selector. */
const rule = (f: string, selector: string) =>
  css(f)
    .split('}')
    .map((r) => r.split('{'))
    .filter((p) => p.at(-2)?.split('*/').at(-1)?.trim().replace(/\s+/g, ' ') === selector)
    .map((p) => p.at(-1)?.replace(/\s+/g, ' '))
    .join(' ')

it('a chip morphs in 360 ms and changes colour in 230, like the switch', () => {
  expect(rule('chip', '.vsl-chip')).toContain(
    'border-radius 0.36s var(--vsl-sp-fast), background-color 0.23s var(--vsl-fx), color 0.23s var(--vsl-fx)',
  )
  for (const part of ['track', 'knob'])
    expect(rule('toggle', `.vsl-toggle__${part}`), part).toContain('background-color 0.23s var(--vsl-fx')
})

it('a drawer comes in on a spring, a sheet a little faster, and both leave quickly', () => {
  expect(rule('drawer', '.vsl-drawer')).toContain('vslDrawerIn 0.6s var(--vsl-sp-def)')
  expect(rule('drawer', '.vsl-drawer[data-side="bottom"]')).toContain('animation-duration: 0.43s')
  expect(rule('drawer', '.vsl-drawer-scrim[data-closing] > .vsl-drawer')).toContain(
    'animation-duration: 0.24s; animation-timing-function: var(--vsl-fx)',
  )
})

it('the spring takes a drawer past its edge, and more of its own colour shows there', () => {
  expect(rule('drawer', '.vsl-drawer::after')).toContain('background: inherit')
  for (const [side, at] of [
    ['', 'inset-inline: 100% 0'],
    ['[data-side="start"]', 'inset-inline: 0 100%'],
    ['[data-side="bottom"]', 'inset-block: 100% 0'],
  ])
    expect(rule('drawer', `.vsl-drawer${side}::after`)).toContain(at)
  // The scrim must not become scrollable by it: focus moving in would scroll the whole panel off its edge.
  expect(rule('drawer', '.vsl-drawer-scrim')).toContain('overflow: clip')
})
