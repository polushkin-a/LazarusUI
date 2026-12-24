'use client'
// Calendar: a month of days to pick one from. A day is an ISO string ("2026-03-01"), with no time or time zone in it.
// Names of months and days, and where the week starts, come from `locale`. DatePicker shows it from a field.
// APG date grid: one day is in the Tab order; ← → ↑ ↓ by a day and a week (← / → mirrored in RTL), Home / End to the
// ends of the week, Page keys by a month (Shift: a year), Enter or Space picks.
// Parts: .vsl-calendar · __head · __title · __grid · __weekday · __day[data-outside][data-today][data-selected].
// Tokens: --vsl-calendar-day 38 · --vsl-calendar-radius (days, 12).
import type { DayLimits, LabelsOf } from '@vessel-ui/core'
import {
  addDays,
  addMonths,
  dayNumber,
  dayOff,
  formatDay,
  monthWeeks,
  startOfWeek,
  today,
  weekdayNames,
  weekStartOf,
} from '@vessel-ui/core/internal'
import { type HTMLAttributes, type KeyboardEvent, type Ref, useEffect, useId, useRef, useState } from 'react'
import { useLabels, useLocale } from '../config'
import { isRtl } from '../a11y'
import { type NativeProps, rootProps, type StyleProps, useControlled, useMergedRef } from '../system'
import { IconButton } from './buttons'
import './calendar.css'

export interface CalendarProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    DayLimits {
  /** The chosen day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled calendar. */
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
  /** Language of the names and start of the week. Default: that of the VesselProvider, else the browser's. */
  locale?: string
  /** Where the week starts, 0 = Sunday. Default: by `locale`. */
  weekStart?: number
  /** Accessible names of the arrows. */
  labels?: LabelsOf<'calendar'>
  ref?: Ref<HTMLDivElement>
}

export function Calendar({
  value: valueProp,
  defaultValue = '',
  onChange,
  min = '0001-01-01',
  max = '9999-12-31',
  isDayDisabled,
  locale: ownLocale,
  weekStart: ownStart,
  labels: own,
  ...props
}: CalendarProps) {
  const labels = useLabels('calendar', own)
  const locale = useLocale(ownLocale)
  const weekStart = ownStart ?? weekStartOf(locale)
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const now = today()
  const within = (day: string) => (day < min ? min : day > max ? max : day)
  // The day the keys are on; its month is the one shown.
  const [on, setOn] = useState(() => within(value || now))
  // A value set from outside brings its month into view.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value) setOn(within(value))
  }
  const root = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  // The keys moved to another day: focus follows, also into a month that wasn't there yet.
  useEffect(() => {
    if (moved.current) root.current?.querySelector<HTMLElement>('td > [tabindex="0"]')?.focus()
    moved.current = false
  }, [on])
  const titleId = useId()
  const weeks = monthWeeks(on, weekStart)
  const month = on.slice(0, 7)
  const off = (day: string) => dayOff(day, { min, max, isDayDisabled })
  const names = weekdayNames(weeks[0] as string[], locale)

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const side = isRtl(e.currentTarget) ? -1 : 1
    const KEYS: Record<string, () => string> = {
      ArrowLeft: () => addDays(on, -side),
      ArrowRight: () => addDays(on, side),
      ArrowUp: () => addDays(on, -7),
      ArrowDown: () => addDays(on, 7),
      Home: () => startOfWeek(on, weekStart),
      End: () => addDays(startOfWeek(on, weekStart), 6),
      PageUp: () => addMonths(on, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(on, e.shiftKey ? 12 : 1),
    }
    const to = KEYS[e.key]
    if (!to) return
    e.preventDefault()
    const next = within(to())
    if (next === on) return
    moved.current = true
    setOn(next)
  }
  const arrow = (n: 1 | -1, icon: string, title: string) => {
    const to = addMonths(on, n).slice(0, 7)
    return (
      <IconButton
        icon={icon}
        size={36}
        title={title}
        disabled={n < 0 ? to < min.slice(0, 7) : to > max.slice(0, 7)}
        onClick={() => setOn(within(addMonths(on, n)))}
      />
    )
  }
  const { className, style, rest } = rootProps('vsl-calendar', props)
  return (
    // biome-ignore lint/a11y/useSemanticElements: not a form section — a <fieldset> brings UA borders
    <div role="group" {...rest} ref={useMergedRef(root, props.ref)} className={className} style={style}>
      <div className="vsl-calendar__head">
        <div className="vsl-calendar__title" id={titleId} aria-live="polite">
          {formatDay(on, locale, { month: 'long', year: 'numeric' })}
        </div>
        {arrow(-1, 'chevron_left', labels.previous)}
        {arrow(1, 'chevron_right', labels.next)}
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the APG date grid is a table with role="grid" */}
      <table className="vsl-calendar__grid" role="grid" aria-labelledby={titleId} onKeyDown={onKey}>
        <thead>
          <tr>
            {weeks[0]?.map((day, i) => (
              <th
                key={day}
                scope="col"
                className="vsl-calendar__weekday"
                abbr={formatDay(day, locale, { weekday: 'long' })}
              >
                {names[i]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => (
                // biome-ignore lint/a11y/useAriaPropsSupportedByRole: a cell of a table with role="grid" is a gridcell
                <td key={day} aria-selected={day === value}>
                  <button
                    type="button"
                    className="vsl-calendar__day"
                    tabIndex={day === on ? 0 : -1}
                    data-autofocus={day === on ? '' : undefined}
                    // Still reachable by the keys, so that they don't jump over it.
                    aria-disabled={off(day) || undefined}
                    aria-current={day === now ? 'date' : undefined}
                    aria-label={formatDay(day, locale, {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                    data-outside={day.slice(0, 7) !== month || undefined}
                    data-today={day === now || undefined}
                    data-selected={day === value || undefined}
                    onClick={() => {
                      if (off(day)) return
                      setOn(day)
                      setValue(day)
                    }}
                  >
                    {dayNumber(day, locale)}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
