/** Do two objects hold the same fields with the same (`Object.is`) values? */
export function sameFields(a: object, b: object): boolean {
  if (a === b) return true
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && Object.is(a[k as keyof typeof a], b[k as keyof typeof b]))
  )
}
