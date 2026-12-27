import { useEffect, useRef, useState } from 'react'
import { type NumberFormat, readNumber, stepNumber, ungroup, writeNumber } from '../number'
import { useControlled } from './controlled'
import { useLatest } from './latest'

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
}: NumberFormat & {
  value?: number | null
  defaultValue?: number | null
  onChange?: (v: number | null) => void
  min?: number
  max?: number
  /** It takes no steps: disabled or read-only. */
  disabled?: boolean
}) {
  const [own, setValue, resetValue] = useControlled<number | null>(valueProp, defaultValue, onChange)
  // No number is an empty field.
  const value = Number.isNaN(own) ? null : own
  // What is being typed; `null` while the field shows its value.
  const [draft, setDraft] = useState<string | null>(null)
  // Whether what is typed goes on from the number the field wrote, with its marks between thousands.
  const [edited, setEdited] = useState(false)
  const shown = writeNumber(value, { locale, format })
  const now = draft === null ? value : readNumber(draft, value, { locale, format, min, max }, edited)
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
  // At a limit, or with the field, the button is disabled, and a disabled button hears no release.
  useEffect(() => {
    if (disabled || atEnd(way.current)) release()
  })

  return {
    /** The number as it would be on Enter. */
    now,
    text: draft ?? shown,
    typing: draft !== null,
    type: (text: string) => {
      // One character more or less of "1,234": it is being edited. More than that: another number took its place.
      const near = Math.abs(text.length - shown.length) <= 1 && ungroup(shown, locale) !== shown
      setEdited((draft === null ? near : edited) && ungroup(text, locale) !== text)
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
