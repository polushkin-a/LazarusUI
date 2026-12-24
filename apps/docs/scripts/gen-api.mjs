#!/usr/bin/env node
// Generates src/api.json — every `export interface <Name>Props` in @vessel-ui/web with its own members (name, type,
// required, JSDoc) and the defaults from the component's parameter destructuring — and src/api-native.json, the same
// for every component @vessel-ui/native exports. The docs' API tables read them, so they can never drift from the code.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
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
  join(web, 'grid/GridCanvas.tsx'),
]

const native = join(here, '../../../packages/native/src')
/** Source files an entry exports from, those of `folder` only. */
const exportedFrom = (index, folder) =>
  [...readFileSync(index, 'utf8').matchAll(/ from '\.\/([\w/]+)'/g)]
    .map((m) => m[1])
    .filter((f) => f.startsWith(folder))
    .map((f) => join(dirname(index), `${f}.tsx`))
    .filter(existsSync)
const nativeFiles = [
  // what the package exports, not the parts its controls share
  ...exportedFrom(join(native, 'index.ts'), 'controls/').filter((f) => !/\/(base|fieldbox|options)\.tsx$/.test(f)),
  ...exportedFrom(join(native, 'index.ts'), 'components/'),
  ...exportedFrom(join(native, 'grid/index.ts'), ''),
]

/** The props a type literal or an interface declares: name, type, required and the JSDoc of each. */
const propsOf = (members, src) =>
  [...members]
    .filter((m) => ts.isPropertySignature(m) && m.name && m.name.getText(src) !== 'ref')
    .map((m) => ({
      name: m.name.getText(src),
      type: m.type ? m.type.getText(src).replace(/\s+/g, ' ') : 'unknown',
      required: !m.questionToken,
      description: ts
        .getJSDocCommentsAndTags(m)
        .map((d) => (typeof d.comment === 'string' ? d.comment : ''))
        .join(' ')
        .trim(),
    }))

/** Every component of `files` (paths under `root`) that declares its props: in `<Name>Props`, or inline (native). */
function read(files, root) {
  const out = {}
  const aliases = {}
  for (const file of files) {
    const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const defaults = {}
    const ifaces = {}
    const visit = (node) => {
      if (ts.isInterfaceDeclaration(node) && node.name.text.endsWith('Props')) {
        const ext = (node.heritageClauses ?? []).flatMap((h) => h.types.map((t) => t.expression.getText(src)))
        ifaces[node.name.text.replace(/Props$/, '')] = { props: propsOf(node.members, src), extends: ext }
      }
      if (ts.isTypeAliasDeclaration(node) && ts.isUnionTypeNode(node.type)) {
        aliases[node.name.text] = node.type.getText(src).replace(/\s+/g, ' ').replace(/^\| /, '')
      }
      if (ts.isFunctionDeclaration(node) && node.name && node.parameters[0]) {
        const p = node.parameters[0]
        const name = node.name.text
        if (ts.isObjectBindingPattern(p.name)) {
          const d = {}
          for (const el of p.name.elements) {
            if (el.initializer && el.name && ts.isIdentifier(el.name)) {
              d[el.propertyName ? el.propertyName.getText(src) : el.name.text] = el.initializer.getText(src)
            }
          }
          defaults[name] = d
          const exported = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
          // `{ … }`, or `{ … } & StyleProps`
          const parts = !p.type ? [] : ts.isIntersectionTypeNode(p.type) ? p.type.types : [p.type]
          const own = parts.find(ts.isTypeLiteralNode)
          if (exported && /^[A-Z]/.test(name) && own)
            ifaces[name] = {
              props: propsOf(own.members, src),
              extends: parts.filter(ts.isTypeReferenceNode).map((t) => t.typeName.getText(src)),
            }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(src)
    for (const [name, i] of Object.entries(ifaces)) {
      const d = defaults[name] ?? {}
      out[name] = {
        file: file.slice(root.length + 1),
        extends: i.extends,
        props: i.props.map((p) => ({ ...p, default: d[p.name] })),
      }
    }
  }
  // Spell out the library's own union aliases (`BtnVariant` → `'filled' | 'tonal' | …`) where a prop uses them.
  for (const c of Object.values(out)) for (const p of c.props) if (aliases[p.type]) p.type = aliases[p.type]
  return out
}

const write = (name, api) => {
  writeFileSync(join(here, '../src', name), `${JSON.stringify(api, null, 2)}\n`)
  console.log(`${name}: ${Object.keys(api).length} components`)
}
write('api.json', read(files, web))
write('api-native.json', read(nativeFiles, native))
