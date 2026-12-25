import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Every length of a component follows `--vsl-scale`, every corner `--vsl-radius-scale` too, and every text has a font
// of the library (docs/STYLING.md, "Sizes"). The tile chrome is px on purpose: a grid is as big as its `cell`.
const SRC = join(import.meta.dirname, '..')
const FILES = [
  'Icon.css',
  ...readdirSync(join(SRC, 'components')).flatMap((f) => (/\.css$/.test(f) ? `components/${f}` : [])),
]
const LENGTH =
  /^((min|max)-)?(width|height)$|^(padding|margin|inset)(-|$)|^((row|column)-)?gap$|^(top|left|right|bottom|flex-basis|font|font-size)$/

interface Decl {
  file: string
  rule: string
  prop: string
  value: string
}
const decls: Decl[] = FILES.flatMap((file) => {
  const css = readFileSync(join(SRC, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  return [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].flatMap(([, rule = '', body = '']) =>
    body.split(/;\s*\n/).flatMap((line) => {
      const i = line.indexOf(':')
      return i < 0 ? [] : { file, rule: rule.trim(), prop: line.slice(0, i).trim(), value: line.slice(i + 1).trim() }
    }),
  )
})
const show = (d: Decl) => `${d.file}: ${d.rule} { ${d.prop}: ${d.value} }`
/** The px in a value that no scale multiplies. A hairline (up to 1px) stays one at any scale. */
const loose = (v: string) =>
  [...v.matchAll(/(?<![\w.-])(-?[\d.]+)px(?! \* var\(--vsl-scale)/g)].filter(([, n]) => Math.abs(Number(n)) > 1)

describe('the global knobs reach every component', () => {
  it('reads the stylesheets', () => {
    expect(decls.length).toBeGreaterThan(1500)
  })

  it('--vsl-scale: no length of its own px', () => {
    const own = decls.filter((d) => LENGTH.test(d.prop) && loose(d.value).length > 0)
    // A popup keeps 16px clear of the window's edges, whatever its own size; a crumb is never a smaller target.
    expect(
      own.map(show).filter((s) => !s.includes('100vw - 16px') && !s.includes('__crumb { min-height: 24px')),
    ).toEqual([])
  })

  it('--vsl-radius-scale: no corner of its own', () => {
    const own = decls.filter(
      (d) =>
        /radius$/.test(d.prop) &&
        /\d(px|%)/.test(d.value) &&
        !d.value.includes('--vsl-radius-scale') &&
        !d.value.includes('var(--_r)'),
    )
    // What is a circle by its meaning, not by its style.
    const CIRCLE = /avatar|status-dot|radio-group__(ring|dot)|slider__end|marks__tick/
    expect(own.map(show).filter((s) => !CIRCLE.test(s))).toEqual([])
  })

  it('--vsl-font-scale: text follows it', () => {
    const own = decls.filter(
      (d) => d.prop === 'font-size' && /px/.test(d.value) && !d.value.includes('--vsl-font-scale'),
    )
    expect(own.map(show)).toEqual([])
  })

  it('the UI font: every text has it from its component, not from the page', () => {
    const block = (rule: string) => /\.(vsl-[a-z-]+?)(?=__|[^a-z-]|$)/.exec(rule)?.[1] ?? rule
    const has = (test: (d: Decl) => boolean) => decls.some((d) => /^font(-family)?$/.test(d.prop) && test(d))
    const bare = decls.filter(
      (d) =>
        d.prop === 'font-size' &&
        !has((f) => f.rule === d.rule && f.file === d.file) &&
        !has((f) => f.rule.split(/,\s*/).includes(`.${block(d.rule)}`)),
    )
    expect([...new Set(bare.map((d) => `${d.file}: ${d.rule}`))]).toEqual([])
  })
})

describe('the React Native controls', () => {
  it('radiusScale: no corner of its own', () => {
    const dir = join(SRC, '../../native/src/controls')
    const own = readdirSync(dir)
      .filter((f) => /\.tsx$/.test(f) && !/test/.test(f))
      .flatMap((f) =>
        [...readFileSync(join(dir, f), 'utf8').matchAll(/border\w*Radius: [\d.]+/g)].map(([m]) => `${f}: ${m}`),
      )
    // Circles: the radio ring and its dot, a status dot and its halo.
    expect(own.sort()).toEqual([
      'feedback.tsx: borderRadius: 4',
      'feedback.tsx: borderRadius: 7',
      'radio.tsx: borderRadius: 11',
      'radio.tsx: borderRadius: 5',
    ])
  })

  it('Safari on a phone zooms into no field: base.css keeps the text of every one large enough', () => {
    const base = readFileSync(join(SRC, 'styles/base.css'), 'utf8')
    const ios = base.slice(base.indexOf('@supports (-webkit-touch-callout: none)')).split('\n  }\n')[0]
    const typed = readdirSync(join(SRC, 'components')).flatMap((f) => {
      if (!/(?<!\.test)\.tsx$/.test(f)) return []
      const code = readFileSync(join(SRC, 'components', f), 'utf8')
      return [...code.matchAll(/<(?:input|textarea)\b[^>]*?(vsl-[\w-]+)/g)].flatMap(([, c = '']) => c)
    })
    expect(typed.length).toBeGreaterThan(6)
    expect(typed.filter((c) => !ios?.includes(`.${c}`))).toEqual([])
  })
})
