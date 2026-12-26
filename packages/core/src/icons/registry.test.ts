import { afterEach, describe, expect, it, vi } from 'vitest'
import { ICON_FALLBACK, ICON_PATHS } from './all'
import { iconBolt, iconPlayArrow } from './paths'
import { iconBoltFill } from './paths-fill'
import { normalizeIconName, iconPath, registerIcons, resolveIcon, UI_ICONS } from './registry'

afterEach(() => vi.restoreAllMocks())

describe('icon set', () => {
  it('exports every icon by name and as a named constant', () => {
    expect(ICON_PATHS.bolt).toBe(iconBolt)
    expect(ICON_PATHS.play_arrow).toBe(iconPlayArrow)
    expect(ICON_PATHS[ICON_FALLBACK]).toBe(UI_ICONS.extension)
  })

  it('a filled glyph always has an outlined one, and is never a copy of it', () => {
    expect(ICON_PATHS.bolt_fill).toBe(iconBoltFill)
    const filled = Object.keys(ICON_PATHS).filter((n) => n.endsWith('_fill'))
    expect(filled.length).toBeGreaterThan(100)
    for (const n of filled) {
      const plain = ICON_PATHS[n.slice(0, -5)]
      expect(plain, n).toBeTruthy()
      expect(ICON_PATHS[n], n).not.toBe(plain)
    }
  })

  it('UI glyphs are a subset of the set', () => {
    for (const [name, d] of Object.entries(UI_ICONS)) expect(ICON_PATHS[name], name).toBe(d)
  })
})

describe('icon registry', () => {
  it('normalises hyphen names', () => {
    expect(normalizeIconName('arrow-back')).toBe('arrow_back')
    expect(iconPath('chevron-left')).toBe(UI_ICONS.chevron_left)
  })

  it('a name every object has is no icon', () => {
    for (const name of ['constructor', 'toString', '__proto__']) expect(iconPath(name), name).toBeUndefined()
  })

  it('serves UI glyphs without registration and others only once registered', () => {
    expect(iconPath('close')).toBe(UI_ICONS.close)
    expect(iconPath('sz_probe')).toBeUndefined()
    registerIcons({ 'sz-probe': 'M0 0h24v24H0z' })
    expect(iconPath('sz_probe')).toBe('M0 0h24v24H0z')
    registerIcons({ close: 'M1 1' })
    expect(iconPath('close')).toBe('M1 1')
    registerIcons({ close: UI_ICONS.close })
  })

  it('serves the filled glyph where there is one, and the plain one otherwise', () => {
    expect(iconPath('error', true)).toBe(UI_ICONS.error_fill)
    expect(iconPath('close', true)).toBe(UI_ICONS.close)
    expect(iconPath('bolt', true, ICON_PATHS)).toBe(iconBoltFill)
    registerIcons({ bolt: iconBolt, bolt_fill: iconBoltFill })
    expect([iconPath('bolt'), iconPath('bolt', true)]).toEqual([iconBolt, iconBoltFill])
    expect(resolveIcon('bolt', true)).toBe(iconBoltFill)
  })

  it('your own glyph under a known name is never swapped for our filled one', () => {
    registerIcons({ person: 'M1 1', bolt: iconBolt, bolt_fill: iconBoltFill })
    expect(iconPath('person', true)).toBe('M1 1')
    expect(iconPath('person', true, ICON_PATHS)).toBe('M1 1')
    registerIcons({ bolt: 'M2 2' })
    expect(iconPath('bolt', true)).toBe('M2 2')
    registerIcons({ bolt: 'M2 2', bolt_fill: 'M3 3' })
    registerIcons({ bolt: 'M2 2' }) // the same glyph again keeps its filled form
    expect(iconPath('bolt', true)).toBe('M3 3')
    // both forms at once, the filled one named first
    registerIcons({ bolt_fill: 'M5 5', bolt: 'M6 6' })
    expect([iconPath('bolt'), iconPath('bolt', true)]).toEqual(['M6 6', 'M5 5'])
    // the checkbox asks for `check_bold`
    registerIcons({ check: 'M4 4' })
    expect(iconPath('check_bold')).toBe('M4 4')
    registerIcons({ check: UI_ICONS.check, person: UI_ICONS.person })
    expect([iconPath('check_bold'), iconPath('person', true)]).toEqual([UI_ICONS.check_bold, UI_ICONS.person_fill])
  })

  it('a form the icon does not have is its plain glyph, whichever way it is asked for', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveIcon('close_fill')).toBe(UI_ICONS.close)
    expect(resolveIcon('error_fill', true)).toBe(UI_ICONS.error_fill)
    expect(resolveIcon('arrow-back-fill')).toBe(UI_ICONS.arrow_back)
    expect(warn).not.toHaveBeenCalled()
  })

  it('takes a path for the icon it is, and no name of the set for a path', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const d of [...Object.values(ICON_PATHS), 'M12 2 L22 22 L2 22 Z', 'm-5.5,3h2', 'M5-3h2'])
      expect(resolveIcon(d, true)).toBe(d)
    for (const name of Object.keys(ICON_PATHS)) expect(iconPath(name, false, ICON_PATHS)).not.toBe(name)
    expect(warn).not.toHaveBeenCalled()
  })

  it('resolves unknown names to the fallback and warns once per name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveIcon('zz_missing')).toBe(UI_ICONS.extension)
    expect(resolveIcon('zz_missing')).toBe(UI_ICONS.extension)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toMatch(/"zz_missing" is not registered/)
    expect(resolveIcon('check')).toBe(UI_ICONS.check)
  })
})
