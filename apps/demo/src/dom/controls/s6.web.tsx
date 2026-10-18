import { useState } from 'react'
import { Sec, Lane, Col } from './kit.web'
import { ListRow, Menu, Dialog, EmptyState, Toggle } from '@lazarus-ui/web'

// Gallery sections 25–28: list row, menu, dialog, empty state.
export function S6() {
  const [hap, setHap] = useState(true)
  return (
    <>
      <Sec
        n="25"
        title="List row"
        desc="Settings rows: an icon chip, title/sub and a trailing chevron, toggle or value."
      >
        <Lane>
          <Col cap="navigates" w={320}>
            <ListRow icon="dark_mode" title="Palette" sub="Palenight" chevron onClick={() => {}} />
          </Col>
          <Col cap="with value" w={320}>
            <ListRow icon="grid_view" title="Cell size" sub="5 × 10 on this phone" value="68 pt" />
          </Col>
          <Col cap="with toggle" w={320}>
            <ListRow
              icon="vibration"
              title="Haptics"
              sub="On tap and long-press"
              right={<Toggle title="" on={hap} onToggle={() => setHap((v) => !v)} />}
            />
          </Col>
          <Col cap="disabled" w={320}>
            <ListRow icon="power_settings_new" title="Launch at startup" sub="Not wired yet" chevron disabled />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="26"
        title="Menu"
        desc="Context menu on a tile (right-click on PC): icon + label + shortcut, danger rows, dividers."
      >
        <Col cap="context menu">
          <Menu
            items={[
              { icon: 'tune', label: 'Edit settings', shortcut: 'Enter' },
              { icon: 'content_copy', label: 'Duplicate', shortcut: 'Ctrl D' },
              { icon: 'arrow_forward', label: 'Move to page 2' },
              { divider: true, label: '' },
              { icon: 'delete', label: 'Remove', shortcut: 'Del', danger: true },
            ]}
          />
        </Col>
      </Sec>

      <Sec
        n="27"
        title="Dialog"
        desc="Confirm destructive actions. r28 card on the scrim, icon chip, title, body, Cancel / confirm."
      >
        <Col cap="confirm" w={420}>
          <Dialog
            inline
            icon="delete"
            tone="crit"
            title="Remove Spotify?"
            body="Its 3 tiles are removed from every page. Credentials are deleted."
            confirmLabel="Remove"
          />
        </Col>
      </Sec>

      <Sec n="28" title="Empty state" desc="Icon, title, one line and an action.">
        <Col cap="plugin off" w={300}>
          <EmptyState
            icon="extension_off"
            title="Discord is turned off"
            text="Turn it on in Plugins to add its tiles."
            action={{ label: 'Open Plugins', onClick: () => {} }}
          />
        </Col>
      </Sec>
    </>
  )
}
