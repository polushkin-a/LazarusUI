import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText, snippetBody } from './snippet'

describe('snippetBody', () => {
  it('drops imports — one line or many — and keeps the code', () => {
    const body = snippetBody(
      `import {\n  Button,\n  Toggle,\n} from '@unspoken/vessel-ui';\nimport './x.css'\n<Button>Hi</Button>`,
    )
    expect(body).toBe('return function Demo() { return (<Button>Hi</Button>) }')
  })
  it('stops at its own statement: a later line that mentions from-something stays', () => {
    const code = "import './demo.css'\nconst hint = 'Paste' // copied from 'clipboard'\nfunction Demo() { return hint }"
    expect(snippetBody(code)).toBe(
      "\nconst hint = 'Paste' // copied from 'clipboard'\nfunction Demo() { return hint }\nreturn Demo",
    )
    expect(
      snippetBody("import * as L from 'x'\nimport React, { useState } from 'react'\nimport type { T } from 't'\n<A />"),
    ).toBe('return function Demo() { return (<A />) }')
  })
  it('a comment or a statement after an import on its line stays; the import goes', () => {
    expect(snippetBody("import { Button } from '@unspoken/vessel-ui' // kit\n<Button />")).toBe(
      'return function Demo() { return (// kit\n<Button />) }',
    )
    expect(snippetBody("import x from 'x'; function Demo() { return x }")).toBe(
      ' function Demo() { return x }\nreturn Demo',
    )
  })
  it('an expression may end with a semicolon; a Demo function is returned', () => {
    expect(snippetBody('<Toggle />;')).toBe('return function Demo() { return (<Toggle />) }')
    expect(snippetBody('function Demo() { return null }')).toBe('function Demo() { return null }\nreturn Demo')
  })
})

describe('copyText', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('says copied only when the clipboard took it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyText('x')).toBe(true)
    writeText.mockRejectedValue(new Error('denied'))
    expect(await copyText('x')).toBe(false)
    vi.stubGlobal('navigator', {})
    expect(await copyText('x')).toBe(false)
  })
})
