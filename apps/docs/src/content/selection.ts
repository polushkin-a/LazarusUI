import type { DocPage } from './types'

export const SELECTION: DocPage[] = [
  {
    slug: 'select',
    title: 'Select',
    group: 'Selection',
    summary: 'A pill that opens a sheet of options — icons, pictures, hints, groups, a filter and a Browse button.',
    imports: ['Select'],
    api: ['Select'],
    demos: [
      {
        title: 'Basics',
        text: '`floating` lays the sheet over the content below; without it the sheet pushes the page down (handy in a scrolling settings panel).',
        code: `<Stack gap={20} width={320}>
  <Select
    label="Theme"
    floating
    defaultValue="dark"
    options={[
      { value: 'dark', label: 'Dark', icon: 'dark_mode' },
      { value: 'light', label: 'Light', icon: 'light_mode' },
      { value: 'auto', label: 'Follow the system', icon: 'brightness_auto', hint: 'Ctrl+T' },
    ]}
  />
  <Text variant="caption" color="muted">Content under the select stays put.</Text>
</Stack>`,
      },
      {
        title: 'Groups, search, disabled options, a hint',
        code: `<Select
  placeholder="Pick a city"
  searchable
  helper="Only cities with an office"
  width={320}
  options={[
    { value: 'lis', label: 'Lisbon', group: 'Europe', hint: 'PT' },
    { value: 'ber', label: 'Berlin', group: 'Europe', hint: 'DE' },
    { value: 'tor', label: 'Toronto', group: 'Americas', hint: 'CA' },
    { value: 'lim', label: 'Lima', group: 'Americas', disabled: true },
  ]}
/>`,
      },
      {
        title: 'Error and browse',
        code: `<Select placeholder="Choose a folder" error="Pick where to save recordings" onBrowse={() => alert('browse')} width={320}
  options={[{ value: 'v', label: 'D:/Videos' }, { value: 'c', label: 'C:/Captures' }]} />`,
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
      'The pill is a `<button>` with `aria-haspopup="listbox"` / `aria-expanded`, named by the label and the current value; the sheet is a `listbox` of `option`s.',
      'Enter / Space / ↓ open it on the selected option; ↑ ↓ Home End and typeahead move, Enter picks, Esc and Tab close, and focus returns to the pill.',
      'With `searchable` the search box is a `combobox` that keeps focus and points at the active option with `aria-activedescendant`.',
      'With `floating` the sheet opens in the top layer (`popover`), so no `overflow` or `z-index` clips it.',
      'Pass `name` to submit the value with a `<form>`.',
    ],
  },
  {
    slug: 'toggle',
    title: 'Toggle & Check',
    group: 'Selection',
    summary: 'A switch row with a label and a second line, and a checkbox with a mixed state.',
    imports: ['Toggle', 'Check'],
    api: ['Toggle', 'Check'],
    demos: [
      {
        title: 'Toggle',
        code: `<Stack gap={8} width={360}>
  <Toggle label="Launch at startup" sub="Start with Windows" defaultOn />
  <Toggle label="Card form" sub="An --vsl-s2 panel around the row" card />
  <Toggle label="Disabled" disabled />
  <Row gap={12}><Toggle aria-label="Bare switch" /><Text variant="label">A bare switch</Text></Row>
</Stack>`,
      },
      {
        title: 'Check',
        text: 'Presentational by default (a row around it takes the click). Give it `onChange` — and a `label` — to make it a control of its own.',
        code: `function Demo() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return (
    <Stack gap={12}>
      <Check on={a} onChange={setA} label="Send crash reports" />
      <Check on={b} onChange={setB} label="Required" required />
      <Check on={false} mixed onChange={() => {}} label="Mixed" />
    </Stack>
  )
}`,
      },
    ],
    tokens: [
      ['--vsl-toggle-on / -off', 'var(--vsl-primary) / var(--vsl-s3)'],
      ['--vsl-toggle-edge', 'var(--vsl-edge)'],
      ['--vsl-toggle-font-size', '14'],
      ['--vsl-toggle-radius', '18 (as a card)'],
      ['--vsl-check-size', '22'],
      ['--vsl-check-radius', '6'],
      ['--vsl-check-on', 'var(--vsl-primary)'],
      ['--vsl-toggle-card-bg', 'var(--vsl-s2)'],
      ['--vsl-check-font-size', '14'],
    ],
    a11y: [
      'Toggle is a `switch`, Check a `checkbox` (`aria-checked="mixed"` too); both take focus and flip with Space.',
      'Toggle is named by its label and described by its second line.',
      'Both work controlled (`on`) or uncontrolled (`defaultOn`); `name` submits them with a `<form>`.',
    ],
  },
  {
    slug: 'radio',
    title: 'RadioGroup',
    group: 'Selection',
    summary: 'A list, a row or cards — the dot springs in on select.',
    imports: ['RadioGroup'],
    api: ['RadioGroup'],
    demos: [
      {
        title: 'List, row and cards',
        code: `<Stack gap={24} width={360}>
  <RadioGroup defaultValue="m" row options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }]} />
  <RadioGroup
    cards
    defaultValue="oled"
    options={[
      { value: 'std', label: 'Standard', sub: 'Your palette, dark or light' },
      { value: 'oled', label: 'OLED', sub: 'Pure black, saves power' },
    ]}
  />
</Stack>`,
      },
      {
        title: 'Label, hint and error',
        text: 'The same three props as on a text field. `Segmented`, `ConnectedGroup`, `MultiSelect`, `IconGrid`, `TreeSelect` and `Stepper` take them too.',
        code: `<Stack gap={24} width={360}>
  <RadioGroup label="Delivery" required error="Pick one to go on"
    options={[{ value: 'post', label: 'By post' }, { value: 'pick', label: 'Pick it up' }]} />
  <Segmented label="View" helper="For this folder only" fullWidth defaultValue="grid"
    options={[{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }]} />
</Stack>`,
      },
    ],
    tokens: [
      ['--vsl-radio-size', '22'],
      ['--vsl-radio-radius', '16 (as a card)'],
    ],
  },
  {
    slug: 'segmented',
    title: 'Segmented & ConnectedGroup',
    group: 'Selection',
    summary: 'Two single-choice bars: a compact segmented track and a bold connected group whose pick grows.',
    imports: ['Segmented', 'ConnectedGroup'],
    api: ['Segmented', 'ConnectedGroup'],
    demos: [
      {
        title: 'Segmented',
        code: `<Stack gap={16} width={360}>
  <Segmented defaultValue="day" options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
  <Segmented fullWidth size={44} defaultValue="grid"
    options={[{ value: 'grid', icon: 'grid_view', label: 'Grid' }, { value: 'list', icon: 'description', label: 'List' }]} />
  <Segmented defaultValue="a" options={[{ value: 'a', icon: 'dark_mode', title: 'Dark' }, { value: 'b', icon: 'light_mode', title: 'Light' }]} />
</Stack>`,
      },
      {
        title: 'Connected group',
        code: `<ConnectedGroup width={360} defaultValue="balanced"
  options={[{ value: 'quiet', label: 'Quiet' }, { value: 'balanced', label: 'Balanced' }, { value: 'turbo', label: 'Turbo' }]} />`,
      },
    ],
    tokens: [
      ['--vsl-segmented-bg / -selected', 'var(--vsl-s2) / var(--vsl-s1)'],
      ['--vsl-segmented-font-size', '13.5'],
      ['--vsl-group-height', '52'],
      ['--vsl-group-radius / -inner', '26 / 8'],
      ['--vsl-segmented-height', '40'],
      ['--vsl-group-radius-pressed', '12'],
      ['--vsl-group-font-size', '14'],
      ['--vsl-group-grow', '1.45 (how much the selected one grows)'],
    ],
    a11y: [
      'Both are `radiogroup`s with one tab stop: the arrows move the choice (mirrored in RTL), Home / End go to the ends.',
      'Disabled options are skipped; pass `name` to submit the value with a `<form>`.',
    ],
  },
  {
    slug: 'chip',
    title: 'Chip',
    group: 'Selection',
    summary: 'An outlined filter pill that fills and squares a touch when selected; optionally removable.',
    imports: ['Chip'],
    api: ['Chip'],
    demos: [
      {
        title: 'Filters',
        code: `function Demo() {
  const [on, setOn] = useState(['open'])
  const flip = (v) => setOn(on.includes(v) ? on.filter((x) => x !== v) : [...on, v])
  return (
    <Row gap={8} wrap>
      {[['open', 'Open', 4], ['review', 'In review', 2], ['done', 'Done', 3]].map(([v, l, n]) => (
        <Chip key={v} label={l} count={n} selected={on.includes(v)} onClick={() => flip(v)} />
      ))}
      <Chip label="Removable" icon="tag" onRemove={() => alert('removed')} />
    </Row>
  )
}`,
      },
    ],
    tokens: [
      ['--vsl-chip-height', '36'],
      ['--vsl-chip-radius / -selected', '18 / 10'],
      ['--vsl-chip-selected-bg / -fg', 'var(--vsl-pc) / var(--vsl-on-pc)'],
      ['--vsl-chip-padding-x', '14'],
      ['--vsl-chip-font-size', '13.5'],
    ],
  },
  {
    slug: 'slider',
    title: 'Slider, HueSlider & Fader',
    group: 'Selection',
    summary:
      'A two-tone slider in three forms, a hue picker on a rainbow track, and a thick fader for a thumb. With marks, steps that change along the scale, and a fill from any origin.',
    imports: ['Slider', 'HueSlider', 'Fader'],
    api: ['Slider', 'HueSlider', 'Fader'],
    demos: [
      {
        title: 'Forms',
        code: `<Stack gap={28} width={380}>
  <Slider label="Brightness" defaultValue={70} format={(v) => v + '%'} />
  <Slider compact icon="grid_view" min={48} max={96} defaultValue={64} format={(v) => v + ' px'} />
  <Slider inline min={100} max={2000} step={50} defaultValue={500} format={(v) => v + ' ms'} />
  <Slider label="Custom colour" color="var(--vsl-tertiary)" defaultValue={30}
    style={{ '--vsl-slider-rest': 'color-mix(in srgb, var(--vsl-tertiary) 25%, transparent)' }} />
</Stack>`,
      },
      {
        title: 'Marks, and a step that changes between them',
        text: 'A mark stands at its value, with a `label` under it or without. Its `step` holds from there to the next mark that has one. `step={null}` stops at the marks only.',
        code: `<Stack gap={28} width={380}>
  <Slider label="Any values" defaultValue={40} marks={[0, 10, 25, 50, 100].map((v) => ({ value: v, label: String(v) }))} />
  <Slider label="Fine, then coarse" max={500} defaultValue={35}
    marks={[
      { value: 0, label: '0', step: 5 },
      { value: 100, label: '100', step: 20 },
      { value: 300, label: '300', step: 100 },
      { value: 500, label: '500' },
    ]} />
  <Slider label="Marks only" step={null} max={12} defaultValue={3}
    marks={[1, 3, 6, 12].map((v) => ({ value: v, label: v + ' mo' }))} />
</Stack>`,
      },
      {
        title: 'Even marks for a scale that grows',
        text: '`spacing="even"` stands the marks at even distances, however far apart their values are.',
        code: `<Slider label="Budget" max={10000} spacing="even" defaultValue={400} width={380}
  marks={[
    { value: 0, label: '0', step: 10 },
    { value: 100, label: '100', step: 50 },
    { value: 1000, label: '1 000', step: 500 },
    { value: 10000, label: '10 000' },
  ]} />`,
      },
      {
        title: 'Below zero',
        text: '`origin` is where the fill starts: from 0 it goes to either side.',
        code: `<Slider label="Balance" min={-50} max={50} origin={0} defaultValue={20} width={380}
  marks={[-50, 0, 50].map((v) => ({ value: v, label: String(v) }))} />`,
      },
      {
        title: 'Save when the drag is over',
        text: '`onChange` runs at every step, `onChangeEnd` once, with the value the drag or the key press ended on.',
        code: `function Demo() {
  const [v, setV] = useState(40)
  const [saved, setSaved] = useState(40)
  return <Slider label="Volume" width={380} value={v} onChange={setV} onChangeEnd={setSaved} helper={'Saved: ' + saved} />
}`,
      },
      {
        title: 'Hue',
        code: `function Demo() {
  const [h, setH] = useState(265)
  return (
    <Stack gap={20} width={380}>
      <HueSlider label="Accent hue" value={h} onChange={setH} />
      <HueSlider aria-label="Muted hue" chroma={0.06} lightness={0.8} defaultValue={140} />
    </Stack>
  )
}`,
      },
      {
        title: 'Fader',
        text: 'Marks, steps, `spacing` and limits as on the Slider; a mark with a label is a longer tick. `color` may depend on the value.',
        code: `<Stack gap={28} width={380}>
  <Fader label="Brightness" defaultValue={60} />
  <Fader label="Volume" max={200} step={5} defaultValue={170}
    marks={[{ value: 0, label: '0' }, 50, { value: 100, label: '100' }, 150, { value: 200, label: '200' }]}
    color={(v) => (v > 150 ? 'var(--vsl-warn)' : undefined)} />
  <Fader label="Gain" min={-24} max={24} origin={0} suffix=" dB" defaultValue={-6}
    marks={[-24, 0, 24].map((v) => ({ value: v, label: String(v) }))} />
</Stack>`,
      },
    ],
    tokens: [
      ['--vsl-slider-rest', 'var(--vsl-pc)'],
      ['--vsl-hue-track', 'the hue circle (HueSlider)'],
      ['--vsl-fader-fill / -rest', 'var(--vsl-primary) / var(--vsl-track)'],
      ['--vsl-fader-height', '64'],
      ['--vsl-fader-radius', '22'],
    ],
    a11y: [
      'All three are `slider`s: arrows step, Page Up / Down jump a tenth, Home / End go to the ends.',
      'In RTL the track fills from the right and ← / → are mirrored; Slider takes `name` for forms.',
    ],
  },
  {
    slug: 'multi-select',
    title: 'MultiSelect & IconGrid',
    group: 'Selection',
    summary: 'Pick many from a card of checkbox rows, or one glyph from a grid of icons.',
    imports: ['MultiSelect', 'IconGrid'],
    api: ['MultiSelect', 'IconGrid'],
    demos: [
      {
        title: 'MultiSelect',
        code: `function Demo() {
  const [sel, setSel] = useState(['hp'])
  return (
    <MultiSelect width={380} value={sel} onChange={setSel}
      options={[
        { value: 'hp', label: 'Headphones', sub: 'USB · 48 kHz', icon: 'headphones' },
        { value: 'sp', label: 'Speakers', sub: 'Realtek', icon: 'speaker' },
        { value: 'tv', label: 'Living-room TV', sub: 'HDMI', icon: 'tv' },
      ]} />
  )
}`,
      },
      {
        title: 'IconGrid',
        code: `function Demo() {
  const [icon, setIcon] = useState('bolt')
  return <IconGrid width={380} columns={7} value={icon} onChange={setIcon} onUpload={() => {}}
    icons={['bolt', 'rocket_launch', 'sports_esports', 'music_note', 'mic', 'terminal', 'wifi', 'speed', 'thermostat', 'memory', 'tv', 'star', 'favorite']} />
}`,
      },
    ],
    a11y: [
      'MultiSelect is a `group` of `checkbox` rows; it works controlled or with `defaultValue`, and `name` submits every value.',
      "Give an icon of an IconGrid a name in words with `{ name: 'bolt', label: 'Lightning' }`: without one its own name is read out.",
      'IconGrid is a `radiogroup` with one tab stop: the arrows move in two dimensions and pick the icon.',
    ],
    tokens: [
      ['--vsl-icon-grid-columns', '6'],
      ['--vsl-icon-grid-gap', '8'],
      ['--vsl-icon-cell-radius', '12'],
      ['--vsl-multi-select-radius', '16'],
      ['--vsl-icon-cell-radius-selected', '14'],
      ['--vsl-icon-grid-glyph', '22'],
    ],
  },
]
