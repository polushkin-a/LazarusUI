import type { DocPage } from './types'

export const INPUTS: DocPage[] = [
  {
    slug: 'button',
    title: 'Button',
    group: 'Inputs',
    summary:
      'Five variants, three sizes, icons on either side, a loading state and a spring press — every dimension a token.',
    imports: ['Button'],
    api: ['Button'],
    demos: [
      {
        title: 'Variants',
        text: '`filled` for the main action, `tonal` for secondary ones, `outlined` and `text` for low emphasis, `danger` for destructive actions.',
        code: `<Row gap={12} wrap>
  <Button>Filled</Button>
  <Button variant="tonal">Tonal</Button>
  <Button variant="outlined">Outlined</Button>
  <Button variant="text">Text</Button>
  <Button variant="danger" icon="delete">Delete</Button>
</Row>`,
      },
      {
        title: 'Sizes and icons',
        text: 'Presets `default` (48), `medium` (40) and `small` (32). `icon` leads, `iconEnd` trails.',
        code: `<Row gap={12} wrap>
  <Button icon="download">Default</Button>
  <Button size="medium" variant="tonal" icon="refresh">Medium</Button>
  <Button size="small" variant="outlined" iconEnd="arrow_forward">Small</Button>
</Row>`,
      },
      {
        title: 'Loading and disabled',
        code: `function Demo() {
  const [busy, setBusy] = useState(false)
  return (
    <Row gap={12}>
      <Button loading={busy} icon="save" onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 1600) }}>
        Save
      </Button>
      <Button disabled>Disabled</Button>
    </Row>
  )
}`,
      },
      {
        title: 'Colour',
        text: '`color` takes a theme role (`primary`, `tertiary`, `ok`, `warn`, `crit`) or any CSS colour; `textColor` overrides the ink.',
        code: `<Row gap={12} wrap>
  <Button color="tertiary">Tertiary</Button>
  <Button color="ok" icon="check">Ok</Button>
  <Button variant="tonal" color="warn">Warn</Button>
  <Button variant="outlined" color="#e11d48">#e11d48</Button>
  <Button color="oklch(70% 0.2 150)" textColor="#04140a">oklch()</Button>
</Row>`,
      },
      {
        title: 'Size it any way',
        text: 'Layout props take numbers (px) or any CSS string. Tokens re-size one instance or a whole subtree; `radius` and `fontSize` are shortcuts.',
        code: `<Stack gap={12} width="100%">
  <Button block icon="rocket_launch">Full width</Button>
  <Row gap={12}>
    <Button flex={1} variant="tonal">flex: 1</Button>
    <Button flex={2} variant="tonal">flex: 2</Button>
  </Row>
  <Row gap={12} wrap>
    <Button height="3.5rem" radius={10} fontSize="1.1rem">3.5rem · r10</Button>
    <Button style={{ '--vsl-button-height': '64px', '--vsl-button-radius': '32px' }}>Tokens</Button>
    <Button width="fit-content" minWidth={200}>minWidth 200</Button>
  </Row>
</Stack>`,
      },
    ],
    tokens: [
      ['--vsl-button-height', '48 / 40 / 32'],
      ['--vsl-button-padding-x', '22 / 18 / 14'],
      ['--vsl-button-radius', '24 / 20 / 16'],
      ['--vsl-button-radius-pressed', '14 / 12 / 10'],
      ['--vsl-button-font-size', '15 / 14 / 13'],
      ['--vsl-button-font-family', 'var(--vsl-font-ui)'],
      ['--vsl-button-font-weight', '700'],
      ['--vsl-button-bg / -fg', 'by variant'],
      ['--vsl-button-icon-size', '18 / 17 / 16'],
    ],
    a11y: [
      'A native `<button>` (`type="button"` unless you pass `submit`), so Enter / Space and form semantics just work.',
      '`loading` sets `aria-busy` and stops clicks while keeping the variant colours.',
    ],
  },
  {
    slug: 'icon-button',
    title: 'IconButton & Fab',
    group: 'Inputs',
    summary: 'A square icon button that can toggle, and a floating action button that can carry a label.',
    imports: ['IconButton', 'Fab'],
    api: ['IconButton', 'Fab'],
    demos: [
      {
        title: 'Icon buttons',
        text: 'Always give an icon-only button a `title` — it becomes the accessible name and the tooltip.',
        code: `function Demo() {
  const [on, setOn] = useState(true)
  return (
    <Row gap={8}>
      <IconButton icon="settings" title="Settings" />
      <IconButton icon="search" title="Search" tonal />
      <IconButton icon="favorite" title="Like" selected={on} onClick={() => setOn(!on)} />
      <IconButton icon="delete" title="Delete" color="var(--vsl-crit)" size={40} iconSize={20} />
    </Row>
  )
}`,
      },
      {
        title: 'Floating action button',
        code: `<Row gap={16}>
  <Fab title="Add" />
  <Fab icon="edit" label="Compose" />
  <Fab icon="bolt" style={{ '--vsl-fab-size': '72px', '--vsl-fab-radius': '24px' }} title="Big" />
</Row>`,
      },
    ],
    tokens: [
      ['--vsl-icon-button-size', '48'],
      ['--vsl-icon-button-radius', 'size / 2'],
      ['--vsl-fab-size', '56'],
      ['--vsl-fab-radius', '18'],
      ['--vsl-fab-shadow', 'none'],
      ['--vsl-icon-button-fg', 'by variant'],
      ['--vsl-icon-button-glyph', 'by size'],
      ['--vsl-icon-button-radius-pressed / -selected', 'size × 0.29 / size ÷ 3'],
      ['--vsl-fab-radius-pressed', '28'],
      ['--vsl-fab-glyph', '26'],
      ['--vsl-fab-font-size', '15'],
    ],
    a11y: ['`selected` is announced through `aria-pressed`.', '`title` doubles as `aria-label` unless you pass one.'],
  },
  {
    slug: 'text-field',
    title: 'TextField & TextArea',
    group: 'Inputs',
    summary: 'A 44px pill with a label, helper, error, counter, icons and units — controlled or not.',
    imports: ['TextField', 'TextArea'],
    api: ['TextField', 'TextArea', 'FieldFrame'],
    demos: [
      {
        title: 'Basics',
        text: 'Leave `value` out and the field keeps its own state (`defaultValue` seeds it); pass it to control the field.',
        code: `<Stack gap={20} width={340}>
  <TextField label="Display name" required placeholder="Ada Lovelace" helper="Shown on your profile" />
  <TextField label="Poll interval" defaultValue="250" suffix="ms" icon="schedule" />
  <TextField label="Server" defaultValue="localhost:" error="Add a port number" />
</Stack>`,
      },
      {
        title: 'Counter, sizes and native attributes',
        text: '`maxLength` adds a counter. `size` picks a preset; `inputProps` / `inputRef` reach the `<input>` itself.',
        code: `<Stack gap={16} width={340}>
  <TextField label="Tag" maxLength={24} defaultValue="Workstation" />
  <Row gap={8}>
    <TextField size="small" placeholder="small" flex={1} />
    <TextField size="medium" placeholder="medium" flex={1} />
  </Row>
  <TextField label="Email" type="email" name="email" inputProps={{ autoComplete: 'email', inputMode: 'email' }} />
</Stack>`,
      },
      {
        title: 'Text area',
        code: `<TextArea label="Notes" placeholder="Anything to remember…" maxLength={200} rows={4} width={340} />`,
      },
      {
        title: 'Your own field, same frame',
        text: '`FieldFrame` is the label + helper + error wrapper every field uses — put any control in it.',
        code: `<FieldFrame label="Accent" helper="Pick one" width={340}>
  <Segmented options={[{ value: 'a', label: 'Violet' }, { value: 'b', label: 'Teal' }]} fullWidth />
</FieldFrame>`,
      },
    ],
    tokens: [
      ['--vsl-field-height', '44 (40 medium, 36 small)'],
      ['--vsl-field-radius', '14'],
      ['--vsl-field-padding-x', '14'],
      ['--vsl-field-font-size', '14'],
      ['--vsl-field-bg / -bg-hover', 'var(--vsl-s2) / var(--vsl-s3)'],
      ['--vsl-field-edge', 'var(--vsl-edge)'],
      ['--vsl-field-ring', 'var(--vsl-primary)'],
      ['--vsl-label-font-size', '13.5'],
      ['--vsl-helper-font-size', '12'],
      ['--vsl-field-gap', '7'],
      ['--vsl-label-color', 'var(--vsl-on)'],
      ['--vsl-text-area-min-height', '104'],
    ],
    a11y: [
      'The caption is a `<label for>` bound to the input, and a click anywhere on the pill focuses it.',
      'Helper, error and counter text are linked with `aria-describedby`; `required` reaches the input (the asterisk is hidden from screen readers).',
      'An error sets `aria-invalid` and is announced (`role="alert"`).',
    ],
  },
  {
    slug: 'search-secret',
    title: 'SearchBar & SecretField',
    group: 'Inputs',
    summary: 'A search pill with a live match count and clear button; a key field that masks a saved secret.',
    imports: ['SearchBar', 'SecretField'],
    api: ['SearchBar', 'SecretField'],
    demos: [
      {
        title: 'Search',
        code: `function Demo() {
  const all = ['Report draft', 'Report final', 'Budget', 'Roadmap', 'Notes']
  const [q, setQ] = useState('report')
  const hits = all.filter((x) => x.toLowerCase().includes(q.toLowerCase()))
  return (
    <Stack gap={12} width={340}>
      <SearchBar value={q} onChange={setQ} matches={hits.length} placeholder="Search files" onSubmit={(v) => alert(v)} />
      <Text variant="caption" color="muted">{hits.join(' · ') || 'Nothing'}</Text>
    </Stack>
  )
}`,
      },
      {
        title: 'Secret',
        code: `function Demo() {
  const [key, setKey] = useState('sk-live-4f9a2c71e0b8')
  return <SecretField label="API key" value={key} onChange={setKey} helper="Stored on this device only" width={340} />
}`,
      },
    ],
    tokens: [
      ['--vsl-search-height', '42'],
      ['--vsl-search-radius', '21'],
      ['--vsl-field-radius-inner', '10 (the buttons of SecretField)'],
      ['--vsl-field-action-font-size', '13'],
    ],
  },
  {
    slug: 'stepper',
    title: 'Stepper',
    group: 'Inputs',
    summary: '− value + on a pill. Tap the number to type one; the buttons dim at the limits.',
    imports: ['Stepper'],
    api: ['Stepper'],
    demos: [
      {
        title: 'Basics',
        code: `<Row gap={16} wrap>
  <Stepper defaultValue={4} min={1} max={8} />
  <Stepper defaultValue={250} step={50} max={1000} suffix="ms" />
  <Stepper defaultValue={0.5} step={0.1} max={1} format={(v) => v.toFixed(1)} valueWidth={72} />
</Row>`,
      },
    ],
    tokens: [
      ['--vsl-stepper-height', '44'],
      ['--vsl-stepper-radius', '22'],
      ['--vsl-stepper-button', '36'],
      ['--vsl-stepper-font-size', '17'],
      ['--vsl-stepper-value-width', '64 (84 with a unit)'],
    ],
    a11y: ['The value is a `spinbutton`: ↑ / ↓ step it, Enter opens typing.'],
  },
]
