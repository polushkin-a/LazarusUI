// A guide page rendered from the repository's own docs/*.md — one source for GitHub readers and the site. Code
// blocks become highlighted <Code> blocks; everything else is marked's HTML, styled by `Prose`.
import { type Token, lexer, parser } from 'marked'
import { useMemo } from 'react'
import styled from 'styled-components'
import { Code } from '../live/Live'

export const Prose = styled.div`
  font: 400 15.5px/1.7 var(--font-ui);
  color: var(--on-var);
  max-width: 80ch;
  & h1 {
    font: 800 clamp(2rem, 4vw, 2.75rem) / 1.15 var(--font-ui);
    letter-spacing: -0.02em;
    color: var(--on);
    margin: 0 0 16px;
  }
  & h2 {
    font: 800 24px/1.25 var(--font-ui);
    letter-spacing: -0.02em;
    color: var(--on);
    margin: 48px 0 8px;
  }
  & h3 {
    font: 700 18px/1.3 var(--font-ui);
    color: var(--on);
    margin: 32px 0 8px;
  }
  & strong {
    color: var(--on);
  }
  & a {
    color: var(--primary);
    text-underline-offset: 3px;
  }
  & :not(pre) > code {
    font: 500 0.88em var(--font-mono);
    color: var(--on);
    background: var(--s2);
    padding: 1px 6px;
    border-radius: 6px;
  }
  & blockquote {
    margin: 16px 0;
    padding: 12px 16px;
    border-radius: 14px;
    background: var(--s2);
    color: var(--on);
  }
  & blockquote p {
    margin: 0;
  }
  & table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
    margin: 12px 0 20px;
    display: block;
    overflow-x: auto;
  }
  & th {
    text-align: left;
    font-size: 12px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--on-var);
    padding: 8px 12px;
    border-bottom: 1px solid var(--outline);
  }
  & td {
    padding: 8px 12px;
    border-bottom: 1px solid color-mix(in srgb, var(--outline) 55%, transparent);
    color: var(--on);
    vertical-align: top;
  }
  & ul {
    padding-left: 20px;
  }
`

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
