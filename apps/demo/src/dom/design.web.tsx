// The Controls table's third column: the design's own markup ("Ref - Components", snapshotted by
// scripts/design-specimens.mjs), rendered inside the same DomScope — the canon uses the same CSS var names
// (--s1, --primary, …) as themeCssVars, so it follows the demo's palette and scheme.
import { useEffect } from 'react'
import { COMPONENTS_HTML } from '../parity/designHtml'
import { EXTRA_HTML } from '../parity/designExtra'

/** Row key → canon section number + which sub-blocks of it (split at the section's uppercase sub-labels). */
const MAP: Record<string, [string, number[]?]> = {
  button: ['01', [0]],
  iconButton: ['01', [1]],
  segmented: ['02', [0]],
  connected: ['02', [1]],
  tabs: ['03', [0]],
  scrollTabs: ['03', [1]],
  chip: ['03', [2]],
  floatBar: ['03', [3]],
  textField: ['04'],
  secret: ['05'],
  textArea: ['06'],
  stepper: ['07'],
  search: ['08'],
  select: ['09'],
  iconGrid: ['10'],
  check: ['11'],
  radio: ['12'],
  toggle: ['13'],
  slider: ['14', [0, 1]],
  fader: ['14', [2]],
  breadcrumbs: ['15'],
  tree: ['16'],
  path: ['17'],
  drop: ['18'],
  shortcut: ['19'],
  csv: ['20'],
  badge: ['21', [2]],
  toast: ['22'],
  tooltip: ['23'],
  progress: ['24'],
  listRow: ['25'],
  menu: ['26'],
  dialog: ['27'],
  empty: ['28'],
}

const isSubLabel = (el: Element) => {
  const s = el.getAttribute('style') ?? ''
  return el.tagName === 'DIV' && s.includes('text-transform:uppercase') && s.includes('font-size:12px')
}
const isSpecimen = (el: Element) => {
  const s = el.getAttribute('style') ?? ''
  return s.includes('flex-direction:column') && s.includes('gap:9px')
}

/** Drop the live (template-bound) specimens and the runtime's loop/if tags — only static markup survives. */
function clean(root: Element) {
  // "live · …" specimens are wired to the canon runtime — our own columns are the live ones.
  for (const spec of [...root.querySelectorAll('div')].filter(isSpecimen))
    if (/^live\b/.test(spec.lastElementChild?.textContent?.trim() ?? '')) spec.remove()
  for (const tag of root.querySelectorAll('sc-for, sc-if')) tag.remove()
  const bound = [...root.querySelectorAll('*')].filter(
    (el) =>
      [...el.attributes].some((a) => a.value.includes('{{')) ||
      [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.includes('{{')),
  )
  for (const el of bound) {
    let spec: Element | null = el
    while (spec && spec !== root && !isSpecimen(spec)) spec = spec.parentElement
    if (spec && spec !== root) spec.remove()
    else {
      // Outside any specimen (e.g. the board wrapper's data-theme="{{ … }}" that the §03 repair drags in):
      // drop just the bound attributes, keep the content.
      for (const a of [...el.attributes]) if (a.value.includes('{{')) el.removeAttribute(a.name)
    }
  }
}

let cache: Record<string, string> | null = null
function build(): Record<string, string> {
  const doc = new DOMParser().parseFromString(`<div>${COMPONENTS_HTML}</div>`, 'text/html')
  const cards = new Map<string, Element>()
  for (const span of doc.querySelectorAll('span')) {
    const s = span.getAttribute('style') ?? ''
    const n = span.textContent?.trim() ?? ''
    const card = span.parentElement?.parentElement
    if (/^\d\d$/.test(n) && s.includes('font-size:13px') && s.includes('var(--primary)') && card && !cards.has(n))
      cards.set(n, card)
  }
  // The canon markup has stray closing tags (§03 closes its card early), so later sub-blocks land outside the
  // card — move everything between one card and the next (in document order) back into the earlier card.
  const nums = [...cards.keys()].sort()
  nums.slice(0, -1).forEach((n, i) => {
    const r = doc.createRange()
    r.setStartAfter(cards.get(n) as Element)
    r.setEndBefore(cards.get(nums[i + 1]) as Element)
    const frag = r.extractContents()
    // the range drags in shallow copies of the page structure (the board loop, the board card, the 2-col grid)
    // around the orphans — unwrap them so only the specimens remain
    for (const el of [...frag.querySelectorAll('*')].reverse()) {
      const s = el.getAttribute('style') ?? ''
      if (el.tagName === 'SC-FOR' || s.includes('border-radius:40px') || s.includes('grid-template-columns:minmax'))
        el.replaceWith(...el.childNodes)
    }
    ;(cards.get(n) as Element).appendChild(frag)
  })
  const out: Record<string, string> = {}
  for (const [key, [num, subs]] of Object.entries(MAP)) {
    const card = cards.get(num)
    if (!card) continue
    const desc = card.children[1]
    const labels = [...card.querySelectorAll('div')].filter(isSubLabel)
    // block 0 runs from after the description to the first sub-label; block i from sub-label i to the next
    const block = (i: number) => {
      const r = doc.createRange()
      if (i > labels.length) throw new Error(`design §${num}: ${labels.length} sub-labels, wanted block ${i}`)
      if (i === 0) r.setStartAfter(desc)
      else r.setStartBefore(labels[i - 1])
      if (i < labels.length) r.setEndBefore(labels[i])
      else r.setEnd(card, card.childNodes.length)
      return r.cloneContents()
    }
    const host = doc.createElement('div')
    host.setAttribute('style', 'display:flex;flex-direction:column;gap:16px;')
    try {
      for (const i of subs ?? Array.from({ length: labels.length + 1 }, (_, n) => n)) host.appendChild(block(i))
      clean(host)
      out[key] = host.outerHTML
    } catch (e) {
      out[key] = `<span style="color:var(--crit)">${String(e)}</span>`
    }
  }
  return out
}

const SYMBOLS =
  'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap'
// Keyframes the canon page declares that the library doesn't.
const KEYFRAMES =
  '@keyframes lzCaret{0%,49%{opacity:1}50%,100%{opacity:0}}@keyframes lzSpin{to{transform:rotate(360deg)}}'

export function DesignSpecimen({ k }: { k: string }) {
  useEffect(() => {
    if (document.getElementById('lz-design-assets')) return
    const link = document.createElement('link')
    link.id = 'lz-design-assets'
    link.rel = 'stylesheet'
    link.href = SYMBOLS
    document.head.appendChild(link)
    const style = document.createElement('style')
    style.textContent = KEYFRAMES
    document.head.appendChild(style)
  }, [])
  cache ??= build()
  const extra = EXTRA_HTML[k]
  const html = cache[k] ?? extra?.html
  if (!html)
    return <span style={{ font: '400 13px var(--font-ui)', color: 'var(--crit)' }}>No design specimen mapped.</span>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {extra && !cache[k] ? (
        <span style={{ font: '400 11.5px var(--font-mono)', color: 'var(--on-var)' }}>from “{extra.src}”</span>
      ) : null}
      <div style={{ overflowX: 'auto', fontSize: 14 }} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}
