import { useState } from 'react'
import type { DayLimits } from '../calendar'
import { type DayFormat, readDay, typeDay, writeDay } from '../datetext'
import { useControlled } from './controlled'

/** What a DatePicker keeps: the day, and the text while that isn't the day written out. */
export function useDateField({
  value: valueProp,
  defaultValue = '',
  onChange,
  locale,
  format,
  ...limits
}: DayLimits &
  DayFormat & {
    value?: string
    defaultValue?: string
    onChange?: (day: string) => void
  }) {
  const [value, setValue, resetValue] = useControlled(valueProp, defaultValue, onChange)
  const text = (day: string) => (day ? writeDay(day, { locale, format }) : '')
  // The text while it is being typed, or is no date.
  const [draft, setDraft] = useState<string | null>(null)
  const [problem, setProblem] = useState<'format' | 'range'>()
  const clean = () => {
    setDraft(null)
    setProblem(undefined)
  }
  // A day set from outside replaces what was typed.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value) clean()
  }
  const put = (day: string) => {
    clean()
    if (day !== value) setValue(day)
  }
  return {
    value,
    text: draft ?? text(value),
    /** What is wrong with the text: no date, or one that can't be picked. */
    problem,
    type: (typed: string) => {
      setDraft(typeDay(typed, draft ?? text(value), { locale, format }))
      setProblem(undefined)
    },
    /** Makes a day of the typed text. */
    read: () => {
      if (draft === null) return
      if (draft.trim() === '') return put('')
      const r = readDay(draft, { locale, format, ...limits })
      if ('day' in r) return put(r.day)
      setProblem(r.problem)
      if (value) setValue('')
    },
    put,
    reset: () => {
      clean()
      resetValue()
    },
  }
}
