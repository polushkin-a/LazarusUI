import type { DocPage } from './types'

export const SURFACES: DocPage[] = [
  {
    slug: 'list-row',
    title: 'ListRow',
    group: 'Surfaces',
    summary: 'A settings row: icon chip, title and sub, a value, a chevron or any trailing control.',
    imports: ['ListRow'],
    api: ['ListRow'],
    demos: [
      {
        title: 'Rows',
        code: `<Stack gap={8} width={400}>
  <ListRow icon="wifi" title="Network" sub="Ethernet · 1 Gbit/s" chevron onClick={() => {}} />
  <ListRow icon="thermostat" title="Units" value="°C" />
  <ListRow icon="dark_mode" title="Dark mode" right={<Toggle aria-label="Dark mode" defaultOn />} />
  <ListRow leading={<Loader container />} title="Syncing…" sub="12 of 40 files" disabled onClick={() => {}} />
</Stack>`,
      },
    ],
    tokens: [
      ['--vsl-row-height', '60'],
      ['--vsl-row-radius', '18'],
      ['--vsl-row-bg / -bg-hover', 'var(--vsl-s2) / var(--vsl-s3)'],
      ['--vsl-row-title-font-size', '14'],
      ['--vsl-row-chip-radius', '12'],
    ],
    a11y: ['With `onClick` the row is a `button`: focusable, Enter / Space activate it.'],
  },
  {
    slug: 'menu',
    title: 'Menu',
    group: 'Surfaces',
    summary: 'A floating card of actions: icons, shortcuts, ticks, submenus, headings and dividers.',
    imports: ['Menu'],
    api: ['Menu'],
    demos: [
      {
        title: 'Basics',
        code: `<Menu items={[
  { icon: 'edit', label: 'Rename', shortcut: 'F2' },
  { icon: 'content_copy', label: 'Duplicate', shortcut: 'Ctrl+D' },
  { icon: 'open_in_new', label: 'Open in new window', disabled: true },
  { divider: true },
  { icon: 'delete', label: 'Delete', danger: true, onClick: () => alert('removed') },
]} />`,
      },
      {
        title: 'Submenus, ticks and headings',
        code: `function Demo() {
  const [grid, setGrid] = useState(true)
  const [sort, setSort] = useState('name')
  const by = (value, label) => ({
    label, radio: true, checked: sort === value, onChange: () => setSort(value),
  })
  return (
    <Menu items={[
      { icon: 'download', label: 'Export', items: [
        { label: 'PNG' },
        { label: 'PDF' },
        { label: 'More', items: [{ label: 'SVG' }, { label: 'WebP' }] },
      ] },
      { label: 'Show the grid', checked: grid, onChange: setGrid, keepOpen: true },
      { heading: 'Sort by' },
      by('name', 'Name'),
      by('date', 'Date'),
    ]} />
  )
}`,
      },
    ],
    tokens: [
      ['--vsl-menu-min-width', '240'],
      ['--vsl-menu-radius', '18'],
      ['--vsl-menu-bg', 'var(--vsl-s1)'],
      ['--vsl-menu-shadow', '0 14px 36px rgba(0,0,0,.28)'],
    ],
    a11y: [
      '`menu` of `menuitem`s with one tab stop; ↑ ↓ Home End and typeahead move focus.',
      '`{ divider: true }` is a `separator`: the arrows step over it.',
      'An item with `items` opens a submenu on →, Enter, Space, a press, or a mouse that rests on it; ← and Esc lead back. Right to left the arrows change places. In React Native the submenu takes the place of the menu, with a way back over it.',
      'An item with `checked` is a `menuitemcheckbox`, with `radio` a `menuitemradio`. A `heading` names a `group` of the items under it.',
    ],
  },
  {
    slug: 'dialog',
    title: 'Dialog',
    group: 'Surfaces',
    summary: 'A modal with a question on a scrim: icon chip, title, text, your own content and actions.',
    imports: ['Dialog'],
    api: ['Dialog'],
    demos: [
      {
        title: 'Modal',
        text: 'Opens with `open`. Cancel, Esc and a scrim click call `onClose`; focus starts on the confirm button (on Cancel for `tone="crit"`) and returns to the trigger on close. With only one of `onClose` and `onConfirm` there is one button, and it calls that one.',
        code: `function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="danger" icon="delete" onClick={() => setOpen(true)}>Delete file</Button>
      <Dialog open={open} onClose={() => setOpen(false)} onConfirm={() => setOpen(false)}
        icon="delete" tone="crit" confirmLabel="Delete"
        title="Delete this file?" text="It moves to the bin. Undo stays for 5 seconds." />
    </>
  )
}`,
      },
      {
        title: 'Inline, custom content and actions',
        code: `<Dialog open inline icon="tune" title="Rename" width={360}
  actions={<><Button variant="text">Cancel</Button><Button icon="check">Save</Button></>}>
  <TextField inputProps={{ "aria-label": "File name" }} defaultValue="Quarterly report" />
</Dialog>`,
      },
    ],
    tokens: [
      ['--vsl-dialog-width', '320'],
      ['--vsl-dialog-radius', '28'],
      ['--vsl-dialog-bg', 'var(--vsl-s1)'],
      ['--vsl-z-dialog', '1200'],
      ['--vsl-dialog-title-font-size', '18'],
      ['--vsl-dialog-font-size', '13'],
      ['--vsl-dialog-chip-radius', '14'],
      ['--vsl-dialog-shadow', '0 18px 44px rgba(0,0,0,.3)'],
    ],
    a11y: [
      'A native `<dialog>` opened with `showModal()`: the page behind is inert, focus stays inside and Esc cancels.',
      '`tone="crit"` makes it an `alertdialog`; it is named by its title and described by its text.',
      'The page scroll is locked while it is open.',
    ],
  },
  {
    slug: 'empty-state',
    title: 'EmptyState',
    group: 'Surfaces',
    summary: 'A centred icon, a title, one line and an action for empty lists.',
    imports: ['EmptyState'],
    api: ['EmptyState'],
    demos: [
      {
        title: 'Basics',
        code: `<Row gap={16} wrap>
  <EmptyState width={280} icon="search_off" title="No matches" text="Try another word" action={{ label: 'Clear search', onClick: () => {} }} />
  <EmptyState width={280} icon="extension" title="No extensions" style={{ background: 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--vsl-outline)' }}>
    <Button size="small" icon="add">Browse extensions</Button>
  </EmptyState>
</Row>`,
      },
    ],
    tokens: [
      ['--vsl-empty-radius', '22'],
      ['--vsl-empty-bg', 'var(--vsl-s2)'],
      ['--vsl-empty-title-font-size', '15'],
      ['--vsl-empty-font-size', '12.5'],
    ],
  },
]

export const LAYOUT: DocPage[] = [
  {
    slug: 'layout',
    title: 'View, Stack & Grid',
    group: 'Layout',
    summary: 'Flex and grid without writing CSS: gaps, alignment, wrapping, surfaces and sizes as props.',
    imports: ['View', 'Stack', 'Row', 'Grid', 'Divider'],
    api: ['View', 'Stack', 'Grid'],
    demos: [
      {
        title: 'Stack and Row',
        text: '`Stack` is a flex column (`direction="row"` for a row; `Row` is the shortcut). Numbers are px × `--vsl-scale`, strings are any CSS.',
        code: `<Stack gap={12} width="100%">
  <Row gap={8} justify="space-between" padding={12} bg="s2" radius={16}>
    <Text variant="label">Left</Text>
    <Row gap={8}><Badge>One</Badge><Badge tone="pc">Two</Badge></Row>
  </Row>
  <Row gap="1rem" wrap>
    <View grow padding={16} bg="pc" color="var(--vsl-on-pc)" radius={14}>grow</View>
    <View basis={160} padding={16} bg="tc" color="var(--vsl-on-tc)" radius={14}>basis 160</View>
    <View width="30%" padding={16} bg="s3" radius={14}>30%</View>
  </Row>
</Stack>`,
      },
      {
        title: 'Grid',
        text: 'A fixed `columns` count, a template string, or `minColumnWidth` for a responsive auto-fill grid.',
        code: `<Grid minColumnWidth={140} gap={12} width="100%">
  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((x, i) => (
    <Stack key={x} gap={4} padding={16} bg="s1" radius={18} style={{ boxShadow: 'inset 0 0 0 1px var(--vsl-outline)' }}>
      <Text variant="overline" color="muted">{x}</Text>
      <Text variant="metricNum">{40 + i * 7}<Text as="span" variant="caption" color="muted"> °C</Text></Text>
    </Stack>
  ))}
</Grid>`,
      },
    ],
  },
  {
    slug: 'text',
    title: 'Text',
    group: 'Layout',
    summary: 'The type scale — mono read-outs and UI text — with every property overridable.',
    imports: ['Text'],
    api: ['Text'],
    demos: [
      {
        title: 'Variants',
        code: `<Stack gap={10}>
  <Text variant="displayNum">62°</Text>
  <Text variant="metricNum">1 284 MB</Text>
  <Text variant="barNum">12.4 / 32 GB</Text>
  <Text variant="microNum">avg 6.9 · max 17.2 ms</Text>
  <Text variant="display">Display</Text>
  <Text variant="headline">Headline</Text>
  <Text variant="title">Title</Text>
  <Text variant="subtitle">Subtitle</Text>
  <Text>Body text for longer reading. The face, size, weight and colour all come from tokens.</Text>
  <Text variant="label">Label</Text>
  <Text variant="tileLabel">Tile label</Text>
  <Text variant="button">Button</Text>
  <Text variant="caption" color="muted">Caption · muted</Text>
  <Text variant="overline" color="primary">Overline</Text>
  <Text variant="code">const t = createTheme()</Text>
</Stack>`,
      },
      {
        title: 'Overrides',
        code: `<Stack gap={10} width={320}>
  <Text size="clamp(1.5rem, 4vw, 2.5rem)" weight={800} color="tertiary">Fluid size</Text>
  <Text size={18} color="#f472b6" mono>Mono, 18px, any colour</Text>
  <Text truncate>One line that is far too long to fit in this box gets an ellipsis</Text>
  <Text truncate={2} color="muted">Clamped to two lines: Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</Text>
</Stack>`,
      },
    ],
  },
  {
    slug: 'icon',
    title: 'Icon',
    group: 'Data display',
    summary:
      '294 inline 24×24 icons (Material Symbols Rounded), outlined and filled — no icon font, any size, any colour.',
    imports: ['Button', 'Icon', 'ICON_PATHS', 'iconRocketLaunch', 'Toggle'],
    api: ['Icon'],
    demos: [
      {
        title: 'Sizes and colours',
        code: `<Row gap={16} align="center">
  <Icon name="bolt" size={16} />
  <Icon name="bolt" />
  <Icon name="bolt" filled />
  <Icon name="bolt" size={40} filled color="var(--vsl-warn)" />
  <Text size="2rem">Inline <Icon name="favorite" size="1em" color="var(--vsl-crit)" style={{ display: 'inline-block' }} /> 1em</Text>
  <Icon name="rocket_launch" size={32} title="Launch" />
</Row>`,
      },
      {
        title: 'Only the icons you use',
        text:
          'Pass an icon itself, here and in every `icon` prop: only the ones you import are bundled. Your own work ' +
          'the same way: any 24×24 SVG path, or an element (`icon={<Lightning />}`). A name draws once it is registered: ' +
          '`registerIcons({ rocket_launch: iconRocketLaunch })`, or `import "@unspoken/vessel-ui/all-icons"` for the ' +
          'whole set.',
        code: `<Row gap={16} align="center">
  <Icon name={iconRocketLaunch} size={32} color="var(--vsl-primary)" />
  <Button icon={iconRocketLaunch}>Launch</Button>
  <Icon name="M12 2 L22 22 L2 22 Z" size={32} color="var(--vsl-tertiary)" title="Custom triangle" />
</Row>`,
      },
      {
        title: 'All icons',
        code: `function Demo() {
  const [q, setQ] = useState('')
  const [filled, setFilled] = useState(false)
  const names = Object.keys(ICON_PATHS).filter((n) => !n.endsWith('_fill') && n.includes(q.toLowerCase()))
  return (
    <Stack gap={12} width="100%">
      <SearchBar value={q} onChange={setQ} matches={names.length} placeholder="Filter icons" />
      <Toggle on={filled} onChange={setFilled} label="Filled" />
      <Grid minColumnWidth={96} gap={6} tabIndex={0} role="region" aria-label="Icons"
        style={{ maxHeight: 320, overflow: 'auto' }}>
        {names.map((n) => (
          <Stack key={n} align="center" gap={6} padding={10} radius={12} bg="s1" title={n}>
            <Icon name={n} filled={filled} />
            <Text variant="caption" color="muted" truncate style={{ maxWidth: '100%', fontSize: 11 }}>{n}</Text>
          </Stack>
        ))}
      </Grid>
    </Stack>
  )
}`,
      },
    ],
  },
]
