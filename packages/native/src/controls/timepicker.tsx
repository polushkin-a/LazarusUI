// RN twin of web/components/timepicker — TimePicker.
import { useLabels, useLocale, useTimeField } from '@unspoken/vessel-ui-core/react'
import { View } from 'react-native'
import type { LabelsOf, TimeLimits } from '@unspoken/vessel-ui-core'
import { timePattern } from '@unspoken/vessel-ui-core/internal'
import { sized, useT } from './base'
import type { FieldProps } from './fieldbox'
import { OptionList } from './options'
import { PickerField, type PickerOpen } from './pickerfield'
import type { StyleProps } from '../system'

/**
 * TimePicker: a time of day typed into a field the way the locale writes it ("1430" and "2.30 pm" will do), or picked
 * from a list that opens at its end, at the chosen time or the present one. The value is `14:30`, whatever is shown. A
 * text that is no time, or one that can't be picked, stays there with a message, and the value is empty until it is put
 * right.
 */
export function TimePicker({
  value: valueProp,
  defaultValue,
  onChange,
  min,
  max,
  isTimeDisabled,
  step = 30,
  hour12,
  locale: ownLocale,
  labels: own,
  placeholder,
  error,
  ...field
}: FieldProps &
  PickerOpen &
  TimeLimits & {
    /** The time as `HH:mm`, of 24 hours, `''` for none (controlled). Leave out for an uncontrolled field. */
    value?: string
    defaultValue?: string
    /** Fires with the time as `HH:mm`, or `''` when the field is emptied or holds no usable time. */
    onChange?: (time: string) => void
    /** Minutes between the times of the list. Any time can be typed. Default 30. */
    step?: number
    /** 12 hours with AM and PM, or 24. Default: the way of the `locale`. */
    hour12?: boolean
    /** Language the time is written in. Default: that of the VesselProvider, else the device's. */
    locale?: string
    /** `open` names the button and the list, `format` is said of a text that is no time, `range` of a time that can't
     * be picked. */
    labels?: LabelsOf<'timePicker'>
  } & StyleProps) {
  const labels = useLabels('timePicker', own)
  const locale = useLocale(ownLocale)
  const t = useT(field.t)
  const time = useTimeField({
    ...{ value: valueProp, defaultValue, onChange, min, max, isTimeDisabled, step, hour12, locale },
  })
  const { pattern, named } = timePattern({ locale, hour12 })
  return (
    <PickerField
      {...field}
      state={time}
      button="schedule"
      title={labels.open}
      named={named}
      error={error ?? (time.problem && labels[time.problem])}
      placeholder={placeholder ?? labels.pattern(pattern)}
      popupPadding={6}
      popup={(close) => (
        <View style={sized(t, { width: 138 })}>
          <OptionList
            {...time.list()}
            t={t}
            value={time.value}
            onPick={(o) => {
              time.put(o.value)
              close()
            }}
          />
        </View>
      )}
    />
  )
}
