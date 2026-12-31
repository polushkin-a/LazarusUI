import type { DocPage } from './types'

export const COMBOBOX: DocPage = {
  slug: 'combobox',
  title: 'Combobox',
  group: 'Selection',
  summary: 'A field that filters its options as you type, for a list too long to scroll.',
  imports: ['Combobox'],
  api: ['Combobox'],
  demos: [
    {
      title: 'Type to filter',
      text: 'The case and the accents of what is typed don’t matter: “sao” finds São Paulo. Leaving the field without a pick puts the chosen option back.',
      code: `<Combobox
  label="City"
  placeholder="Start typing"
  icon="search"
  width={320}
  options={[
    { value: 'ber', label: 'Berlin', sub: 'Germany' },
    { value: 'lim', label: 'Lima', sub: 'Peru', disabled: true },
    { value: 'lis', label: 'Lisbon', sub: 'Portugal' },
    { value: 'sao', label: 'São Paulo', sub: 'Brazil' },
    { value: 'tor', label: 'Toronto', sub: 'Canada' },
  ]}
/>`,
    },
    {
      title: 'Options from a server',
      text: 'Turn the built-in filter off, load on `onQuery` and set `loading` meanwhile.',
      code: `function Demo() {
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const timer = useRef()
  const search = (query) => {
    clearTimeout(timer.current)
    setLoading(!!query)
    // stands in for a request
    timer.current = setTimeout(() => {
      setOptions(query ? [1, 2, 3].map((n) => ({ value: query + n, label: query + ' ' + n })) : [])
      setLoading(false)
    }, 600)
  }
  return (
    <Combobox label="Song" placeholder="Type a title" width={320}
      options={options} filter={false} onQuery={search} loading={loading} />
  )
}`,
    },
    {
      title: 'A value of its own',
      text: 'With `allowCustom` a text that matches no option is the value itself.',
      code: `<Combobox label="Tag" allowCustom defaultValue="Travel" width={320}
  options={['Family', 'Travel', 'Work'].map((v) => ({ value: v, label: v }))} />`,
    },
  ],
  tokens: [
    ['--vsl-field-height / -radius / -bg', 'the field family'],
    ['--vsl-menu-radius', '18'],
    ['--vsl-menu-bg', 'var(--vsl-s1)'],
    ['--vsl-option-height', '40'],
    ['--vsl-select-max-height', '320'],
    ['--vsl-z-popover', '1000'],
  ],
  a11y: [
    'A `combobox` with a `listbox`: focus stays in the field, and `aria-activedescendant` points at the active option.',
    '↓ and ↑ open the list and move, Enter picks, Esc puts the chosen option back and closes, Tab goes on.',
    'What an empty list says (“No matches”, “Loading…”) is announced. The texts are in `labels`.',
    'Pass `name` to submit the value with a `<form>`.',
  ],
}

export const NUMBER_FIELD: DocPage = {
  slug: 'number-field',
  title: 'NumberField',
  group: 'Inputs',
  summary: 'A number typed into a field, written the way the reader’s language writes it, with − and + at the end.',
  imports: ['NumberField'],
  api: ['NumberField'],
  demos: [
    {
      title: 'Limits, step and unit',
      text: 'A typed number counts when the field loses focus or on Enter. Hold − or + to go on stepping. An empty field is `null`.',
      code: `<Stack gap={20} width={240}>
  <NumberField label="Weight" suffix="kg" defaultValue={72.5} step={0.5} min={0} max={300} />
  <NumberField label="Guests" placeholder="How many?" min={1} max={12} hideButtons />
</Stack>`,
    },
    {
      title: 'Language and decimals',
      code: `<Stack gap={20} width={240}>
  <NumberField label="German" locale="de" suffix="€" defaultValue={1234.5} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} />
  <NumberField label="Whole numbers, no groups" defaultValue={20000} format={{ maximumFractionDigits: 0, useGrouping: false }} />
</Stack>`,
    },
  ],
  tokens: [['--vsl-field-height / -radius / -bg', 'the field family']],
  a11y: [
    'A `spinbutton` with its limits and value; the number is read as it is written, with the unit.',
    '↑ ↓ step, Page Up / Page Down go ten steps, Enter takes the typed number, Esc puts the last one back.',
    'A typed number is read the way of its `locale`: `1.234,5` is 1234.5 in German and 1.2345 in English.',
    'The buttons are left out of the Tab order, since the keys do the same. Their names are in `labels`.',
    'Pass `name` to submit the number with a `<form>`, written with a decimal point in every language.',
  ],
}

export const CALENDAR: DocPage = {
  slug: 'calendar',
  title: 'Calendar',
  group: 'Inputs',
  summary: 'A month of days to pick one from, in the language and with the week of the reader.',
  imports: ['Calendar'],
  api: ['Calendar'],
  demos: [
    {
      title: 'A day',
      text: 'The value is a day as `YYYY-MM-DD`, with no time or time zone in it.',
      code: `function Demo() {
  const [day, setDay] = useState('2026-03-12')
  return (
    <Stack gap={12}>
      <Calendar value={day} onChange={setDay} />
      <Text color="muted">{day}</Text>
    </Stack>
  )
}`,
    },
    {
      title: 'Limits and days off',
      text: 'Days that can’t be picked are struck through. The keys still reach the ones within the limits.',
      code: `<Calendar
  defaultValue="2026-03-12"
  min="2026-03-05"
  max="2026-05-20"
  isDayDisabled={(day) => [0, 6].includes(new Date(day).getUTCDay())}
/>`,
    },
    {
      title: 'Languages',
      code: `<Row gap={32} wrap align="start">
  <Calendar locale="ja" defaultValue="2026-03-12" />
  <Calendar locale="de" defaultValue="2026-03-12" />
</Row>`,
    },
  ],
  tokens: [
    ['--vsl-calendar-day', '38'],
    ['--vsl-calendar-radius', '12'],
  ],
  a11y: [
    'A `grid` named by its month, with one day in the Tab order. Every day says its full date.',
    '← → move by a day, ↑ ↓ by a week, Home and End to the ends of the week, Page Up / Page Down by a month, with Shift by a year. Enter and Space pick.',
    'In a right-to-left layout ← and → swap.',
  ],
}

export const DATE_PICKER: DocPage = {
  slug: 'date-picker',
  title: 'DatePicker',
  group: 'Inputs',
  summary: 'A date typed into a field, or picked from a Calendar that the button at its end opens.',
  imports: ['DatePicker'],
  api: ['DatePicker'],
  demos: [
    {
      title: 'Type it or pick it',
      text: 'The field reads dates in the order of the language, with any separator and short years: “1.3.26” too. The value is always `YYYY-MM-DD`.',
      code: `<Stack gap={20} width={240}>
  <DatePicker label="Birthday" />
  <DatePicker label="Datum" locale="de" defaultValue="2026-03-12" />
</Stack>`,
    },
    {
      title: 'A format of your own',
      text: 'By default the date is written the way the user’s language writes it. `format` sets a pattern: `d` `dd`, `M` `MM` or `MMM` `MMMM` for the month’s name, `yy` `yyyy`. Digits alone are enough to type: the marks between them come by themselves.',
      code: `<Stack gap={20} width={240}>
  <DatePicker label="ISO" format="yyyy-MM-dd" defaultValue="2026-03-12" />
  <DatePicker label="By name" format="d MMMM yyyy" defaultValue="2026-03-12" />
</Stack>`,
    },
    {
      title: 'Limits',
      text: 'A text that is no date, or a date out of the limits, stays in the field with a message, and the value is empty until it is put right.',
      code: `<DatePicker label="Check-in" min="2026-03-05" max="2026-05-20" defaultValue="2026-03-12"
  helper="From 5 March to 20 May" width={240} />`,
    },
  ],
  tokens: [
    ['--vsl-field-height / -radius / -bg', 'the field family'],
    ['--vsl-calendar-day', '38'],
    ['--vsl-calendar-radius', '12'],
  ],
  a11y: [
    'A text field with a button that opens the calendar as a `dialog`; ↓ in the field opens it too. Focus moves to the chosen day, and back to the button after a pick or Esc.',
    'What is wrong with a date is announced and tied to the field. The texts are in `labels`.',
    'Pass `name` to submit the day as `YYYY-MM-DD` with a `<form>`.',
  ],
}

export const RANGE_CALENDAR: DocPage = {
  slug: 'range-calendar',
  title: 'RangeCalendar',
  group: 'Inputs',
  summary: 'A month of days to pick the first and the last one of a range from.',
  imports: ['RangeCalendar'],
  api: ['RangeCalendar'],
  demos: [
    {
      title: 'Two presses',
      text: 'One press picks an end and the next one the other, in any order; until then the range follows the pointer or the keys. The value is two days as `YYYY-MM-DD`, the earlier one first.',
      code: `function Demo() {
  const [stay, setStay] = useState(['2026-03-10', '2026-03-13'])
  return (
    <Stack gap={12}>
      <RangeCalendar value={stay} onChange={setStay} />
      <Text color="muted">{stay.join(' – ')}</Text>
    </Stack>
  )
}`,
    },
    {
      title: 'Days that can’t be picked',
      text: 'A range doesn’t pass over a day that is taken: a press past it begins a new one. With `acrossDisabled` it may, as over weekends.',
      code: `<Row gap={32} wrap align="start">
  <RangeCalendar defaultValue={['2026-03-10', '2026-03-13']} isDayDisabled={(day) => day === '2026-03-17'} />
  <RangeCalendar defaultValue={['2026-03-12', '2026-03-18']} acrossDisabled
    isDayDisabled={(day) => [0, 6].includes(new Date(day).getUTCDay())} />
</Row>`,
    },
  ],
  tokens: [
    ['--vsl-calendar-range', 'var(--vsl-pc)'],
    ['--vsl-calendar-day', '38'],
    ['--vsl-calendar-radius', '12'],
  ],
  a11y: [
    'The grid and the keys of `Calendar`. Every day of the range is selected, and its ends say which they are.',
    'After the first pick it is said that the other day is to be chosen. Esc forgets that pick. The texts are in `labels`.',
  ],
}

export const DATE_RANGE_PICKER: DocPage = {
  slug: 'date-range-picker',
  title: 'DateRangePicker',
  group: 'Inputs',
  summary: 'The first and the last day of a range, typed into one field or picked from a RangeCalendar.',
  imports: ['DateRangePicker'],
  api: ['DateRangePicker'],
  demos: [
    {
      title: 'Type it or pick it',
      text: 'Each half reads a date as `DatePicker` does. The value is two days as `YYYY-MM-DD`; one that isn’t there yet is an empty string.',
      code: `<Stack gap={20} width={320}>
  <DateRangePicker label="Stay" defaultValue={['2026-03-10', '2026-03-13']} />
  <DateRangePicker label="Zeitraum" locale="de" format="d. MMM yyyy" />
</Stack>`,
    },
    {
      title: 'Limits and days taken',
      text: 'What can’t be used stays in the field with a message: no date, a date out of the limits, a last day before the first, or a range over a day that is taken.',
      code: `<DateRangePicker label="Booking" min="2026-03-02" max="2026-05-20" defaultValue={['2026-03-10', '']}
  isDayDisabled={(day) => day === '2026-03-17'} helper="17 March is taken" width={320} />`,
    },
  ],
  tokens: [
    ['--vsl-field-height / -radius / -bg', 'the field family'],
    ['--vsl-calendar-range', 'var(--vsl-pc)'],
    ['--vsl-calendar-day', '38'],
  ],
  a11y: [
    'A group named by the label, with a text field for each end, and a button that opens the calendar as a `dialog`; ↓ in a field opens it too.',
    'With one day typed the calendar asks for the other. Focus comes back to the button after both, or after Esc.',
    'What is wrong is announced, tied to both fields and marked on the one it is about. The texts are in `labels`.',
    'Pass `name` to submit both days with a `<form>`, the first one first.',
  ],
}

export const TIME_PICKER: DocPage = {
  slug: 'time-picker',
  title: 'TimePicker',
  group: 'Inputs',
  summary: 'A time of day typed into a field, or picked from a list that the button at its end opens.',
  imports: ['TimePicker'],
  api: ['TimePicker'],
  demos: [
    {
      title: 'Type it or pick it',
      text: 'The field reads a time with a colon or without, and with AM or PM: “1430”, “2.30 pm”, “2p”. The value is always `HH:mm`, of 24 hours.',
      code: `<Stack gap={20} width={200}>
  <TimePicker label="Start" />
  <TimePicker label="Beginn" locale="de" defaultValue="14:30" />
</Stack>`,
    },
    {
      title: '12 or 24 hours',
      text: 'By default the time is written the way the user’s language writes it.',
      code: `<Stack gap={20} width={200}>
  <TimePicker label="With AM and PM" hour12 defaultValue="14:30" />
  <TimePicker label="24 hours" hour12={false} defaultValue="14:30" />
</Stack>`,
    },
    {
      title: 'Limits and steps',
      text: '`step` sets the minutes between the times of the list; any time can be typed. A `max` before the `min` is on the next day.',
      code: `<Stack gap={20} width={240}>
  <TimePicker label="Visit" min="09:00" max="18:00" step={15} isTimeDisabled={(time) => time === '10:15'} />
  <TimePicker label="Night shift" min="22:00" max="06:00" step={60} defaultValue="23:00" />
</Stack>`,
    },
    {
      title: 'A day with its time',
      code: `<Row gap={12} align="start">
  <DatePicker label="Day" defaultValue="2026-03-12" width={180} />
  <TimePicker label="Time" defaultValue="09:00" width={150} />
</Row>`,
    },
  ],
  tokens: [
    ['--vsl-field-height / -radius / -bg', 'the field family'],
    ['--vsl-option-height', '40'],
    ['--vsl-select-max-height', '320'],
  ],
  a11y: [
    'A text field with a button that opens a `listbox` in a `dialog`; ↓ in the field opens it too. Focus moves to the chosen time, or to the present one, and back to the button after a pick or Esc.',
    '↑ ↓ Home and End move, digits jump to a time, Enter and Space pick.',
    'What is wrong with a time is announced and tied to the field. The texts are in `labels`.',
    'Pass `name` to submit the time as `HH:mm` with a `<form>`.',
  ],
}

export const RANGE_SLIDER: DocPage = {
  slug: 'range-slider',
  title: 'RangeSlider',
  group: 'Selection',
  summary: 'A slider with two handles, for a price or a period.',
  imports: ['RangeSlider'],
  api: ['RangeSlider'],
  demos: [
    {
      title: 'Basics',
      text: 'A press on the track moves the nearer handle. A handle stops at the other one, or `minGap` before it.',
      code: `<Stack gap={28} width={360}>
  <RangeSlider label="Price" defaultValue={[20, 60]} format={(v) => '€' + v} 
    marks={[{ value: 0, label: '€0' }, { value: 50, label: '€50' }, { value: 100, label: '€100' }]} />
  <RangeSlider aria-label="Quiet hours" min={0} max={24} minGap={2} defaultValue={[9, 18]} format={(v) => v + ':00'} />
  <RangeSlider aria-label="Not now" defaultValue={[30, 70]} disabled />
</Stack>`,
    },
  ],
  tokens: [
    ['--vsl-slider-fill', 'var(--vsl-primary)'],
    ['--vsl-slider-rest', 'var(--vsl-pc)'],
    ['--vsl-slider-width', '100%'],
  ],
  a11y: [
    'A group named by the label, with a `slider` for each end. Each says how far it can go: up to the other one.',
    'Arrows step, Page Up / Page Down take a tenth of the range, Home and End go to the limits.',
    'In RTL the track runs from the right, and ← / → are mirrored.',
    'Pass `name` to submit both ends with a `<form>`, the lower one first.',
  ],
}
