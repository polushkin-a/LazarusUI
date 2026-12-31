// Fields whose text stands for a value: a date, a time, two dates. The text is read when the field is left, or on Enter.
import { useState } from 'react'
import { type DayLimits, dayOff, dayParts } from '../calendar'
import { type DayFormat, readDay, typeDay, writeDay } from '../datetext'
import { type DayRange, NO_DAYS, type RangeProblem, type RangeRules, rangeProblems, readRange } from '../dayrange'
import {
  clock,
  minutesOf,
  nearestTime,
  nowTime,
  readTime,
  type TimeFormat,
  type TimeLimits,
  timeOff,
  timesOf,
  writeTime,
} from '../time'
import { useControlled } from './controlled'

interface ValueOptions<T> {
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
}

/** The value, and the text while that isn't the value written out. */
function useTextValue(
  { value: valueProp, defaultValue = '', onChange }: ValueOptions<string>,
  {
    write,
    read,
    problemOf,
    typing = (text) => text,
  }: {
    write: (value: string) => string
    read: (text: string) => { value: string } | { problem: 'format' | 'range' }
    /** Validate the supplied value without parsing it as localised input. */
    problemOf: (value: string) => 'format' | 'range' | undefined
    /** The text as it is typed, `was` before that. */
    typing?: (text: string, was: string) => string
  },
) {
  const [value, setValue, resetValue] = useControlled(valueProp, defaultValue, onChange)
  // The text while it is being typed, or can't be read.
  const [draft, setDraft] = useState<string | null>(null)
  const [problem, setProblem] = useState<'format' | 'range'>()
  const text = draft ?? (value && write(value))
  const clean = () => {
    setDraft(null)
    setProblem(undefined)
  }
  // A value set from outside replaces what was typed.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value) clean()
  }
  const put = (v: string) => {
    clean()
    if (v !== value) setValue(v)
  }
  /** What the text is read as. */
  const readNow = () => (draft?.trim() ? read(draft) : { value: '' })
  // One that was read and is no such value stays that until it is typed or read anew, as the field says.
  const now: { value?: string; problem?: 'format' | 'range' } =
    draft === null ? { value, problem: value ? problemOf(value) : undefined } : problem ? { problem } : readNow()
  return {
    value,
    text,
    /** The value and the problem as they would be on Enter: a form may be sent while the text is being typed. */
    now: { value: '', problem: undefined, ...now },
    /** What is wrong with the text: it is no such value, or one that can't be picked. */
    problem,
    type: (typed: string) => {
      setDraft(typing(typed, text))
      setProblem(undefined)
    },
    /** Makes a value of the typed text. */
    read: () => {
      if (draft === null) return
      const r = readNow()
      if ('value' in r) return put(r.value)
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

/** What a DatePicker keeps. */
export function useDateField({
  locale,
  format,
  min,
  max,
  isDayDisabled,
  ...value
}: DayLimits & DayFormat & ValueOptions<string>) {
  const how = { locale, format }
  return useTextValue(value, {
    write: (day) => writeDay(day, how),
    read: (text) => readDay(text, { ...how, min, max, isDayDisabled }),
    problemOf: (day) => {
      if (!dayParts(day)) return 'format'
      return dayOff(day, { min, max, isDayDisabled }) ? 'range' : undefined
    },
    typing: (text, was) => typeDay(text, was, how),
  })
}

/** What a TimePicker keeps. */
export function useTimeField({
  locale,
  hour12,
  min,
  max,
  isTimeDisabled,
  step,
  ...value
}: TimeLimits & TimeFormat & ValueOptions<string> & { step: number }) {
  const how = { locale, hour12 }
  const limits = { min, max, isTimeDisabled }
  const field = useTextValue(value, {
    write: (time) => writeTime(time, how),
    read: (text) => readTime(text, { ...how, ...limits }),
    problemOf: (time) => {
      const at = minutesOf(time)
      if (at === null) return 'format'
      return timeOff(clock(at), limits) ? 'range' : undefined
    },
  })
  /** As it is shown and submitted, `HH:mm`: one given with its seconds has none here. */
  const short = (time: string) => {
    const at = minutesOf(time)
    return at === null ? time : clock(at)
  }
  return {
    ...field,
    value: short(field.value),
    now: { ...field.now, value: short(field.now.value) },
    /** The times to pick from, and the one the list opens at: the chosen or the present one, or the next after it. */
    list: () => {
      const times = timesOf({ min, max, step })
      const off = (time: string) => timeOff(time, limits)
      return {
        options: times.map((time) => ({ value: time, label: writeTime(time, how), disabled: off(time) })),
        at: nearestTime(times, field.value || nowTime(), off),
      }
    },
  }
}

/** What a DateRangePicker keeps: a text for each end. */
export function useRangeField({
  value: valueProp,
  defaultValue = NO_DAYS,
  onChange,
  locale,
  format,
  ...rules
}: RangeRules & DayFormat & ValueOptions<DayRange>) {
  const [value, setValue, resetValue] = useControlled(valueProp, defaultValue, onChange)
  const how = { locale, format }
  const [drafts, setDrafts] = useState<[string | null, string | null]>([null, null])
  const [problems, setProblems] = useState<[RangeProblem?, RangeProblem?]>([])
  const text = (i: 0 | 1) => drafts[i] ?? (value[i] && writeDay(value[i], how))
  const clean = () => {
    setDrafts([null, null])
    setProblems([])
  }
  const same = (r: DayRange) => r[0] === value[0] && r[1] === value[1]
  // Days set from outside replace what was typed.
  const [seen, setSeen] = useState(value)
  if (!same(seen)) {
    setSeen(value)
    const anew = (i: 0 | 1) => value[i] !== '' && value[i] !== seen[i]
    setDrafts([anew(0) ? null : drafts[0], anew(1) ? null : drafts[1]])
    setProblems([anew(0) ? undefined : problems[0], anew(1) ? undefined : problems[1]])
  }
  const put = (r: DayRange) => {
    clean()
    if (!same(r)) setValue(r)
  }
  const readAs = (i: 0 | 1) => readRange(drafts, value, i, { ...how, ...rules })
  // The end that is being typed: one that was read has a day or a problem.
  const typed = ([0, 1] as const).find((i) => drafts[i] !== null && !problems[i])
  return {
    value,
    /** The value and the problems as they would be on Enter: a form may be sent while an end is being typed. */
    now:
      typed !== undefined
        ? readAs(typed)
        : { value, problems: drafts.some((d) => d !== null) ? problems : rangeProblems(value, rules) },
    text: [text(0), text(1)] as const,
    /** What is wrong with each end. */
    problems,
    type: (i: 0 | 1, typed: string) => {
      const next = typeDay(typed, text(i), how)
      setDrafts(i ? [drafts[0], next] : [next, drafts[1]])
      setProblems(i ? [problems[0]] : [undefined, problems[1]])
    },
    /** Makes a day of the text of end `i`. */
    read: (i: 0 | 1) => {
      if (drafts[i] === null) return
      const r = readAs(i)
      // A text that can't be used stays as it was typed.
      setDrafts([r.problems[0] ? text(0) : null, r.problems[1] ? text(1) : null])
      setProblems(r.problems)
      if (!same(r.value)) setValue(r.value)
    },
    put,
    reset: () => {
      clean()
      resetValue()
    },
  }
}
