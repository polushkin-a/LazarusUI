#!/usr/bin/env node
// Generates src/api.json — the props of every component @unspoken/vessel-ui exports, those it takes from a shared type (the
// label and error of a field) included: name, type, required, JSDoc, and the default from the parameter destructuring —
// and src/api-native.json, the same for @unspoken/vessel-ui-native. The docs' API tables read them, so they can never drift from
// the code.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path, { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as ts from 'typescript/ast'
import { posix } from '../../../scripts/run.mjs'
import { parse as parseText } from '../../../scripts/typescript.mjs'

/** With forward slashes, on Windows too: files are told apart by them below, and named with them in the result. */
const join = (...parts) => posix(path.join(...parts))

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
  ...exportedFrom(join(native, 'index.ts'), 'theme/'),
  ...exportedFrom(join(native, 'grid/index.ts'), ''),
]

/** What the JSDoc right before a node says, up to its first tag (`@unspoken/vessel-ui-core` is none). From the text:
 * TypeScript 7 leaves the JSDoc out of the tree of most `.ts` files. */
const docOf = (node, src) => {
  const range = (ts.getLeadingCommentRanges(src.text, node.pos) ?? [])
    .filter((c) => src.text.startsWith('/**', c.pos))
    .at(-1)
  if (!range) return ''
  const lines = src.text.slice(range.pos + 3, range.end - 2).split('\n')
  const text = lines.map((l, i) => (i ? l.replace(/^\s*\* ?/, '') : l.trimStart()).trimEnd()).join('\n')
  return text.replace(/(^|\n)\s*@\w+(\s[\s\S]*)?$/, '').trim()
}

/** The props a type literal or an interface declares: name, type, required and the JSDoc of each. */
const propsOf = (members, src) =>
  [...members]
    .filter((m) => ts.isPropertySignatureDeclaration(m) && m.name && m.name.getText(src) !== 'ref')
    .map((m) => ({
      name: m.name.getText(src),
      type: m.type ? m.type.getText(src).replace(/\s+/g, ' ') : 'unknown',
      required: m.postfixToken?.kind !== ts.SyntaxKind.QuestionToken,
      description: docOf(m, src),
    }))

const parse = (file) => parseText(file, readFileSync(file, 'utf8'))
const sources = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.|icons\/|__/.test(f))
    .map((f) => join(dir, f))

/** What every control takes: the pages say it in a sentence, not in each table. */
const SHARED = /^(StyleProps|LayoutProps|HandleProps|Native\w+|Canvas(Style|Native)|\w+HTMLAttributes)$/

/** The props of a type spelled out: `{ props, extends }`, with `extends` the shared ones left in it. */
function expand(node, types) {
  if (!node) return { props: [], extends: [] }
  if (ts.isParenthesizedTypeNode(node)) return expand(node.type, types)
  if (ts.isTypeLiteralNode(node)) return { props: propsOf(node.members, node.getSourceFile()), extends: [] }
  if (ts.isIntersectionTypeNode(node) || ts.isUnionTypeNode(node)) return join2(node.types.map((t) => expand(t, types)))
  const name = (node.typeName ?? node.expression)?.getText()
  if (!name) return { props: [], extends: [] }
  const [of, keys] = node.typeArguments ?? []
  if (name === 'Pick' || name === 'Omit') {
    const named = new Set([...keys.getText().matchAll(/'([^']+)'/g)].map((m) => m[1]))
    const all = expand(of, types)
    return { ...all, props: all.props.filter((p) => named.has(p.name.replace(/'/g, '')) === (name === 'Pick')) }
  }
  if (SHARED.test(name)) return { props: [], extends: [name] }
  const found = types[name]
  if (!found) throw new Error(`gen-api: where is ${name}, of ${node.getSourceFile().fileName}?`)
  if (ts.isTypeAliasDeclaration(found)) return expand(found.type, types)
  const own = { props: propsOf(found.members, found.getSourceFile()), extends: [] }
  return join2([own, ...(found.heritageClauses ?? []).flatMap((h) => h.types).map((t) => expand(t, types))])
}
/** Several into one; the first to name a prop has its say, unless it says `never`. */
function join2(parts) {
  const props = new Map()
  for (const p of parts.flatMap((x) => x.props)) if (p.type !== 'never' && !props.has(p.name)) props.set(p.name, p)
  return { props: [...props.values()], extends: [...new Set(parts.flatMap((x) => x.extends))] }
}

/** Every component of `files` (paths under `root`) that `root` exports: its props are in `<Name>Props`, or inline. */
function read(files, root) {
  const out = {}
  const types = {}
  for (const file of [...sources(join(root, '../../core/src')), ...sources(root)])
    parse(file).forEachChild((n) => {
      if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) types[n.name.text] = n
    })
  const unions = Object.fromEntries(
    Object.values(types)
      .filter((n) => ts.isTypeAliasDeclaration(n) && ts.isUnionTypeNode(n.type))
      .map((n) => [n.name.text, n.type.getText().replace(/\s+/g, ' ').replace(/^\| /, '')]),
  )
  const entry = sources(root)
    .filter((f) => /\/index\.ts$/.test(f))
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n')
  for (const file of files) {
    const src = parse(file)
    src.forEachChild((node) => {
      if (!ts.isFunctionDeclaration(node) || !node.name) return
      const name = node.name.text
      const param = node.parameters[0]
      if (!/^[A-Z]/.test(name) || !new RegExp(`\\b${name}\\b`).test(entry)) return
      const all = types[`${name}Props`] ? expand(own(types[`${name}Props`]), types) : expand(param?.type, types)
      if (!all.props.length && !all.extends.length) return
      const defaults = {}
      if (param && ts.isObjectBindingPattern(param.name))
        for (const el of param.name.elements)
          if (el.initializer && ts.isIdentifier(el.name))
            defaults[el.propertyName ? el.propertyName.getText(src) : el.name.text] = el.initializer.getText(src)
      out[name] = {
        file: file.slice(root.length + 1),
        extends: all.extends,
        // The library's own unions (`BtnVariant` → `'filled' | 'tonal' | …`) are spelled out too.
        props: all.props.map((p) => ({ ...p, type: unions[p.type] ?? p.type, default: defaults[p.name] })),
      }
    })
  }
  return out
}
/** A declaration as a type that names it. */
const own = (d) => ({ typeName: d.name, getSourceFile: () => d.getSourceFile() })

const write = (name, api) => {
  if (Object.keys(api).length < 10) throw new Error(`${name}: only ${Object.keys(api).length} components found`)
  writeFileSync(join(here, '../src', name), `${JSON.stringify(api, null, 2)}\n`)
  console.log(`${name}: ${Object.keys(api).length} components`)
}
const [dom, rn] = [read(files, web), read(nativeFiles, native)]
write('api.json', dom)
write('api-native.json', rn)

// A prop of the web that its React Native twin lacks is either the browser's business (below, and in docs/native.md) or
// was forgotten.
const BROWSER = new Set(
  // forms and links, headings, keys and drops, what is a style there
  [
    ...['name', 'type', 'autoFocus', 'accept', 'multiple', 'resize', 'floating', 'hotkey', 'areaHeight', 'fieldHeight'],
    ...['href', 'render', 'renderLink', 'headingLevel', 'startAdornment', 'width'],
    ...['Button.color', 'Button.textColor', 'Button.radius', 'Button.fontSize', 'IconButton.color'],
    ...['Note.color', 'Note.textColor', 'ConnectedGroup.grow', "ToastRegion.'aria-label'"],
    ...['Check.value', 'Toggle.value', 'Toggle.required'],
    ...['as', 'fontFamily', 'monoFamily', 'fonts', 'paint'].map((p) => `VesselProvider.${p}`),
  ],
)
const forgotten = Object.keys(dom).flatMap((name) => {
  const twin = rn[name] && new Set(rn[name].props.map((p) => p.name))
  return dom[name].props
    .map((p) => p.name)
    .filter((p) => twin && !twin.has(p) && !BROWSER.has(p) && !BROWSER.has(`${name}.${p}`))
    .map((p) => `${name}.${p}`)
})
if (forgotten.length) {
  console.error(`Not in @unspoken/vessel-ui-native, and not listed as the browser's: ${forgotten.join(', ')}`)
  process.exit(1)
}
