// A guide page rendered from the repository's own docs/*.md — one source for GitHub readers and the site. Code
// blocks become highlighted <Code> blocks; everything else is marked's HTML, styled by `Prose`.
import { type Token, lexer, parser } from 'marked'
import { type MouseEvent, useMemo } from 'react'
import { el } from '../el'
import { Code } from '../live/Live'
import { anchorOf, siteLinks, withHeadingIds } from './anchors'

const Prose = el('div', 'site-prose')

export function GuidePage({ source }: { source: string }) {
  const blocks = useMemo(() => {
    const out: ({ kind: 'code'; text: string; lang?: string } | { kind: 'html'; html: string })[] = []
    let run: Token[] = []
    const used = new Map<string, number>()
    const flush = () => {
      if (run.length) out.push({ kind: 'html', html: siteLinks(withHeadingIds(parser(run as never), used)) })
      run = []
    }
    for (const t of lexer(source)) {
      if (t.type === 'code') {
        flush()
        // Biome starts an example that is one JSX element with a `;`.
        out.push({ kind: 'code', text: t.text.replace(/^;(?=<)/, ''), lang: t.lang })
      } else run.push(t)
    }
    flush()
    return out
  }, [source])
  // `[Fonts](#fonts)` scrolls to its heading; left alone it would set the hash and route to a missing page.
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a')
    const id = anchorOf(a?.getAttribute('href') ?? null)
    if (!id) return
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <Prose onClick={onClick}>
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
