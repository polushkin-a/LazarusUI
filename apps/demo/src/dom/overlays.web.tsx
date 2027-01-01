// The overlay components' rows of the parity table, in React DOM. sections/overlaysNative.tsx is the React Native twin:
// the same specimens line for line (parity.test.ts checks).
import { type ReactNode, useState } from 'react'
import { createToaster } from '@unspoken/vessel-ui-core'
import {
  Button,
  Card,
  ContextMenu,
  Drawer,
  IconButton,
  MenuButton,
  Popover,
  ToastRegion,
  Toggle,
} from '@unspoken/vessel-ui'
import * as D from '../parity/data'
import { Row } from './Row.web'

const toaster = createToaster()

function Filters() {
  const [unread, setUnread] = useState(true)
  return (
    <Row col>
      <Toggle card label="Only unread" on={unread} onChange={setUnread} />
      <Toggle card label="With attachments" on={!unread} onChange={(on) => setUnread(!on)} />
    </Row>
  )
}
function Reminder({ close }: { close: () => void }) {
  const [on, setOn] = useState(true)
  return (
    <Row col>
      <Toggle label="Every day" on={on} onChange={setOn} />
      <Button size="small" onClick={close}>
        Done
      </Button>
    </Row>
  )
}

export const OVERLAYS: Record<string, () => ReactNode> = {
  popover: () => (
    <Row>
      <Popover title="Reminder" trigger={<Button variant="tonal">Remind me</Button>}>
        {(close) => <Reminder close={close} />}
      </Popover>
      <Popover side="top" align="center" trigger={<Button variant="outlined">What is this?</Button>}>
        A short explanation, next to the button that asked for it.
      </Popover>
    </Row>
  ),
  menubutton: () => (
    <Row>
      <MenuButton items={D.MENU} trigger={<IconButton icon="settings" title="Actions" tonal />} />
      <MenuButton items={D.MENU} align="end" trigger={<Button variant="outlined">Actions</Button>} />
    </Row>
  ),
  contextmenu: () => (
    <ContextMenu items={D.VIEW_MENU}>
      <Card title="Evening hills" sub="Right click, or press and hold" icon="image" onClick={() => {}} />
    </ContextMenu>
  ),
  drawer: function Dr() {
    const [open, setOpen] = useState(false)
    const [side, setSide] = useState<'start' | 'end' | 'bottom'>('end')
    const show = (s: 'start' | 'end' | 'bottom') => {
      setSide(s)
      setOpen(true)
    }
    const close = () => setOpen(false)
    return (
      <Row>
        <Button variant="tonal" onClick={() => show('start')}>
          Start
        </Button>
        <Button variant="tonal" onClick={() => show('end')}>
          End
        </Button>
        <Button variant="tonal" onClick={() => show('bottom')}>
          Bottom
        </Button>
        <Drawer open={open} side={side} onClose={close} title="Filters" footer={<Button onClick={close}>Apply</Button>}>
          <Filters />
        </Drawer>
      </Row>
    )
  },
  toastregion: () => (
    <Row>
      <Button variant="tonal" onClick={() => toaster.show({ tone: 'ok', title: 'Saved' })}>
        Saved
      </Button>
      <Button
        variant="tonal"
        onClick={() => toaster.show({ tone: 'crit', title: 'Could not sync', text: 'It stays until you close it.' })}
      >
        An error
      </Button>
      <ToastRegion toaster={toaster} placement="bottom" />
    </Row>
  ),
}
