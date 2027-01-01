// The drawing of a month of days, shared by Calendar and RangeCalendar. Not part of the public API.
import type { Month } from '@unspoken/vessel-ui-core/react'
import { Pressable, Text, View } from 'react-native'
import type { DayLimits, Labels, Theme } from '@unspoken/vessel-ui-core'
import { addMonths, dayNumber, formatDay, weekdayNames } from '@unspoken/vessel-ui-core/internal'
import { a11yProps, isRtl, pstate, ui, rad, sized } from './base'
import { IconButton } from './buttons'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface CalendarOptions extends DayLimits {
  /** Language of the names and start of the week. Default: the device's. */
  locale?: string
  /** Where the week starts, 0 = Sunday. Default: by `locale`. */
  weekStart?: number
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
  t,
  ...box
}: {
  cal: Month
  locale: string | undefined
  labels: Labels['calendar']
  mark: (day: string) => DayMark
  pick: (day: string) => void
  t: Theme
} & StyleProps) {
  const { now, on, month, weeks } = cal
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
            const { selected, within = selected, from, to, note } = mark(day)
            const band = (within && !selected) || from !== to
            const date = formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
            // The band of a range ends with the round corners of its days, and with the week.
            const [start, end] = [from || day === week[0], to || day === week[6]].map((edge) => (edge ? rad(t, 12) : 0))
            return (
              <View key={day} style={sized(t, { flex: 1, paddingVertical: 1 })}>
                <View
                  style={sized(t, {
                    paddingHorizontal: 1,
                    ...(band && {
                      backgroundColor: t.pc,
                      borderTopStartRadius: start,
                      borderBottomStartRadius: start,
                      borderTopEndRadius: end,
                      borderBottomEndRadius: end,
                    }),
                  })}
                >
                  <Pressable
                    {...a11yProps(
                      {
                        label: [date, day === now && labels.today, note].filter(Boolean).join(', '),
                        state: { selected: within },
                      },
                      off,
                    )}
                    disabled={off}
                    onPress={() => pick(day)}
                    style={(s) =>
                      sized(t, {
                        minHeight: 36,
                        borderRadius: rad(t, 12),
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: off ? 0.4 : 1,
                        borderWidth: 1.5,
                        borderColor: day === now ? t.primary : 'transparent',
                        backgroundColor: selected ? t.primary : pstate(s).hovered && !off ? t.s3 : 'transparent',
                      })
                    }
                  >
                    <Text
                      style={sized(t, {
                        ...ui(selected || day === now ? 700 : 500),
                        fontSize: 14,
                        fontVariant: ['tabular-nums'],
                        textDecorationLine: off ? 'line-through' : 'none',
                        color: selected ? t.onPrimary : band ? t.onPc : day.slice(0, 7) === month ? t.on : t.onVar,
                      })}
                    >
                      {dayNumber(day, locale)}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )
          })}
        </View>
      ))}
    </View>
  )
}
