import type { DocPage } from './types'

export const POPOVER: DocPage = {
  slug: 'popover',
  title: 'Popover',
  group: 'Surfaces',
  summary: 'A card that opens next to its trigger, for a small form, a filter or details.',
  imports: ['Popover'],
  api: ['Popover'],
  demos: [
    {
      title: 'A small form',
      text: 'The content can be a function: it gets `close`, for a button that closes the popover.',
      code: `<Popover title="Rename" trigger={<Button variant="tonal" icon="edit">Rename</Button>}>
  {(close) => (
    <Stack gap={12} width={240}>
      <TextField label="Name" defaultValue="Summer plans" />
      <Button size="small" onClick={close}>Save</Button>
    </Stack>
  )}
</Popover>`,
    },
    {
      title: 'Side and alignment',
      text: '`side` is a wish: the popover flips when there is more room on the other side.',
      code: `<Row gap={12} wrap>
  <Popover trigger={<Button variant="outlined">Bottom, start</Button>}>Lines up with the start of the button.</Popover>
  <Popover align="center" trigger={<Button variant="outlined">Bottom, centre</Button>}>In the middle of the button.</Popover>
  <Popover side="top" align="end" trigger={<Button variant="outlined">Top, end</Button>}>Lines up with the end of the button.</Popover>
</Row>`,
    },
  ],
  tokens: [
    ['--vsl-popover-padding', '16'],
    ['--vsl-popover-radius', '20'],
    ['--vsl-popover-max-width', '360'],
    ['--vsl-popover-bg', 'var(--vsl-s1)'],
    ['--vsl-popover-shadow', '0 14px 36px rgba(0,0,0,.28)'],
    ['--vsl-z-popover', '1000'],
  ],
  a11y: [
    'A non-modal `dialog` named by its `title`, or else by the trigger. Focus moves to the first control in it, or to the one with `data-autofocus`.',
    'Esc closes it and focus returns to the trigger; a press outside and tabbing out close it too.',
    'The trigger says that it opens something, and whether it is open (`aria-haspopup`, `aria-expanded`).',
  ],
}

export const MENU_BUTTON: DocPage = {
  slug: 'menu-button',
  title: 'MenuButton',
  group: 'Surfaces',
  summary: 'A button that opens a Menu next to it.',
  imports: ['MenuButton'],
  api: ['MenuButton'],
  demos: [
    {
      title: 'Any button can be the trigger',
      code: `function Demo() {
  const [last, setLast] = useState('nothing yet')
  const items = [
    { icon: 'edit', label: 'Rename', shortcut: 'F2', onClick: () => setLast('Rename') },
    { icon: 'content_copy', label: 'Duplicate', onClick: () => setLast('Duplicate') },
    { divider: true },
    { icon: 'delete', label: 'Delete', danger: true, onClick: () => setLast('Delete') },
  ]
  return (
    <Row gap={12}>
      <MenuButton items={items} trigger={<IconButton icon="settings" title="Actions" tonal />} />
      <MenuButton items={items} trigger={<Button variant="outlined" iconEnd="expand_more">Actions</Button>} />
      <Text>Picked: {last}</Text>
    </Row>
  )
}`,
    },
  ],
  tokens: [['--vsl-z-popover', '1000']],
  a11y: [
    'Enter, Space and ↓ open the menu on its first item, ↑ on the last. Esc and picking an item return focus to the button; Tab closes the menu and goes on.',
    'Inside, the keys are those of `Menu`: ↑ ↓, Home, End, and typing a letter.',
  ],
}

export const CONTEXT_MENU: DocPage = {
  slug: 'context-menu',
  title: 'ContextMenu',
  group: 'Surfaces',
  summary: 'An area with a Menu that a right click or a long press opens.',
  imports: ['ContextMenu'],
  api: ['ContextMenu'],
  demos: [
    {
      title: 'Right click the card, or hold it',
      code: `function Demo() {
  const [last, setLast] = useState('nothing yet')
  const items = [
    { icon: 'edit', label: 'Rename', onClick: () => setLast('Rename') },
    { icon: 'folder', label: 'Move to', items: [
      { label: 'Archive', onClick: () => setLast('Archive') },
      { label: 'Trash', onClick: () => setLast('Trash') },
    ] },
    { divider: true },
    { icon: 'delete', label: 'Delete', danger: true, onClick: () => setLast('Delete') },
  ]
  return (
    <ContextMenu items={items} width={320}>
      <Card title="Evening hills" sub={'Picked: ' + last} icon="image" onClick={() => setLast('the card')} />
    </ContextMenu>
  )
}`,
    },
  ],
  a11y: [
    'The menu key and Shift+F10 open it where the focus is: it needs something in the area that takes the focus. Esc and picking an item return the focus there.',
    'Many people never find such a menu. Offer what is in it elsewhere too, in a `MenuButton` for one.',
    'Inside, the keys are those of `Menu`. `labels` or the `VesselProvider` name it.',
  ],
}

export const DRAWER: DocPage = {
  slug: 'drawer',
  title: 'Drawer',
  group: 'Surfaces',
  summary: 'A modal panel that slides in from an edge: a menu, filters, details. From the bottom it is a sheet.',
  imports: ['Drawer'],
  api: ['Drawer'],
  demos: [
    {
      title: 'From each edge',
      code: `function Demo() {
  const [side, setSide] = useState(null)
  const [last, setLast] = useState('end')
  const show = (s) => { setLast(s); setSide(s) }
  const close = () => setSide(null)
  return (
    <Row gap={12} wrap>
      <Button variant="tonal" onClick={() => show('start')}>Start</Button>
      <Button variant="tonal" onClick={() => show('end')}>End</Button>
      <Button variant="tonal" onClick={() => show('bottom')}>Bottom</Button>
      <Drawer
        open={side !== null}
        side={last}
        onClose={close}
        title="Filters"
        footer={
          <>
            <Button variant="text" onClick={close}>Cancel</Button>
            <Button onClick={close}>Apply</Button>
          </>
        }
      >
        <Stack gap={8}>
          <Toggle card label="Only unread" defaultOn />
          <Toggle card label="With attachments" />
        </Stack>
      </Drawer>
    </Row>
  )
}`,
    },
  ],
  tokens: [
    ['--vsl-drawer-size', '360 (sheet: by its content)'],
    ['--vsl-drawer-radius', '28'],
    ['--vsl-drawer-padding', '20'],
    ['--vsl-drawer-bg', 'var(--vsl-s1)'],
    ['--vsl-drawer-shadow', '0 18px 44px rgba(0,0,0,.3)'],
    ['--vsl-z-dialog', '1200'],
  ],
  a11y: [
    'A native modal `<dialog>` named by its `title`: the page behind it takes no focus and does not scroll.',
    'Esc and a press on the scrim call `onClose`; focus returns to where it was. Focus starts on ✕, or on the element with `data-autofocus`.',
  ],
}

export const TOAST_REGION: DocPage = {
  slug: 'toast-region',
  title: 'ToastRegion',
  group: 'Feedback',
  summary: 'Shows the toasts of a queue in a corner of the window. Add one from anywhere in the code.',
  imports: ['ToastRegion'],
  api: ['ToastRegion'],
  demos: [
    {
      title: 'A queue and its region',
      text: 'Make the queue once with `createToaster` (from `@unspoken/vessel-ui` or `@unspoken/vessel-ui-core`), outside your components, and put one `ToastRegion` near the root. At most `max` toasts show at a time (3 by default), the rest wait.',
      code: `const toaster = createToaster()

function Demo() {
  return (
    <Row gap={12} wrap>
      <Button variant="tonal" onClick={() => toaster.show({ tone: 'ok', title: 'Saved' })}>Saved</Button>
      <Button
        variant="tonal"
        onClick={() => toaster.show({ title: 'Message deleted', action: { label: 'Undo', onClick: () => toaster.show('Restored') } })}
      >
        With an action
      </Button>
      <Button variant="tonal" onClick={() => toaster.show({ tone: 'crit', title: 'Could not sync', text: 'It stays until you close it.' })}>
        An error
      </Button>
      <ToastRegion toaster={toaster} />
    </Row>
  )
}`,
    },
    {
      title: 'Replace a toast in place',
      text: 'Show another toast with the same `id`: the first one turns into it. `duration: null` keeps a toast until it is closed or replaced.',
      code: `const uploads = createToaster()

function Demo() {
  const upload = () => {
    uploads.show({ id: 'upload', title: 'Uploading…', duration: null })
    setTimeout(() => uploads.show({ id: 'upload', tone: 'ok', title: 'Uploaded' }), 1500)
  }
  return (
    <>
      <Button variant="tonal" onClick={upload}>Upload</Button>
      <ToastRegion toaster={uploads} placement="bottom-start" />
    </>
  )
}`,
    },
  ],
  tokens: [
    ['--vsl-toast-region-inset', '16'],
    ['--vsl-toast-region-gap', '10'],
    ['--vsl-z-toast', '1300'],
  ],
  a11y: [
    'Each message is announced from a live region that is on the page from the start: `crit` and `warn` at once, the rest politely.',
    'F8 moves focus to the toasts and back (`hotkey` changes the key). A toast with the pointer or focus on it does not close itself.',
    'While a `Dialog` or `Drawer` is open the toasts stand in it, so they can be read and pressed.',
    '`crit` toasts stay until they are closed. Give a toast with a long text a longer `duration`.',
  ],
}
