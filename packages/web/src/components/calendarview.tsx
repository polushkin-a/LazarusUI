'use client'
// The drawing of a month of days, shared by Calendar and RangeCalendar. Styles: ./calendar.css. Not part of the public
// API.
import type { Month } from '@unspoken/vessel-ui-core/react'
import type { DayLimits, Labels, LabelsOf } from '@unspoken/vessel-ui-core'
import { addDays, addMonths, dayNumber, formatDay, startOfWeek, weekdayNames } from '@unspoken/vessel-ui-core/internal'
import { type HTMLAttributes, type KeyboardEvent, type ReactNode, type Ref, useEffect, useId, useRef } from 'react'
import { chord, isRtl } from '../a11y'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import { IconButton } from './buttons'
import './calendar.css'

/** What Calendar and RangeCalendar both take. */
export interface CalendarCommonProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    DayLimits {
  /** Language of the names and start of the week. Default: that of the VesselProvider, else the browser's. */
  locale?: string
  /** Where the week starts, 0 = Sunday. Default: by `locale`. */
  weekStart?: number
  /** Accessible names of the arrows. */
  labels?: LabelsOf<'calendar'>
  ref?: Ref<HTMLDivElement>
}

/** How a day stands in what is chosen. */
interface DayMark {
  /** The chosen day, or an end of the range. */
  selected: boolean
  /** In the range, its ends included. */
  within?: boolean
  from?: boolean
  to?: boolean
  /** Said after its date. */
  note?: string
}

export function CalendarView({
  cal,
  locale,
  labels,
  mark,
  pick,
  hover,
  children,
  ...props
}: {
  cal: Month
  locale: string | undefined
  labels: Labels['calendar']
  mark: (day: string) => DayMark
  pick: (day: string) => void
  /** The pointer or the keys are on a day; '' when they left. */
  hover?: (day: string) => void
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
} & StyleProps &
  NativeProps<HTMLAttributes<HTMLDivElement>>) {
  const { now, weekStart, on, month, weeks, off } = cal
  const root = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  // The keys moved to another day: focus follows, also into a month that wasn't there yet.
  useEffect(() => {
    if (moved.current) root.current?.querySelector<HTMLElement>('td > [tabindex="0"]')?.focus()
    moved.current = false
  }, [on])
  const titleId = useId()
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
    if (!to || chord(e)) return
    e.preventDefault()
    const day = cal.goTo(to())
    moved.current = day !== on
    hover?.(day)
  }
  const arrow = (n: 1 | -1, icon: string, title: string) => (
    <IconButton
      icon={icon}
      size={36}
      title={title}
      // Not `disabled`: the arrow just pressed would lose the focus at the last month.
      aria-disabled={!cal.hasMonth(n) || undefined}
      data-disabled={!cal.hasMonth(n) || undefined}
      onClick={() => cal.hasMonth(n) && cal.goTo(addMonths(on, n))}
    />
  )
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
      <table
        className="vsl-calendar__grid"
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the APG date grid is a table with role="grid"
        role="grid"
        aria-labelledby={titleId}
        onKeyDown={onKey}
        onPointerLeave={hover && (() => hover(''))}
      >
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
              {week.map((day) => {
                const { selected, within = selected, from, to, note } = mark(day)
                const date = formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                return (
                  // biome-ignore lint/a11y/useAriaPropsSupportedByRole: a cell of a table with role="grid" is a gridcell
                  <td
                    key={day}
                    aria-selected={within}
                    data-within={(within && !selected) || from !== to || undefined}
                    data-from={from || undefined}
                    data-to={to || undefined}
                  >
                    <button
                      type="button"
                      className="vsl-calendar__day"
                      tabIndex={day === on ? 0 : -1}
                      data-autofocus={day === on ? '' : undefined}
                      // Still reachable by the keys, so that they don't jump over it.
                      aria-disabled={off(day) || undefined}
                      aria-current={day === now ? 'date' : undefined}
                      aria-label={note ? `${date}, ${note}` : date}
                      data-outside={day.slice(0, 7) !== month || undefined}
                      data-today={day === now || undefined}
                      data-selected={selected || undefined}
                      onClick={() => pick(day)}
                      onPointerEnter={hover && (() => hover(day))}
                    >
                      {dayNumber(day, locale)}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {children}
    </div>
  )
}
