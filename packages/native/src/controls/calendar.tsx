// RN twin of web/components/calendar — Calendar.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { DayLimits, Theme, LabelsOf } from '@vessel-ui/core'
import {
  addMonths,
  dayNumber,
  dayOff,
  formatDay,
  monthWeeks,
  today,
  weekdayNames,
  weekStartOf,
} from '@vessel-ui/core/internal'
import { useLabels, useLocale } from '../theme/config'
import { a11yProps, isRtl, pstate, ui, useControlled, useT } from './base'
import { IconButton } from './buttons'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface CalendarOptions extends DayLimits {
  /** Language of the names and start of the week. Default: the device's. */
  locale?: string
  /** Where the week starts, 0 = Sunday. Default: by `locale`. */
  weekStart?: number
}

/** Calendar: a month of days to pick one from. A day is an ISO string (`2026-03-01`), with no time or time zone. */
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
  t: tp,
  ...box
}: CalendarOptions & {
  /** The chosen day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled calendar. */
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
  /** Accessible names of the arrows. */
  labels?: LabelsOf<'calendar'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('calendar', own)
  const locale = useLocale(ownLocale)
  const weekStart = ownStart ?? weekStartOf(locale)
  const t = useT(tp)
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const now = today()
  const within = (day: string) => (day < min ? min : day > max ? max : day)
  // A day of the month shown.
  const [on, setOn] = useState(() => within(value || now))
  // A value set from outside brings its month into view.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value) setOn(within(value))
  }
  const weeks = monthWeeks(on, weekStart)
  const month = on.slice(0, 7)
  const arrow = (n: 1 | -1, title: string) => {
    const to = addMonths(on, n)
    return (
      <IconButton
        icon={n > 0 !== isRtl() ? 'chevron_right' : 'chevron_left'}
        size={36}
        title={title}
        disabled={n < 0 ? to.slice(0, 7) < min.slice(0, 7) : to.slice(0, 7) > max.slice(0, 7)}
        onClick={() => setOn(within(to))}
        t={t}
      />
    )
  }
  return (
    <View {...handleProps(box)} style={[{ width: 266, maxWidth: '100%' }, boxStyle(box)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 6 }}>
        <Text
          accessibilityLiveRegion="polite"
          style={{
            flex: 1,
            minWidth: 0,
            paddingStart: 10,
            ...ui(700),
            fontSize: 15,
            letterSpacing: -0.15,
            color: t.on,
          }}
        >
          {formatDay(on, locale, { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toLocaleUpperCase(locale))}
        </Text>
        {arrow(-1, labels.previous)}
        {arrow(1, labels.next)}
      </View>
      {/* The days say their weekday themselves. */}
      <View aria-hidden style={{ flexDirection: 'row', paddingBottom: 4 }}>
        {weekdayNames(weeks[0] as string[], locale).map((n, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', ...ui(600), fontSize: 11.5, color: t.onVar }}>
            {n}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={{ flexDirection: 'row' }}>
          {week.map((day) => {
            const off = dayOff(day, { min, max, isDayDisabled })
            const sel = day === value
            return (
              <View key={day} style={{ flex: 1, padding: 1 }}>
                <Pressable
                  {...a11yProps(
                    {
                      label: formatDay(day, locale, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      }),
                      state: { selected: sel },
                    },
                    off,
                  )}
                  disabled={off}
                  onPress={() => {
                    setOn(day)
                    setValue(day)
                  }}
                  style={(s) => ({
                    height: 36,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: off ? 0.4 : 1,
                    borderWidth: 1.5,
                    borderColor: day === now ? t.primary : 'transparent',
                    backgroundColor: sel ? t.primary : pstate(s).hovered && !off ? t.s3 : 'transparent',
                  })}
                >
                  <Text
                    style={{
                      ...ui(sel || day === now ? 700 : 500),
                      fontSize: 14,
                      fontVariant: ['tabular-nums'],
                      textDecorationLine: off ? 'line-through' : 'none',
                      color: sel ? t.onPrimary : day.slice(0, 7) === month ? t.on : t.onVar,
                    }}
                  >
                    {dayNumber(day, locale)}
                  </Text>
                </Pressable>
              </View>
            )
          })}
        </View>
      ))}
    </View>
  )
}
