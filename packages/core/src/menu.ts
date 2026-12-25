/** The entries of a menu in runs, each entry with its place in `items`: a heading begins a run and names it, up to the
 * next heading or divider; a divider stands alone. */
export function menuRuns<T extends { divider?: true; heading?: string }>(items: T[]) {
  const out: { heading?: T; rows: [entry: T, at: number][] }[] = []
  let open = false
  items.forEach((it, i) => {
    if (it.heading !== undefined) out.push({ heading: it, rows: [] })
    else if (it.divider || !open) out.push({ rows: [[it, i]] })
    else out.at(-1)?.rows.push([it, i])
    open = !it.divider
  })
  return out
}
