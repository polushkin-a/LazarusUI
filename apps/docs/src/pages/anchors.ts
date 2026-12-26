// In-page links of a guide (`[Fonts](#fonts)`, as GitHub renders them) on a hash-routed site: the headings get
// GitHub's ids, and a click on such a link scrolls to its heading instead of becoming a route. And its links to other
// guides, which are files there and routes here.

/** GitHub's heading id: lower case, punctuation dropped, spaces to hyphens. */
export const slug = (text: string): string =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')

const unhtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")

/** `html` with an id on each heading that has none (a repeat gets -1, -2… as on GitHub). */
export function withHeadingIds(html: string, used = new Map<string, number>()): string {
  return html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_, n: string, inner: string) => {
    const base = slug(unhtml(inner))
    const k = used.get(base) ?? 0
    used.set(base, k + 1)
    return `<h${n} id="${k ? `${base}-${k}` : base}">${inner}</h${n}>`
  })
}

/** The heading id an in-page link points at (`#fonts` → `fonts`), or null for a route (`#/docs/…`) or another URL. */
export function anchorOf(href: string | null): string | null {
  if (!href?.startsWith('#') || href.startsWith('#/') || href.length < 2) return null
  try {
    return decodeURIComponent(href.slice(1))
  } catch {
    return href.slice(1) // a stray `%` (`#100%-width`): the id as written
  }
}

const SITE = 'https://polushkin-a.github.io/LazarusUI/'

/** `html` of a guide with the links it has for GitHub's readers turned into the site's own: `theming.md` is the page
 * `#/docs/theming`, and a full address of this site a route of it. */
export const siteLinks = (html: string): string =>
  html.replace(/href="([^"]*)"/g, (_, to: string) => {
    const guide = /^([a-z-]+)\.md$/.exec(to)?.[1]
    return `href="${guide ? `#/docs/${guide}` : to.startsWith(`${SITE}#/`) ? to.slice(SITE.length) : to}"`
  })
