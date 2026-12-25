// States as the design draws them, read from the stylesheets: jsdom neither lays out nor hovers.
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const css = (name: string) =>
  readFileSync(new URL(name, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
/** The declarations of the rule whose selector list ends in `selector`. */
const rule = (name: string, selector: string) => {
  const sheet = css(name)
  const at = sheet.lastIndexOf(`${selector} {`)
  if (at < 0) throw new Error(`${name}: no rule for ${selector}`)
  return sheet.slice(sheet.indexOf('{', at) + 1, sheet.indexOf('}', at))
}

it('a pressed outlined or text button, on touch too, turns --vsl-s3', () => {
  const sheet = css('buttons.css')
  const press = '.vsl-button[data-variant="text"]:active:not(:disabled, [data-disabled])'
  expect(rule('buttons.css', press)).toContain('background: var(--vsl-s3)')
  // same specificity as the hover rule, so it has to come later
  expect(sheet.indexOf(press)).toBeGreaterThan(sheet.indexOf('.vsl-button[data-variant="text"]:hover'))
  expect(rule('buttons.css', '.vsl-icon-button:active:not(:disabled, [data-disabled])')).toContain(
    '--_fg: var(--vsl-on)',
  )
})

it('the floating tab bar is --vsl-s3 and its hovered tab --vsl-s2', () => {
  expect(rule('floatbar.css', '.vsl-floating-tab-bar')).toContain(
    'background: var(--vsl-floating-tab-bar-bg, var(--vsl-s3))',
  )
  const hover = rule('floatbar.css', '.vsl-floating-tab-bar__tab:not([data-selected], :disabled):hover')
  expect(hover.trim()).toBe('background: var(--vsl-s2);')
})

it('a hovered checkbox, radio ring or icon cell fills --vsl-s3', () => {
  for (const [sheet, selector] of [
    ['check.css', ':hover > .vsl-check__box:not([data-checked])'],
    ['radio.css', '.vsl-radio-group__option:not([data-selected], :disabled):hover .vsl-radio-group__ring'],
    ['icongrid.css', '.vsl-icon-grid__cell:not([data-selected], :disabled):hover'],
  ] as const)
    expect(rule(sheet, selector), sheet).toContain('background: var(--vsl-s3)')
})

it('a focused slider rings its handle, not the whole track', () => {
  expect(rule('slider.css', '.vsl-slider__track:focus-visible').trim()).toBe('outline: none;')
  expect(rule('slider.css', '.vsl-slider__track:focus-visible .vsl-slider__handle')).toContain('--vsl-focus-ring')
})

it('a disabled stepper dims once, as a whole', () => {
  expect(rule('stepper.css', '.vsl-stepper[data-disabled]')).toContain('opacity: 0.45')
  expect(css('stepper.css')).not.toMatch(/__button:disabled[^{]*\{[^}]*opacity/)
})
