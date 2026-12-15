// A live snippet as the function body the preview compiles: its imports dropped (every export is in scope), and
// either its own `function Demo()` returned or its one JSX expression wrapped in one.

/** Every `import` statement, with or without a trailing `;`: a side-effect one (`import './x.css'`), or bindings
 * — a default, `* as ns` and / or a `{ … }` list, which alone may span lines — then `from '…'`. Nothing else is
 * crossed, so a later line that mentions `from '…'` stays code, and so does what follows it on its own line. */
const IMPORTS =
  /^import\s*(?:['"][^'"\n]+['"]|(?:type\s+)?(?:[\w$]+\s*,?\s*)?(?:\*\s*as\s+[\w$]+|\{[^}]*\})?\s*from\s*['"][^'"\n]+['"]);?/gm

export function snippetBody(code: string): string {
  const src = code.replace(IMPORTS, '')
  return /\bfunction Demo\b/.test(src)
    ? `${src}\nreturn Demo`
    : `return function Demo() { return (${src.trim().replace(/;+$/, '')}) }`
}

/** Copy `text`; resolves true only once the clipboard has it (no clipboard, or a refusal: false). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
