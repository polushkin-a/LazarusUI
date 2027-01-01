// The number inputs' and pickers' rows of the parity table, in React DOM. sections/pickersNative.tsx is the React Native
// twin: the same specimens line for line (parity.test.ts checks).
import { type ReactNode, useState } from 'react'
import type { RangeValue } from '@unspoken/vessel-ui-core'
import {
  Calendar,
  Combobox,
  DatePicker,
  DateRangePicker,
  NumberField,
  RangeCalendar,
  RangeSlider,
  TimePicker,
} from '@unspoken/vessel-ui'
import * as D from '../parity/data'
import { Row } from './Row.web'

const euro = (v: number) => `€${v}`
const weekend = (day: string) => [0, 6].includes(new Date(day).getUTCDay())

export const PICKERS: Record<string, () => ReactNode> = {
  combobox: function Cb() {
    const [v, setV] = useState('sao')
    return (
      <Row col>
        <Combobox label="City" icon="search" options={D.CITIES} value={v} onChange={setV} />
        <Combobox label="Tag" placeholder="Pick one or type your own" allowCustom options={D.CITIES} />
        <Combobox label="Country" placeholder="Choose a city first" options={[]} disabled />
      </Row>
    )
  },
  numberfield: () => (
    <Row col>
      <NumberField label="Weight" suffix="kg" locale="en" defaultValue={72.5} step={0.5} min={0} max={300} />
      <NumberField label="Price" locale="de" defaultValue={1234.5} format={{ minimumFractionDigits: 2 }} hideButtons />
      <NumberField label="Guests" placeholder="How many?" error="Say how many" min={1} max={12} />
    </Row>
  ),
  rangeslider: function Rs() {
    const [v, setV] = useState<RangeValue>([20, 60])
    return (
      <Row col>
        <RangeSlider label="Price" value={v} onChange={setV} format={euro} marks={D.PRICES} />
        <RangeSlider aria-label="Quiet hours" max={24} minGap={2} defaultValue={[9, 18]} />
        <RangeSlider aria-label="Not now" defaultValue={[30, 70]} disabled />
      </Row>
    )
  },
  calendar: () => (
    <Row>
      <Calendar locale="en-GB" defaultValue="2024-03-12" min="2024-03-05" isDayDisabled={weekend} />
    </Row>
  ),
  rangecalendar: () => (
    <Row>
      <RangeCalendar
        locale="en-GB"
        defaultValue={['2024-03-12', '2024-03-20']}
        isDayDisabled={weekend}
        acrossDisabled
      />
    </Row>
  ),
  datepicker: () => (
    <Row col>
      <DatePicker label="Check-in" locale="en-GB" defaultValue="2024-03-12" />
      <DatePicker label="Birthday" locale="en-GB" helper="Any order of day and month your language uses" />
      <DatePicker label="Due" locale="en-GB" format="d MMMM yyyy" defaultValue="2024-03-12" />
      <DatePicker label="Check-out" locale="en-GB" error="Choose a day" disabled />
    </Row>
  ),
  daterange: () => (
    <Row col>
      <DateRangePicker label="Stay" locale="en-GB" defaultValue={['2024-03-12', '2024-03-20']} />
      <DateRangePicker label="Leave" locale="en-GB" helper="Weekends in between don’t count" acrossDisabled />
      <DateRangePicker label="Closed" locale="en-GB" error="Choose both days" disabled />
    </Row>
  ),
  timepicker: () => (
    <Row col>
      <TimePicker label="Start" locale="en-GB" defaultValue="09:30" />
      <TimePicker label="End" locale="en-US" defaultValue="18:00" min="09:30" step={15} />
      <TimePicker label="Break" locale="en-GB" error="Choose a time" disabled />
    </Row>
  ),
}
