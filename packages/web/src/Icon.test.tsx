/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ARROW_ICON, iconBolt, registerIcons } from '@unspoken/vessel-ui-core'
import { UI_ICONS } from '@unspoken/vessel-ui-core/internal'
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Icon } from './Icon'

const d = (c: HTMLElement) => c.querySelector('path')?.getAttribute('d')

describe('Icon', () => {
  it('draws a raw path, a built-in UI glyph, or a registered name', () => {
    expect(d(render(<Icon name={iconBolt} />).container)).toBe(iconBolt)
    expect(d(render(<Icon name="chevron-right" />).container)).toBe(UI_ICONS.chevron_right)
    registerIcons({ bolt: iconBolt })
    expect(d(render(<Icon name="bolt" />).container)).toBe(iconBolt)
  })

  it('`filled` draws the filled glyph, or the plain one where there is no other', () => {
    expect(d(render(<Icon name="error" filled />).container)).toBe(UI_ICONS.error_fill)
    expect(d(render(<Icon name="error" />).container)).toBe(UI_ICONS.error)
    expect(d(render(<Icon name="close" filled />).container)).toBe(UI_ICONS.close)
  })

  it('an unregistered name warns and draws the fallback', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(d(render(<Icon name="zz_web_missing" />).container)).toBe(UI_ICONS.extension)
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })

  it('is decorative without a title and an image with one', () => {
    const svg = render(<Icon name="check" title="Done" />).container.querySelector('svg')
    expect(svg?.getAttribute('role')).toBe('img')
    expect(svg?.getAttribute('aria-label')).toBe('Done')
    const plain = render(<Icon name="check" />).container.querySelector('svg')
    expect(plain?.getAttribute('aria-hidden')).toBe('true')
  })
})

// Components draw some glyphs on their own: those must be in UI_ICONS, or per-component imports would show the
// fallback for them. Scan the sources for literal names next to `name=` / `icon:` / defaults.
describe('UI glyphs', () => {
  const dir = join(__dirname, 'components')
  const files = [join(__dirname, 'chrome.tsx'), ...readdirSync(dir).map((f) => join(dir, f))].filter(
    (f: string) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'),
  )
  const pattern =
    /(?:name=["']([a-z_]+)["']|name=\{[\w.]+ \? '([a-z_]+)' : '([a-z_]+)'\}|icon: '([a-z_]+)'|(?:icon|glyph) = '([a-z_]+)'|\['([a-z_]+)', 'var\(--)/g

  it('every glyph a component draws by itself is built in', () => {
    const used = new Set<string>(Object.values(ARROW_ICON).flatMap((a) => [a.grow, a.shrink]))
    for (const f of files) {
      for (const m of readFileSync(f, 'utf8').matchAll(pattern)) {
        for (const n of m.slice(1)) if (n) used.add(n)
      }
    }
    expect(used.size).toBeGreaterThan(20)
    expect([...used].filter((n) => !(n in UI_ICONS))).toEqual([])
  })

  it('so is the filled form of those it draws filled', () => {
    // the status maps (toast, alert, note, drop area) and the literal or default names next to `filled`
    const used = ['info', 'check_circle', 'warning', 'error', 'delete', 'folder', 'person', 'lock', 'cancel']
    for (const f of files)
      for (const m of readFileSync(f, 'utf8').matchAll(/name="([a-z_]+)" filled/g)) if (m[1]) used.push(m[1])
    expect(used.filter((n) => !(`${n}_fill` in UI_ICONS))).toEqual([])
  })
})
