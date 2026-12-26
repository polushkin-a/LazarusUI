// States as the design draws them, read from the stylesheets: jsdom neither lays out nor hovers.
import { readdirSync, readFileSync } from 'node:fs'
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

it.each([
  ['textfield.css', '.vsl-text-field__pill'],
  ['textfield.css', '.vsl-text-area__input'],
  ['fieldlabel.css', '.vsl-field-text'],
  ['search.css', '.vsl-search-bar'],
  ['secret.css', '.vsl-secret-field__pill'],
  ['select.css', '.vsl-select__head'],
  ['stepper.css', '.vsl-stepper'],
  ['files.css', '.vsl-path-field__pill'],
  ['shortcut.css', '.vsl-shortcut-recorder__pad'],
  ['toggle.css', '.vsl-toggle__track'],
])('%s: %s has an edge to be seen by, before any ring', (sheet, selector) => {
  const at = css(sheet).indexOf(`${selector} {`)
  const own = css(sheet).slice(at, css(sheet).indexOf('}', at))
  expect(own).toMatch(/box-shadow: inset 0 0 0 [12]px var\(--vsl-(field|toggle)-edge, var\(--vsl-edge\)\)/)
})

it('high contrast drops shadows and backgrounds: a focus shown by one alone gets an outline there', () => {
  const missing: string[] = []
  for (const name of readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.css'))) {
    const [usual = '', ...forced] = css(name).split('@media (forced-colors: active)')
    for (const [, selectors = '', body = ''] of usual.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
      const focus = selectors.split(',').filter((s) => /:focus|\[data-focused\]/.test(s))
      if (/outline:|^ opacity/.test(body) || !/box-shadow|background/.test(body)) continue
      for (const part of focus) {
        // the element that has the focus, whatever else is asked of it
        const own = part.trim().replace(/:not\(.*?\)|\[data-invalid\]|\[aria-invalid="true"\]/g, '')
        const rules = forced.join().replace(/:not\(.*?\)/g, '')
        const at = rules.indexOf(own)
        if (at < 0 || !/^[^{}]*\{[^}]*outline: 2px solid Highlight/.test(rules.slice(at)))
          missing.push(`${name} ${own}`)
      }
    }
  }
  expect(missing).toEqual([])
})

it('a press on something else in it, or on what is disabled, squishes nothing', () => {
  expect(rule('listrow.css', '.vsl-list-row:not([data-disabled]):has(> .vsl-list-row__action:active)')).toContain(
    'scale',
  )
  expect(rule('connectedgroup.css', '.vsl-connected-group__item:active:where(:not(:disabled))').length).toBeGreaterThan(
    5,
  )
  expect(css('connectedgroup.css')).not.toMatch(/__item:active \{/)
})

it('a tree row grows with large text', () => {
  expect(rule('tree.css', '.vsl-tree-select__row')).toMatch(/ min-height: /)
})
