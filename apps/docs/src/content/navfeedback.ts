import type { DocPage } from './types'

export const NAVIGATION: DocPage[] = [
  {
    slug: 'tabs',
    title: 'Tabs & ScrollableTabs',
    group: 'Navigation',
    summary: 'A pill tab track with count badges, and a category strip that scrolls sideways with fade arrows.',
    imports: ['Tabs', 'ScrollableTabs'],
    api: ['Tabs', 'TabPanel', 'ScrollableTabs'],
    demos: [
      {
        title: 'Tabs',
        code: `<Stack gap={16} width={380}>
  <Tabs defaultValue="all" options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread', badge: 3 }, { value: 'muted', label: 'Muted' }]} />
  <Tabs fullWidth defaultValue="a" options={[{ value: 'a', label: 'Overview' }, { value: 'b', label: 'Settings' }]} />
</Stack>`,
      },
      {
        title: 'Scrollable',
        code: `<ScrollableTabs width={380} defaultValue="media"
  options={['Overview', 'Media', 'Messages', 'Calendar', 'Weather', 'Video', 'Music', 'Contacts'].map((l) => ({
    value: l.toLowerCase(), label: l, disabled: l === 'Video' }))} />`,
      },
    ],
    tokens: [
      ['--vsl-tabs-height', '36'],
      ['--vsl-tabs-font-size', '13'],
      ['--vsl-tabs-bg / -selected', 'var(--vsl-s2) / var(--vsl-s1)'],
      ['--vsl-scroll-tab-height', '32'],
      ['--vsl-tabs-radius', '18'],
      ['--vsl-tab-radius', '--vsl-tabs-radius, or 15'],
      ['--vsl-scroll-tabs-radius', '20'],
      ['--vsl-scroll-tab-radius', '--vsl-scroll-tabs-radius, or 16'],
    ],
    a11y: [
      '`tablist` of `tab`s with `aria-selected` and one tab stop; ← → (mirrored in RTL) Home End move and select.',
      'Give Tabs an `id` and render the content in `TabPanel` to link each `tab` to its `tabpanel`.',
    ],
  },
  {
    slug: 'breadcrumbs',
    title: 'Breadcrumbs',
    group: 'Navigation',
    summary: 'A back square, muted crumbs, the current one bold, and an optional collapsed middle.',
    imports: ['Breadcrumbs'],
    api: ['Breadcrumbs'],
    demos: [
      {
        title: 'Basics',
        code: `function Demo() {
  const [path, setPath] = useState(['Settings', 'Notifications', 'Email'])
  const [folder, setFolder] = useState(['Root', 'Projects', 'Website', 'Assets', 'Logos'])
  const [doc, setDoc] = useState(['Home', 'Docs'])
  return (
    <Stack gap={16}>
      <Breadcrumbs aria-label="Settings path" path={path} onNavigate={(i) => setPath(path.slice(0, i + 1))}
        onBack={path.length > 1 ? () => setPath(path.slice(0, -1)) : undefined} />
      <Breadcrumbs aria-label="Library path" collapse separator="›" path={folder}
        onNavigate={(i) => setFolder(folder.slice(0, i + 1))}
        onBack={folder.length > 1 ? () => setFolder(folder.slice(0, -1)) : undefined} />
      <Breadcrumbs aria-label="Docs path" path={doc} onNavigate={(i) => setDoc(doc.slice(0, i + 1))} />
    </Stack>
  )
}`,
      },
    ],
    tokens: [['--vsl-crumb-font-size', '14']],
    a11y: [
      'A `nav` landmark; the current crumb has `aria-current="page"`.',
      'Without `onNavigate` (or `renderLink`) the crumbs are plain text, and without `onBack` there is no back square.',
    ],
  },
]

export const FEEDBACK: DocPage[] = [
  {
    slug: 'badge',
    title: 'Badge & StatusDot',
    group: 'Feedback',
    summary: 'Count and label pills in eight tones, and a status dot with a soft ring.',
    imports: ['Badge', 'StatusDot'],
    api: ['Badge', 'StatusDot'],
    demos: [
      {
        title: 'Tones',
        code: `<Stack gap={16}>
  <Row gap={8} wrap>
    {['neutral', 'pc', 'primary', 'tertiary', 'ok', 'warn', 'crit', 'alert'].map((t) => <Badge key={t} tone={t}>{t}</Badge>)}
  </Row>
  <Row gap={8} wrap>
    <Badge tone="ok" icon="check_circle">Connected</Badge>
    <Badge compact mono tone="alert">12</Badge>
    <Badge color="#1e293b" textColor="#7dd3fc" icon="bolt">Custom</Badge>
  </Row>
  <Row gap={20} wrap>
    <StatusDot>Online</StatusDot><StatusDot tone="warn">Degraded</StatusDot>
    <StatusDot tone="crit" pulse>Offline</StatusDot><StatusDot color="#38bdf8">Custom</StatusDot>
  </Row>
</Stack>`,
      },
    ],
    tokens: [
      ['--vsl-badge-height', '24 (20 compact)'],
      ['--vsl-badge-font-size', '12'],
      ['--vsl-dot-size', '8'],
      ['--vsl-badge-bg / -fg', 'by tone'],
      ['--vsl-badge-radius', '12 (10 compact)'],
      ['--vsl-dot-color', 'by tone'],
      ['--vsl-dot-ring', 'the halo, by tone'],
      ['--vsl-dot-font-size', '13'],
    ],
  },
  {
    slug: 'toast',
    title: 'Toast',
    group: 'Feedback',
    summary: 'A card bordered by its tone: icon chip, title, text, an action, close and a countdown bar.',
    imports: ['Toast'],
    api: ['Toast'],
    demos: [
      {
        title: 'Levels',
        code: `<Stack gap={12}>
  <Toast tone="info" title="Update ready" text="Restart to apply 2.4.1" action={{ label: 'Restart', onClick: () => {} }} onClose={() => {}} />
  <Toast tone="ok" title="Saved" text="Changes synced to all devices" auto duration={6} onClose={() => {}} />
  <Toast tone="warn" title="Storage almost full" text="84 of 100 GB used" progress={0.4} />
  <Toast tone="crit" title="Disconnected" hideProgress width="100%" />
</Stack>`,
      },
    ],
    tokens: [
      ['--vsl-toast-width', '340'],
      ['--vsl-toast-radius', '20'],
      ['--vsl-toast-bg', 'var(--vsl-s3)'],
      ['--vsl-toast-shadow', '0 12px 32px rgba(0,0,0,.22)'],
      ['--vsl-toast-title-font-size', '14.5'],
      ['--vsl-toast-font-size', '12.5'],
      ['--vsl-toast-action-font-size', '13'],
      ['--vsl-toast-chip-radius', '12'],
    ],
    a11y: ['`status` for info / ok, `alert` for warn / crit — screen readers announce them on render.'],
  },
  {
    slug: 'tooltip',
    title: 'Tooltip',
    group: 'Feedback',
    summary: 'A hint bubble with an optional keycap — on hover and on keyboard focus.',
    imports: ['Tooltip'],
    api: ['Tooltip'],
    demos: [
      {
        title: 'Basics',
        center: true,
        code: `<Row gap={16} padding="40px 0 0">
  <Tooltip label="Search" shortcut="Ctrl+K"><IconButton icon="search" title="Search" tonal /></Tooltip>
  <Tooltip label="A longer hint that wraps" style={{ '--vsl-tooltip-max-width': '160px', '--vsl-tooltip-white-space': 'normal' }}>
    <Button variant="outlined">Hover or focus me</Button>
  </Tooltip>
</Row>`,
      },
    ],
    a11y: [
      'The trigger is described by the bubble (`aria-describedby`), so screen readers read the hint after its name.',
      'It shows on hover after `delay` and at once on keyboard focus; Esc hides it (WCAG 1.4.13).',
      'The bubble opens in the top layer (`popover`), so no `overflow` clips it.',
    ],
    tokens: [
      ['--vsl-tooltip-bg', 'var(--vsl-s3)'],
      ['--vsl-tooltip-max-width', 'none'],
      ['--vsl-tooltip-white-space', 'nowrap'],
      ['--vsl-z-tooltip', '1100'],
      ['--vsl-tooltip-radius', '10'],
      ['--vsl-tooltip-font-size', '12.5'],
    ],
  },
  {
    slug: 'progress',
    title: 'Progress, Loader & Skeleton',
    group: 'Feedback',
    summary: 'A determinate or indeterminate bar, a streaming wave, a morphing loader and shimmering placeholders.',
    imports: ['Progress', 'WaveProgress', 'Loader', 'Skeleton'],
    api: ['Progress', 'WaveProgress', 'Loader', 'Skeleton'],
    demos: [
      {
        title: 'Progress',
        code: `<Stack gap={16} width={360}>
  <Progress value={0.62} width="100%" />
  <Progress width="100%" />
  <Progress value={0.3} width="100%" thickness={12} color="var(--vsl-tertiary)" />
  <WaveProgress width="100%" />
</Stack>`,
      },
      {
        title: 'Loader and skeleton',
        code: `<Row gap={24} align="center">
  <Loader />
  <Loader size={36} color="var(--vsl-tertiary)" />
  <Loader container />
  <Stack gap={8} width={220}>
    <Row gap={10}><Skeleton width={40} height={40} radius="50%" /><Skeleton height={14} /></Row>
    <Skeleton height={10} width="80%" />
    <Skeleton height={10} width="60%" />
  </Stack>
</Row>`,
      },
    ],
    tokens: [
      ['--vsl-progress-height', '6'],
      ['--vsl-progress-color', 'var(--vsl-primary)'],
      ['--vsl-progress-track', 'var(--vsl-track)'],
      ['--vsl-progress-width', '240'],
      ['--vsl-wave-width', '150'],
      ['--vsl-wave-color', 'var(--vsl-primary)'],
      ['--vsl-loader-size', '20 (26 in its container)'],
      ['--vsl-loader-color', 'var(--vsl-primary)'],
      ['--vsl-loader-radius', '14 (the container)'],
      ['--vsl-skeleton-width / -height', '100% / 16'],
      ['--vsl-skeleton-radius', '8'],
    ],
    a11y: [
      'Bars are `progressbar`s with `aria-valuenow`; Loader is a `status` named “Loading” (rename with `aria-label`).',
    ],
  },
  {
    slug: 'note',
    title: 'Note',
    group: 'Feedback',
    summary: 'A tinted info / warn / ok / crit row with a leading icon.',
    imports: ['Note'],
    api: ['Note'],
    demos: [
      {
        title: 'Tones',
        code: `<Stack gap={8} width={380}>
  <Note>Changes apply to every device.</Note>
  <Note tone="ok">Update installed.</Note>
  <Note tone="warn">Your storage is almost full.</Note>
  <Note tone="crit" icon="block">This action can't be undone.</Note>
</Stack>`,
      },
    ],
    tokens: [
      ['--vsl-note-radius', '14'],
      ['--vsl-note-font-size', '12.5'],
      ['--vsl-note-bg / -fg', 'by tone'],
    ],
  },
]
