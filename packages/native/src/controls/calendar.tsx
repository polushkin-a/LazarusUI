// RN twin of web/components/calendar — Calendar.
import { useLabels, useLocale, useCalendar } from '@vessel-ui/core/react'
import { Pressable, Text, View } from 'react-native'
import type { DayLimits, Theme, LabelsOf } from '@vessel-ui/core'
import { addMonths, dayNumber, formatDay, weekdayNames } from '@vessel-ui/core/internal'
import { a11yProps, isRtl, pstate, ui, useT, rad, sized } from './base'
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
  min,
  max,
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
  /** Accessible names of the arrows, and `today`, said after the date of the present day. */
  labels?: LabelsOf<'calendar'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('calendar', own)
  const locale = useLocale(ownLocale)
  const t = useT(tp)
  const cal = useCalendar({
    ...{ value: valueProp, defaultValue, onChange, min, max, isDayDisabled, locale, weekStart: ownStart },
  })
  const { value, now, on, month, weeks } = cal
  const arrow = (n: 1 | -1, title: string) => (
    <IconButton
      icon={n > 0 !== isRtl() ? 'chevron_right' : 'chevron_left'}
      size={36}
      title={title}
      disabled={!cal.hasMonth(n)}
      onClick={() => cal.goTo(addMonths(on, n))}
      t={t}
    />
  )
  return (
    <View {...handleProps(box)} style={[sized(t, { width: 266, maxWidth: '100%' }), boxStyle(box)]}>
      <View style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 6 })}>
        <Text
          accessibilityLiveRegion="polite"
          style={sized(t, {
            flex: 1,
            minWidth: 0,
            paddingStart: 10,
            ...ui(700),
            fontSize: 15,
            letterSpacing: -0.15,
            color: t.on,
          })}
        >
          {formatDay(on, locale, { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toLocaleUpperCase(locale))}
        </Text>
        {arrow(-1, labels.previous)}
        {arrow(1, labels.next)}
      </View>
      {/* The days say their weekday themselves. */}
      <View aria-hidden style={sized(t, { flexDirection: 'row', paddingBottom: 4 })}>
        {weekdayNames(weeks[0] as string[], locale).map((n, i) => (
          <Text key={i} style={sized(t, { flex: 1, textAlign: 'center', ...ui(600), fontSize: 11.5, color: t.onVar })}>
            {n}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={{ flexDirection: 'row' }}>
          {week.map((day) => {
            const off = cal.off(day)
            const sel = day === value
            return (
              <View key={day} style={sized(t, { flex: 1, padding: 1 })}>
                <Pressable
                  {...a11yProps(
                    {
                      label: [
                        formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
                        day === now && labels.today,
                      ]
                        .filter(Boolean)
                        .join(', '),
                      state: { selected: sel },
                    },
                    off,
                  )}
                  disabled={off}
                  onPress={() => cal.pick(day)}
                  style={(s) =>
                    sized(t, {
                      minHeight: 36,
                      borderRadius: rad(t, 12),
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: off ? 0.4 : 1,
                      borderWidth: 1.5,
                      borderColor: day === now ? t.primary : 'transparent',
                      backgroundColor: sel ? t.primary : pstate(s).hovered && !off ? t.s3 : 'transparent',
                    })
                  }
                >
                  <Text
                    style={sized(t, {
                      ...ui(sel || day === now ? 700 : 500),
                      fontSize: 14,
                      fontVariant: ['tabular-nums'],
                      textDecorationLine: off ? 'line-through' : 'none',
                      color: sel ? t.onPrimary : day.slice(0, 7) === month ? t.on : t.onVar,
                    })}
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
