// A guide page rendered from the repository's own docs/*.md — one source for GitHub readers and the site. Code
// blocks become highlighted <Code> blocks; everything else is marked's HTML, styled by `Prose`.
import { type Token, lexer, parser } from 'marked'
import { useMemo } from 'react'
import { el } from '../el'
import { Code } from '../live/Live'

const Prose = el('div', 'site-prose')

export function GuidePage({ source }: { source: string }) {
  const blocks = useMemo(() => {
    const out: ({ kind: 'code'; text: string; lang?: string } | { kind: 'html'; html: string })[] = []
    let run: Token[] = []
    const flush = () => {
      if (run.length) out.push({ kind: 'html', html: parser(run as never) })
      run = []
    }
    for (const t of lexer(source)) {
      if (t.type === 'code') {
        flush()
        out.push({ kind: 'code', text: t.text, lang: t.lang })
      } else run.push(t)
    }
    flush()
    return out
  }, [source])
  return (
    <Prose>
      {blocks.map((b, i) =>
        b.kind === 'code' ? (
          <Code key={i} lang={b.lang}>
            {b.text}
          </Code>
        ) : (
          <div key={i} dangerouslySetInnerHTML={{ __html: b.html }} />
        ),
      )}
    </Prose>
  )
}
