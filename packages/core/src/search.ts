// Finding an option by what was typed.

/** Text for comparing: no case, no accents ("Ärger" → "arger", "Ёлка" → "елка"). */
export const foldText = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Whether every word of `query` is somewhere in `text`, in any case and with or without accents. */
export function matchesText(text: string, query: string): boolean {
  const t = foldText(text)
  return foldText(query)
    .split(/\s+/)
    .every((w) => t.includes(w))
}
