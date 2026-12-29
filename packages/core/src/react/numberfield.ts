import { useEffect, useRef, useState } from 'react'
import { type NumberFormat, readNumber, stepNumber, ungroup, writeNumber } from '../number'
import { useControlled } from './controlled'
import { useLatest } from './latest'

/** Whether a text is another with a part put in or taken out, or with one character changed. */
function isEdit(a: string, b: string): boolean {
  const [n, long] = [Math.min(a.length, b.length), Math.max(a.length, b.length)]
  let [head, tail] = [0, 0]
  while (head < n && a[head] === b[head]) head++
  while (tail < n - head && a.at(-1 - tail) === b.at(-1 - tail)) tail++
  return head + tail >= Math.min(n, long - 1)
}

/** What a NumberField keeps: the number, the text being typed, and a button that is held down. */
export function useNumberField({
  value: valueProp,
  defaultValue = null,
  onChange,
  min = -Infinity,
  max = Infinity,
  locale,
  format,
  disabled,
  hideButtons,
}: NumberFormat & {
  value?: number | null
  defaultValue?: number | null
  onChange?: (v: number | null) => void
  min?: number
  max?: number
  /** It takes no steps: disabled or read-only. */
  disabled?: boolean
  /** It has no buttons to hold. */
  hideButtons?: boolean
}) {
  const [own, setValue, resetValue] = useControlled<number | null>(valueProp, defaultValue, onChange)
  // No number is an empty field.
  const value = Number.isNaN(own) ? null : own
  // What is being typed; `null` while the field shows its value.
  const [draft, setDraft] = useState<string | null>(null)
  // Whether what is typed goes on from the number the field wrote, with its marks between thousands.
  const [edited, setEdited] = useState(false)
  const shown = writeNumber(value, { locale, format })
  const typed = draft === null ? value : readNumber(draft, null, { locale, format, min, max }, edited)
  // An unreadable draft falls back to the old number on blur, but cannot fill a required field.
  const now = typed ?? (draft?.trim() ? value : null)
  const put = (v: number | null) => {
    setDraft(null)
    if (v !== value) setValue(v)
  }
  const stepTo = (d: number) => put(stepNumber(now, d, min, max))
  const atEnd = (d: number) => now !== null && (d > 0 ? now >= max : now <= min)

  // The timer runs the newest `stepTo`.
  const latest = useLatest(stepTo)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const way = useRef(0)
  const release = () => clearTimeout(timer.current)
  useEffect(() => release, [])
  // At a limit, or with the field, the button is disabled: one that is, or that is gone, hears no release.
  useEffect(() => {
    if (disabled || hideButtons || atEnd(way.current)) release()
  })

  return {
    /** The number as it would be on Enter. */
    now,
    missing: typed === null,
    text: draft ?? shown,
    typing: draft !== null,
    /** `whole`: whether the text took the place of all there was, where that is known (all of it was selected). */
    type: (text: string, whole = !isEdit(text, draft ?? shown)) => {
      // A part of "1,234" is gone, or there is more of it: it is being edited. If not, now or later: another number
      // took its place.
      const goesOn = draft === null ? ungroup(shown, locale) !== shown : edited
      setEdited(goesOn && !whole && ungroup(text, locale) !== text)
      setDraft(text)
    },
    /** Drops the typed text. */
    cancel: () => setDraft(null),
    /** Makes a number of the typed text. */
    settle: () => put(now),
    stepTo,
    /** Whether a step by `d` leads nowhere. */
    atEnd,
    /** A button pressed and held: steps at once, and goes on after `wait` ms until `release`. */
    hold: (d: number, wait = 400) => {
      release()
      way.current = d
      latest.current(d)
      const again = () => {
        latest.current(d)
        timer.current = setTimeout(again, 60)
      }
      timer.current = setTimeout(again, wait)
    },
    release,
    reset: () => {
      setDraft(null)
      resetValue()
    },
  }
}
