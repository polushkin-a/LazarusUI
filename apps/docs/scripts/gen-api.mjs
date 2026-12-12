#!/usr/bin/env node
// Generates src/api.json — every `export interface <Name>Props` in @lazarus-ui/web with its own members (name, type,
// required, JSDoc) and the defaults from the component's parameter destructuring. The docs' API tables read it, so
// they can never drift from the code.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const here = dirname(fileURLToPath(import.meta.url))
const web = join(here, '../../../packages/web/src')
const files = [
  ...readdirSync(join(web, 'components'))
    .filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'))
    .map((f) => join(web, 'components', f)),
  join(web, 'Icon.tsx'),
  join(web, 'theme.tsx'),
]

const out = {}
const aliases = {}
for (const file of files) {
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const defaults = {}
  const ifaces = {}
  const visit = (node) => {
    if (ts.isInterfaceDeclaration(node) && node.name.text.endsWith('Props')) {
      const props = []
      for (const m of node.members) {
        if (!ts.isPropertySignature(m) || !m.name) continue
        const name = m.name.getText(src)
        if (name === 'ref') continue
        const doc = ts
          .getJSDocCommentsAndTags(m)
          .map((d) => (typeof d.comment === 'string' ? d.comment : ''))
          .join(' ')
          .trim()
        props.push({
          name,
          type: m.type ? m.type.getText(src).replace(/\s+/g, ' ') : 'unknown',
          required: !m.questionToken,
          description: doc,
        })
      }
      const ext = (node.heritageClauses ?? []).flatMap((h) => h.types.map((t) => t.expression.getText(src)))
      ifaces[node.name.text] = { props, extends: ext }
    }
    if (ts.isTypeAliasDeclaration(node) && ts.isUnionTypeNode(node.type)) {
      aliases[node.name.text] = node.type.getText(src).replace(/\s+/g, ' ').replace(/^\| /, '')
    }
    if (ts.isFunctionDeclaration(node) && node.name && node.parameters[0]) {
      const p = node.parameters[0]
      const d = {}
      if (ts.isObjectBindingPattern(p.name)) {
        for (const el of p.name.elements) {
          if (el.initializer && el.name && ts.isIdentifier(el.name)) {
            const key = el.propertyName ? el.propertyName.getText(src) : el.name.text
            d[key] = el.initializer.getText(src)
          }
        }
      }
      defaults[`${node.name.text}Props`] = d
    }
    ts.forEachChild(node, visit)
  }
  visit(src)
  for (const [name, i] of Object.entries(ifaces)) {
    const d = defaults[name] ?? {}
    out[name.replace(/Props$/, '')] = {
      file: file.slice(web.length + 1),
      extends: i.extends,
      props: i.props.map((p) => ({ ...p, default: d[p.name] })),
    }
  }
}
// Spell out the library's own union aliases (`BtnVariant` → `'filled' | 'tonal' | …`) where a prop uses them.
for (const c of Object.values(out)) for (const p of c.props) if (aliases[p.type]) p.type = aliases[p.type]
writeFileSync(join(here, '../src/api.json'), `${JSON.stringify(out, null, 2)}\n`)
console.log(`api.json: ${Object.keys(out).length} components`)
