import type { DocPage } from './types'

// Pages for the controls that came after the first set: they join the end of their sidebar group.
export const MORE: DocPage[] = [
  {
    slug: 'field-label',
    title: 'FieldLabel & FieldText',
    group: 'Inputs',
    summary: 'A section label with a kind tag, and the bare 44px text pill — the parts of a compact settings form.',
    module: 'fieldlabel',
    imports: ['FieldLabel', 'FieldText'],
    api: ['FieldLabel'],
    demos: [
      {
        title: 'Basics',
        text: '`FieldText` takes every `<input>` attribute. Tie it to its label with `id` / `aria-labelledby` — or use `TextField`, which does it for you.',
        code: `<Stack gap={8} width={340}>
  <FieldLabel id="host-label" label="Host" kind="text" />
  <FieldText aria-labelledby="host-label" defaultValue="192.168.1.20" />
</Stack>`,
      },
    ],
    tokens: [
      ['--lz-section-label-font-size', '12.5'],
      ['--lz-tag-font-size', '10.5'],
      ['--lz-field-height', '44'],
      ['--lz-field-bg', 'var(--s2)'],
    ],
    a11y: ['`FieldLabel` is a plain heading-like row: point the control at it with `aria-labelledby`.'],
  },
  {
    slug: 'shortcut',
    title: 'ShortcutRecorder',
    group: 'Inputs',
    summary: 'Records a key combination as keycaps; a conflict draws a --warn ring and a note.',
    module: 'shortcut',
    imports: ['ShortcutRecorder'],
    api: ['ShortcutRecorder'],
    demos: [
      {
        title: 'Basics',
        text: 'Click or press Enter on the pad, then press the combination. Escape cancels; the clear button empties it.',
        code: `function Demo() {
  const [combo, setCombo] = useState(['Ctrl', 'Shift', 'O'])
  return (
    <Stack gap={16} width={380}>
      <ShortcutRecorder combo={combo} onChange={setCombo} />
      <ShortcutRecorder combo={['Ctrl', 'C']} onChange={() => {}} conflict="Already used by Copy" />
    </Stack>
  )
}`,
      },
    ],
    a11y: [
      'The pad is a button: Enter or Space arms it, Escape cancels a recording, Tab still leaves.',
      'The Meta key is named for the platform (`Cmd`, `Win`, `Meta`); `metaLabel` overrides it. Texts go through `labels`.',
    ],
  },
  {
    slug: 'files',
    title: 'PathField & DropArea',
    group: 'Inputs',
    summary: 'A path pill with a Browse square that also takes a dropped file or folder, and a dashed drop zone.',
    module: 'files',
    imports: ['PathField', 'DropArea'],
    api: ['PathField', 'DropArea'],
    demos: [
      {
        title: 'PathField',
        text: '`onBrowse` opens your picker; `onDropPath` gets a dropped file or folder (its full path where the platform gives one).',
        code: `function Demo() {
  const [path, setPath] = useState('')
  return (
    <Stack gap={16} width={420}>
      <PathField value={path} placeholder="Choose a folder" onBrowse={() => setPath('D:\\\\Recordings')} onDropPath={setPath} />
      <PathField value="C:\\Program Files\\Tool" error="This folder is read-only" />
    </Stack>
  )
}`,
      },
      {
        title: 'DropArea',
        text: 'Idle, a click opens the file picker (`accept`, `multiple`); drive `state` and `progress` from your upload.',
        code: `<Grid columns={2} gap={16} width={520}>
  <DropArea onFiles={(files) => alert(files.length + ' file(s)')} accept="image/*" />
  <DropArea state="uploading" progress={0.6} title="Uploading…" />
  <DropArea state="success" title="Installed" sub="3 files" />
  <DropArea state="error" title="Not a valid package" />
</Grid>`,
      },
    ],
    a11y: [
      'The drop area is a real button, so the keyboard picks files where a mouse would drop them.',
      'Texts (`Drop files here`, `Release to drop`, `or browse`, `Browse`) go through `labels`.',
    ],
  },
  {
    slug: 'tree-select',
    title: 'TreeSelect',
    group: 'Selection',
    summary: 'Sections → groups → items with tri-state checkboxes that roll up and counts of what is ticked.',
    module: 'tree',
    imports: ['TreeSelect'],
    api: ['TreeSelect'],
    demos: [
      {
        title: 'Basics',
        text: 'The value is the list of ticked paths; a row with a `group` nests under an expandable group row.',
        code: `function Demo() {
  const [paths, setPaths] = useState(['cpu/temp'])
  return (
    <TreeSelect width={420} value={paths} onChange={setPaths} sections={[
      { id: 'cpu', name: 'CPU', icon: 'memory', total: 3, rows: [
        { path: 'cpu/temp', name: 'Package', value: '61 °C', group: 'Temperature' },
        { path: 'cpu/core', name: 'Core max', value: '74 °C', group: 'Temperature' },
        { path: 'cpu/load', name: 'Total load', value: '23 %', group: 'Load' },
      ] },
      { id: 'gpu', name: 'GPU', icon: 'tv', total: 2, rows: [
        { path: 'gpu/temp', name: 'Hot spot', value: '88 °C', crit: true },
        { path: 'gpu/fan', name: 'Fan', value: '1 900 rpm' },
      ] },
    ]} />
  )
}`,
      },
    ],
    a11y: [
      'An APG tree: one tab stop; ↑ ↓ move, → expands or steps in, ← collapses or steps out, Space ticks.',
      'Each row is a `treeitem` with `aria-checked` (`mixed` for a partly ticked branch); `name` submits the paths.',
    ],
  },
  {
    slug: 'floating-tab-bar',
    title: 'FloatingTabBar',
    group: 'Navigation',
    summary: 'A floating pill of icon tabs; the selected one grows to fit its label over a spring indicator.',
    module: 'floatbar',
    imports: ['FloatingTabBar'],
    api: ['FloatingTabBar'],
    demos: [
      {
        title: 'Basics',
        code: `function Demo() {
  const [tab, setTab] = useState('home')
  return (
    <FloatingTabBar value={tab} onChange={setTab} options={[
      { value: 'home', label: 'Home', icon: 'home' },
      { value: 'search', label: 'Search', icon: 'search' },
      { value: 'library', label: 'Library', icon: 'library_music' },
      { value: 'settings', label: 'Settings', icon: 'settings' },
    ]} />
  )
}`,
        center: true,
      },
    ],
    a11y: ['A `tablist`: one tab stop, ← → Home End move and select; the collapsed tabs are named by their label.'],
  },
  {
    slug: 'page-strip',
    title: 'PageStrip',
    group: 'Navigation',
    summary: 'The big page selector: page cards in a pill, a drop target while dragging, and an add-page card.',
    module: 'pages',
    imports: ['PageStrip'],
    api: ['PageStrip'],
    demos: [
      {
        title: 'Basics',
        text: 'With `onMove` a card drags along the strip to reorder pages (Alt + ← → from the keyboard).',
        code: `function Demo() {
  const [pages, setPages] = useState(['A', 'B', 'C'])
  const [page, setPage] = useState(0)
  return (
    <PageStrip
      pages={pages.length}
      page={page}
      onPage={setPage}
      label={(i) => pages[i]}
      onAdd={() => setPages((p) => [...p, String.fromCharCode(65 + p.length)])}
      onMove={(from, to) => setPages((p) => { const n = [...p]; n.splice(to, 0, ...n.splice(from, 1)); return n })}
    />
  )
}`,
        center: true,
      },
    ],
    a11y: [
      'Cards are buttons; the current one carries `aria-current="page"`. `title` names each card, `addLabel` the add card.',
    ],
  },
  {
    slug: 'csv-recorder',
    title: 'CsvRecorder',
    group: 'Feedback',
    summary: 'A log-recording card: a timer and a moving wave while recording, the saved file (or the error) after.',
    module: 'recorder',
    imports: ['CsvRecorder'],
    api: ['CsvRecorder'],
    demos: [
      {
        title: 'Basics',
        text: 'Self-managed by default; pass `recording` + `onChange` to drive it from your logger, and `result` to report.',
        code: `<Grid columns={2} gap={16} width={640}>
  <CsvRecorder title="Sensor log" badge="Ready" sub="Every 500 ms" />
  <CsvRecorder title="Sensor log" result={{ ok: true, title: 'Saved · 212 KB', detail: 'session-2026-10-10.csv' }} />
</Grid>`,
      },
    ],
    a11y: ['The start / stop control is a button whose text says what it does; `labels` translates it.'],
  },
]
