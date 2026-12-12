import { afterEach, describe, expect, it, vi } from 'vitest'
import { ICON_FALLBACK, ICON_PATHS, iconBolt, iconPlayArrow } from './paths'
import { normalizeIconName, iconPath, registerIcons, resolveIcon, UI_ICONS } from './registry'

afterEach(() => vi.restoreAllMocks())

describe('icon set', () => {
  it('exports every icon by name and as a named constant', () => {
    expect(ICON_PATHS.bolt).toBe(iconBolt)
    expect(ICON_PATHS.play_arrow).toBe(iconPlayArrow)
    expect(ICON_PATHS[ICON_FALLBACK]).toBe(UI_ICONS.extension)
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

  it('serves UI glyphs without registration and others only once registered', () => {
    expect(iconPath('close')).toBe(UI_ICONS.close)
    expect(iconPath('sz_probe')).toBeUndefined()
    registerIcons({ 'sz-probe': 'M0 0h24v24H0z' })
    expect(iconPath('sz_probe')).toBe('M0 0h24v24H0z')
    registerIcons({ close: 'M1 1' })
    expect(iconPath('close')).toBe('M1 1')
    registerIcons({ close: UI_ICONS.close })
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
