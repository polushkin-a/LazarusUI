import type { DocPage } from './types'

// Pages for the controls that came after the first set: they join the end of their sidebar group.
export const MORE: DocPage[] = [
  {
    slug: 'field-label',
    title: 'FieldLabel & FieldText',
    group: 'Inputs',
    summary: 'A section label with a kind tag, and the bare 44px text pill — the parts of a compact settings form.',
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
      ['--vsl-section-label-font-size', '12.5'],
      ['--vsl-tag-font-size', '11'],
      ['--vsl-field-height', '44'],
      ['--vsl-field-bg', 'var(--vsl-s2)'],
    ],
    a11y: ['`FieldLabel` is a plain heading-like row: point the control at it with `aria-labelledby`.'],
  },
  {
    slug: 'shortcut',
    title: 'ShortcutRecorder',
    group: 'Inputs',
    summary: 'Records a key combination as keycaps; a conflict draws a --vsl-warn ring and a note.',
    imports: ['ShortcutRecorder'],
    api: ['ShortcutRecorder'],
    demos: [
      {
        title: 'Basics',
        text: 'Click or press Enter on the pad, then press the combination. Escape cancels; the clear button empties it. It keeps the combination itself (`defaultCombo`), or shows yours (`combo`). It needs a keyboard: the React Native one on a phone only shows a combination.',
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
      'The Meta key is named for the platform (`Cmd`, `Win`, `Meta`); `labels.meta` overrides it.',
    ],
  },
  {
    slug: 'files',
    title: 'PathField & DropArea',
    group: 'Inputs',
    summary: 'A path pill with a Browse square that also takes a dropped file or folder, and a dashed drop zone.',
    imports: ['PathField', 'DropArea'],
    api: ['PathField', 'DropArea'],
    demos: [
      {
        title: 'PathField',
        text: 'A field as the others: `label`, `helper`, `error`, `required`, `disabled` and, in a form, `name`. `onBrowse` opens your picker, and without it there is no button; `onDropPath(name, file)` gets a dropped file or folder. A web page is told only its name; in Electron the full path comes from `webUtils.getPathForFile(file)`.',
        code: `function Demo() {
  const [path, setPath] = useState('')
  return (
    <Stack gap={16} width={420}>
      <PathField label="Save to" value={path} placeholder="Choose a folder" onBrowse={() => setPath('D:\\\\Recordings')} onDropPath={setPath} />
      <PathField value="C:\\Program Files\\Tool" error="This folder is read-only" onBrowse={() => {}} />
    </Stack>
  )
}`,
      },
      {
        title: 'DropArea',
        text: 'Idle, a click opens the file picker. `accept` and `multiple` hold for dropped and for picked files: `onFiles` gets those that fit, `onReject` the rest; drive `state` and `progress` from your upload.',
        code: `<Grid columns={2} gap={16} width={520}>
  <DropArea accept="image/*" onFiles={([file]) => alert(file.name)} onReject={() => alert('Only one picture, please')} />
  <DropArea state="uploading" progress={0.6} title="Uploading…" />
  <DropArea state="success" title="Installed" sub="3 files" />
  <DropArea state="error" title="Not a valid package" />
</Grid>`,
      },
    ],
    tokens: [
      ['--vsl-field-height / -radius / -bg', 'the field family (PathField)'],
      ['--vsl-drop-area-height', '150'],
      ['--vsl-drop-area-radius', '22'],
      ['--vsl-drop-area-bg', 'transparent'],
    ],
    a11y: [
      'The path is a read-only text to a screen reader; its Browse button opens the picker.',
      'The drop area is a real button, so the keyboard picks files where a mouse would drop them.',
      'Texts (`Drop files here`, `Release to drop`, `or browse`, `Browse`) go through `labels`.',
    ],
  },
  {
    slug: 'tree-select',
    title: 'TreeSelect',
    group: 'Selection',
    summary: 'Sections → groups → items with tri-state checkboxes that roll up and counts of what is ticked.',
    imports: ['TreeSelect'],
    api: ['TreeSelect'],
    demos: [
      {
        title: 'Basics',
        text: 'The value is the list of ticked paths; a row with a `group` nests under an expandable group row.',
        code: `function Demo() {
  const [paths, setPaths] = useState(['docs/q3'])
  return (
    <TreeSelect width={420} value={paths} onChange={setPaths} sections={[
      { id: 'docs', name: 'Documents', icon: 'folder', total: 3, rows: [
        { path: 'docs/q3', name: 'Q3 summary', value: '2.4 MB', group: 'Reports' },
        { path: 'docs/q4', name: 'Q4 summary', value: '3.1 MB', group: 'Reports' },
        { path: 'docs/ideas', name: 'Ideas', value: '12 KB', group: 'Notes' },
      ] },
      { id: 'media', name: 'Media', icon: 'photo_library', total: 2, rows: [
        { path: 'media/raw', name: 'Raw footage', value: '18 GB', crit: true },
        { path: 'media/cover', name: 'Cover', value: '840 KB' },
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
    tokens: [
      ['--vsl-floating-tab-bar-bg / -selected', 'var(--vsl-s3) / var(--vsl-pc)'],
      ['--vsl-floating-tab-bar-radius', '32'],
      ['--vsl-floating-tab-radius', '26'],
    ],
    a11y: ['A `tablist`: one tab stop, ← → Home End move and select; the collapsed tabs are named by their label.'],
  },
  {
    slug: 'page-strip',
    title: 'PageStrip',
    group: 'Navigation',
    summary: 'The big page selector: page cards in a pill, a drop target while dragging, and an add-page card.',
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
      count={pages.length}
      page={page}
      onPageChange={setPage}
      labels={{ page: (n) => pages[n - 1] }}
      onAdd={() => setPages((p) => [...p, String.fromCharCode(65 + p.length)])}
      onMove={(from, to) => setPages((p) => { const n = [...p]; n.splice(to, 0, ...n.splice(from, 1)); return n })}
    />
  )
}`,
        center: true,
      },
    ],
    tokens: [
      ['--vsl-page-strip-bg', 'var(--vsl-s1)'],
      ['--vsl-page-strip-radius', '24'],
      ['--vsl-page-card-bg', 'var(--vsl-s2)'],
      ['--vsl-page-card-radius', '12'],
    ],
    a11y: [
      'Cards are buttons; the current one carries `aria-current="page"`. `labels.page` names each card, `labels.add` the add card.',
    ],
  },
]
