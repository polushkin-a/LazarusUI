import type { DocPage } from './types'

// A picture that needs no network: two soft hills.
const PICTURE = `const picture = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='160' viewBox='0 0 320 160' preserveAspectRatio='xMidYMid slice'%3E%3Crect width='320' height='160' fill='%23f3b07a'/%3E%3Ccircle cx='160' cy='70' r='30' fill='%23fff1d6'/%3E%3Cpath d='M0 120Q80 60 170 110T320 90V160H0Z' fill='%23b0578d'/%3E%3Cpath d='M0 140Q110 100 210 135T320 125V160H0Z' fill='%235b3a78'/%3E%3C/svg%3E"`

export const CARD: DocPage = {
  slug: 'card',
  title: 'Card',
  group: 'Surfaces',
  summary: 'A surface for one piece of content: a picture, a heading row, a body and a footer, each optional.',
  module: 'card',
  imports: ['Card'],
  api: ['Card'],
  demos: [
    {
      title: 'Variants',
      code: `<Row gap={12} wrap align="stretch">
  <Card width={220} title="Filled" sub="On a tinted surface">For most cards.</Card>
  <Card width={220} variant="outlined" title="Outlined" sub="Just a hairline">For quiet lists.</Card>
  <Card width={220} variant="elevated" title="Elevated" sub="A soft shadow">Over a busy background.</Card>
</Row>`,
    },
    {
      title: 'Icon, trailing control and footer',
      code: `<Card
  width={360}
  icon="description"
  title="Weekly report"
  headingLevel={3}
  sub="Updated 5 minutes ago"
  right={<IconButton icon="download" title="Download" />}
  footer={
    <>
      <Button size="small" variant="tonal">Open</Button>
      <Button size="small" variant="text">Share</Button>
    </>
  }
>
  Visits grew by 12% compared with the week before.
</Card>`,
    },
    {
      title: 'A pressable card with a picture',
      text: 'With `onClick` (or `href`) the whole card is one press target. The controls in `right` and `footer` keep working on their own.',
      code: `function Demo() {
  ${PICTURE}
  const [liked, setLiked] = useState(false)
  const [opened, setOpened] = useState(0)
  return (
    <Card
      width={300}
      variant="elevated"
      media={<img src={picture} alt="" />}
      title="Evening hills"
      sub={\`Opened \${opened} times\`}
      onClick={() => setOpened(opened + 1)}
      right={<IconButton icon="favorite" title="Like" selected={liked} onClick={() => setLiked(!liked)} />}
    />
  )
}`,
    },
  ],
  tokens: [
    ['--vsl-card-padding', '16'],
    ['--vsl-card-gap', '12'],
    ['--vsl-card-radius', '22'],
    ['--vsl-card-bg / -bg-hover', 'by variant'],
    ['--vsl-card-shadow', '0 10px 28px rgba(0,0,0,.18)'],
    ['--vsl-card-title-font-size', '16'],
  ],
  a11y: [
    'A pressable card is one `button` (or link) named by its title; without a title give it an `aria-label`.',
    'Its action covers the body: put controls in `right` or `footer`, not among the children.',
    '`headingLevel` makes the title a heading, so the card shows up in the page outline.',
  ],
}

export const ACCORDION: DocPage = {
  slug: 'accordion',
  title: 'Accordion',
  group: 'Surfaces',
  summary: 'Rows that open to show their content, one at a time or several at once.',
  module: 'accordion',
  imports: ['Accordion'],
  api: ['Accordion'],
  demos: [
    {
      title: 'One at a time',
      code: `<Accordion
  width={420}
  defaultValue={['sync']}
  items={[
    { value: 'sync', icon: 'sync', title: 'How often does it sync?', content: 'Every change is sent at once. Without a connection it waits and goes out when you are back online.' },
    { value: 'plan', icon: 'diamond', title: 'Can I change my plan?', sub: 'Billing', content: 'Yes, at any time. The new price starts with the next month.' },
    { value: 'export', icon: 'download', title: 'Export my data', sub: 'Coming soon', content: '', disabled: true },
  ]}
/>`,
    },
    {
      title: 'Several open, controlled',
      code: `function Demo() {
  const [open, setOpen] = useState(['a'])
  return (
    <Stack gap={12} width={420}>
      <Row gap={8}>
        <Button size="small" variant="tonal" onClick={() => setOpen(['a', 'b'])}>Open all</Button>
        <Button size="small" variant="text" onClick={() => setOpen([])}>Close all</Button>
      </Row>
      <Accordion
        multiple
        value={open}
        onChange={setOpen}
        items={[
          { value: 'a', title: 'Notifications', content: <Toggle title="Play a sound" defaultOn /> },
          { value: 'b', title: 'Storage', content: <Progress value={0.62} label="Storage used" /> },
        ]}
      />
    </Stack>
  )
}`,
    },
  ],
  tokens: [
    ['--vsl-accordion-gap', '8'],
    ['--vsl-accordion-radius', '18'],
    ['--vsl-accordion-bg / -bg-hover', 'var(--vsl-s2) / var(--vsl-s3)'],
    ['--vsl-accordion-title-font-size', '14'],
    ['--vsl-accordion-font-size', '13'],
  ],
  a11y: [
    'Each header is a `button` with `aria-expanded` inside a heading; set `headingLevel` to fit your page outline.',
    'Closed content stays mounted, so a form in it keeps its values, but it takes no focus and is not read.',
  ],
}

export const ALERT: DocPage = {
  slug: 'alert',
  title: 'Alert',
  group: 'Feedback',
  summary: 'A message that stands in the page, with a title, text, an action and a close button.',
  module: 'alert',
  imports: ['Alert'],
  api: ['Alert'],
  demos: [
    {
      title: 'Tones',
      text: 'For a single line use `Note`; for a message that comes and goes, `Toast`.',
      code: `<Stack gap={8} width={420}>
  <Alert title="A new version is ready">It installs the next time you restart.</Alert>
  <Alert tone="ok" title="Payment received" />
  <Alert tone="warn" title="Storage is almost full">Free up some space to keep syncing.</Alert>
  <Alert tone="crit" title="Could not save your changes">The server did not answer.</Alert>
</Stack>`,
    },
    {
      title: 'Action and close',
      code: `function Demo() {
  const [shown, setShown] = useState(true)
  return shown ? (
    <Alert
      width={420}
      tone="crit"
      title="Could not save your changes"
      action={{ label: 'Try again', onClick: () => setShown(false) }}
      onClose={() => setShown(false)}
    >
      The server did not answer.
    </Alert>
  ) : (
    <Button variant="tonal" onClick={() => setShown(true)}>Show the alert</Button>
  )
}`,
    },
  ],
  tokens: [
    ['--vsl-alert-bg', 'by tone'],
    ['--vsl-alert-radius', '20'],
    ['--vsl-alert-title-font-size', '14.5'],
    ['--vsl-alert-font-size', '13'],
  ],
  a11y: [
    '`crit` and `warn` are `role="alert"`, read at once when they appear; `ok` and `info` are `role="status"`.',
    'When closing it removes the element that had focus, move focus somewhere useful in `onClose`.',
  ],
}

export const AVATAR: DocPage = {
  slug: 'avatar',
  title: 'Avatar',
  group: 'Data display',
  summary: "A person's picture, or their initials, with an optional presence dot. AvatarGroup overlaps several.",
  module: 'avatar',
  imports: ['Avatar', 'AvatarGroup'],
  api: ['Avatar', 'AvatarGroup'],
  demos: [
    {
      title: 'Picture, initials, glyph',
      text: 'Without a picture, or when it fails to load, the initials of `name` show.',
      code: `function Demo() {
  ${PICTURE}
  return (
    <Row gap={12}>
      <Avatar name="Ada Lovelace" src={picture} />
      <Avatar name="Ada Lovelace" />
      <Avatar name="Grace Hopper" tone="tertiary" />
      <Avatar tone="neutral" />
      <Avatar name="Alan Turing" shape="square" />
    </Row>
  )
}`,
    },
    {
      title: 'Sizes and presence',
      code: `<Row gap={16}>
  <Avatar name="Ada Lovelace" size="small" status="online" />
  <Avatar name="Ada Lovelace" status="away" />
  <Avatar name="Ada Lovelace" size="large" status="busy" />
  <Avatar name="Ada Lovelace" size={72} status="offline" />
</Row>`,
    },
    {
      title: 'Group',
      text: '`max` counts the rest as “+3”; `total` counts people you did not load.',
      code: `<AvatarGroup max={3} total={12}>
  <Avatar name="Ada Lovelace" />
  <Avatar name="Grace Hopper" tone="tertiary" />
  <Avatar name="Alan Turing" tone="ok" />
  <Avatar name="Katherine Johnson" />
</AvatarGroup>`,
    },
  ],
  tokens: [
    ['--vsl-avatar-size', '40 (small 28, large 56)'],
    ['--vsl-avatar-radius', '50%'],
    ['--vsl-avatar-bg / -fg', 'by tone'],
    ['--vsl-avatar-ring', 'var(--vsl-bg)'],
    ['--vsl-avatar-overlap', '8'],
  ],
  a11y: [
    'An avatar with a `name` is an image with that name; the presence is read after it (`statusLabel` translates it).',
    'Next to the written name the avatar repeats it: pass `aria-hidden` to make it decorative.',
    'On a surface other than the page set `--vsl-avatar-ring` to its colour.',
  ],
}

export const LINK: DocPage = {
  slug: 'link',
  title: 'Link',
  group: 'Navigation',
  summary: 'A text link that takes its font from the text around it.',
  module: 'link',
  imports: ['Link'],
  api: ['Link'],
  demos: [
    {
      title: 'In text',
      code: `<Text>
  Read the <Link href="#/docs/getting-started">short guide</Link> or the{' '}
  <Link href="https://www.w3.org/WAI/ARIA/apg/" external>full one</Link>.
</Text>`,
    },
    {
      title: 'On its own',
      text: 'Where links stand apart from text, `underline="hover"` keeps them quiet. `tone="inherit"` takes the colour of the text.',
      code: `<Row gap={16}>
  <Link href="#/docs/theming" underline="hover">Theming</Link>
  <Link href="#/docs/customization" underline="hover">Customization</Link>
  <Link href="#/docs/native" underline="hover" tone="inherit">React Native</Link>
</Row>`,
    },
  ],
  tokens: [['--vsl-link-color', 'var(--vsl-primary)']],
  a11y: [
    'The underline is on by default: in running text a link needs more than its colour.',
    'An `external` link opens a new tab and says so to screen readers (`externalLabel` translates it).',
    'With a client-side router pass your own `onClick` that calls `event.preventDefault()`.',
  ],
}
