// The compiler as the scripts here use it: one process of TypeScript, which ends with the script.
import { API } from 'typescript/sync'

export const ts = new API()

/** The syntax tree of a source text. The extension of its name says how to read it. */
export const parse = (file, text) => ts.createSourceFile(file, text).sourceFile

/** The imports of a file, in order: `{ name, start, end }`, the place without the quotes. `export … from`, `import()`
 * and the types `import('./x').X` count. The compiler finds them: text that only looks like an import is left alone. */
export const importsOf = (file, text) => {
  const source = parse(file, text)
  return source.imports
    .map((node) => ({ name: node.text, start: node.getStart(source) + 1, end: node.getEnd() - 1 }))
    .sort((a, b) => a.start - b.start)
}

/** Everything the compiler has to say about a program, as `tsc` would. */
export const errorsOf = (program) => [
  ...program.getProgramDiagnostics(),
  ...program.getSyntacticDiagnostics(),
  ...program.getGlobalDiagnostics(),
  ...program.getSemanticDiagnostics(),
  ...program.getDeclarationDiagnostics(),
]
