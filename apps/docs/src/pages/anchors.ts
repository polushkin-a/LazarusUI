// In-page links of a guide (`[Fonts](#fonts)`, as GitHub renders them) on a hash-routed site: the headings get
// GitHub's ids, and a click on such a link scrolls to its heading instead of becoming a route.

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
