// For the tests of both renderers: an app's words where every one names its place, to see that all the texts a component
// writes itself come from the provider.
import { type AppLabels, LABELS } from '../src/labels'

/** Every word of `LABELS` in brackets: `[drawer.close]`; one that takes something, `[grid.page 2]`. */
export const PSEUDO = Object.fromEntries(
  Object.entries(LABELS).map(([name, words]) => [
    name,
    Object.fromEntries(
      Object.entries(words).map(([word, v]) => [
        word,
        typeof v === 'function'
          ? (...a: unknown[]) => `[${name}.${word}${a.map((x) => ` ${String(x)}`).join('')}]`
          : `[${name}.${word}]`,
      ]),
    ),
  ]),
) as AppLabels

const READ = ['aria-label', 'title', 'placeholder', 'aria-valuetext', 'aria-roledescription', 'value']

/** Collects what stands on the page: `look` returns the texts a person reads or hears that are not in brackets, and
 * `unseen` the words of `LABELS` that no `look` has met. */
export function listener() {
  const met = new Set<string>()
  return {
    look() {
      const all: string[] = []
      for (const el of document.body.querySelectorAll('*')) {
        for (const a of READ) all.push(el.getAttribute(a) ?? '')
        for (const n of el.childNodes) if (n.nodeType === 3) all.push(n.textContent ?? '')
      }
      for (const s of all) for (const m of s.matchAll(/\[(\w+\.\w+)/g)) met.add(m[1] as string)
      return all.filter((s) => /\p{L}/u.test(s) && !s.includes('['))
    },
    unseen: () =>
      Object.entries(LABELS)
        .flatMap(([name, words]) => Object.keys(words).map((w) => `${name}.${w}`))
        .filter((w) => !met.has(w)),
  }
}
