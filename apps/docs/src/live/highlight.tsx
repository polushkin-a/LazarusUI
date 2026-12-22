// A small TSX / shell / CSS highlighter — enough for docs snippets, no dependency. Tokens are coloured from the
// active theme, so code blocks re-tint with the palette like everything else.
import type { ReactNode } from 'react'

const RULES: [RegExp, string][] = [
  // A shell comment is `#` and a space, `#!` or a bare `#`: `#e11d48` in CSS is a colour, not the rest of the line.
  [/^\/\/[^\n]*|^\/\*[\s\S]*?\*\/|^#(?=[ \t\n!]|$)[^\n]*/, 'var(--vsl-on-var)'],
  [/^#[0-9a-fA-F]{3,8}\b/, 'var(--vsl-warn)'],
  [/^(['"`])(?:\\.|(?!\1)[^\\\n])*\1/, 'var(--vsl-ok)'],
  [/^<\/?[A-Za-z][\w.]*|^\/?>/, 'var(--vsl-primary)'],
  [
    /^(?:import|from|export|const|let|function|return|if|else|type|interface|extends|default|new|true|false|null|undefined|await|async|npm|npx)\b/,
    'var(--vsl-tertiary)',
  ],
  [/^-?\d+(?:\.\d+)?(?:px|rem|em|%)?/, 'var(--vsl-warn)'],
  [/^--[\w-]+/, 'var(--vsl-warn)'],
  [/^[A-Za-z_$][\w$]*(?==)/, 'var(--vsl-on-pc)'],
]

export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  let i = 0
  let plain = ''
  const flush = () => {
    if (plain) out.push(plain)
    plain = ''
  }
  while (i < code.length) {
    const rest = code.slice(i)
    let hit = false
    for (const [re, color] of RULES) {
      const m = re.exec(rest)
      if (m?.[0]) {
        flush()
        out.push(
          <span key={i} style={{ color }}>
            {m[0]}
          </span>,
        )
        i += m[0].length
        hit = true
        break
      }
    }
    if (!hit) {
      // Swallow a whole identifier so keywords only match at word starts.
      const w = /^[A-Za-z_$][\w$]*/.exec(rest)
      plain += w ? w[0] : code[i]
      i += w ? w[0].length : 1
    }
  }
  flush()
  return out
}
