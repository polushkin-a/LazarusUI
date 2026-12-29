/** The rows of a TreeSelect that are open at first, by their keys: those of `keys`, or else the first section. One that
 * is disabled is drawn closed, and opens once it isn't. */
export const openAtFirst = (sections: readonly { id: string }[], keys?: readonly string[]): Record<string, boolean> =>
  Object.fromEntries((keys ?? sections.slice(0, 1).map((s) => s.id)).map((key) => [key, true]))
