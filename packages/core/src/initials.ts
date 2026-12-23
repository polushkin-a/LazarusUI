// A name as the one or two letters an avatar shows when it has no picture.

// Quotes, brackets and the like in front of a word: "(Ada)" starts with an A.
const LEAD = /^[\s"'“”„«»()[\]{}<>@#._-]+/

/** The first letters of a name's first and last word, upper-cased: `Ada King Lovelace` → `AL`, `ada` → `A`, blank → ``. */
export function initials(name: string): string {
  const words = name
    .normalize('NFC')
    .split(/\s+/)
    .map((w) => w.replace(LEAD, ''))
    .filter(Boolean)
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words
  // By code point, so a letter outside the basic plane (or an emoji) isn't cut in half. Not by the reader's locale:
  // a server and a browser must agree on the letters.
  return picked.map((w) => [...(w as string)][0]?.toUpperCase()).join('')
}
