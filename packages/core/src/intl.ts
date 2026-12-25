// Formatters are slow to make (a Calendar needs one for each of its days) and hold no state: one of each kind is kept.

const dates = new Map<string, Intl.DateTimeFormat>()
const numbers = new Map<string, Intl.NumberFormat>()

function kept<F>(map: Map<string, F>, locale: string | undefined, options: object, make: () => F): F {
  const key = `${locale} ${JSON.stringify(options)}`
  let f = map.get(key)
  if (!f) map.set(key, (f = make()))
  return f
}

/** `new Intl.DateTimeFormat(…)`, made once. */
export const dateFormat = (locale?: string, options: Intl.DateTimeFormatOptions = {}): Intl.DateTimeFormat =>
  kept(dates, locale, options, () => new Intl.DateTimeFormat(locale, options))

/** `new Intl.NumberFormat(…)`, made once. */
export const numberFormat = (locale?: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat =>
  kept(numbers, locale, options, () => new Intl.NumberFormat(locale, options))
