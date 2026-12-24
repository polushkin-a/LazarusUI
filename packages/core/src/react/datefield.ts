import { useState } from 'react'
import { type DayLimits, formatDay, readDay } from '../calendar'
import { useControlled } from './controlled'

/** What a DatePicker keeps: the day, and the text while that isn't the day written out. */
export function useDateField({
  value: valueProp,
  defaultValue = '',
  onChange,
  locale,
  ...limits
}: DayLimits & {
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
  locale?: string
}) {
  const [value, setValue, resetValue] = useControlled(valueProp, defaultValue, onChange)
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
    text: draft ?? (value ? formatDay(value, locale) : ''),
    /** What is wrong with the text: no date, or one that can't be picked. */
    problem,
    type: (text: string) => {
      setDraft(text)
      setProblem(undefined)
    },
    /** Makes a day of the typed text. */
    read: () => {
      if (draft === null) return
      if (draft.trim() === '') return put('')
      const r = readDay(draft, { locale, ...limits })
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
