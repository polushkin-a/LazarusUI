import { useState } from 'react'
import { Sec, Lane, Col, SubLabel } from './kit.web'
import {
  Button,
  IconButton,
  Fab,
  Segmented,
  ConnectedGroup,
  Tabs,
  ScrollableTabs,
  Chip,
  FloatingTabBar,
} from '@lazarus-ui/web'

// Gallery sections 01–03: buttons, button groups, tabs & chips.
export function S1() {
  const [seg, setSeg] = useState('dark')
  const [view, setView] = useState('list')
  const [clock, setClock] = useState('24h')
  const [grp, setGrp] = useState('5s')
  const [tab, setTab] = useState('home')
  const [cat, setCat] = useState('telemetry')
  const [filters, setFilters] = useState<string[]>(['gaming'])
  const [nav, setNav] = useState('deck')
  const tf = (v: string) => setFilters((f) => (f.includes(v) ? f.filter((x) => x !== v) : [...f, v]))
  return (
    <>
      <Sec
        n="01"
        title="Buttons"
        desc="Filled for the main action, tonal secondary, outlined/text low emphasis, danger destructive. h48·r24 default, medium h40·r20, small h32·r16. Press squishes on a spring."
      >
        <Lane $end>
          <Col cap="filled">
            <Button icon="check">Save</Button>
          </Col>
          <Col cap="tonal">
            <Button variant="tonal" icon="tune">
              Filters
            </Button>
          </Col>
          <Col cap="outlined">
            <Button variant="outlined">Cancel</Button>
          </Col>
          <Col cap="text">
            <Button variant="text">Learn more</Button>
          </Col>
          <Col cap="danger">
            <Button variant="danger" icon="delete">
              Remove
            </Button>
          </Col>
          <Col cap="loading">
            <Button loading>Saving</Button>
          </Col>
          <Col cap="disabled">
            <Button disabled>Save</Button>
          </Col>
        </Lane>
        <SubLabel>Sizes · icon buttons · FAB</SubLabel>
        <Lane $end>
          <Col cap="default 48">
            <Button>Default</Button>
          </Col>
          <Col cap="medium 40">
            <Button size="medium" variant="tonal" icon="tune">
              Filters
            </Button>
          </Col>
          <Col cap="small 32">
            <Button size="small" variant="tonal" icon="add">
              Add
            </Button>
          </Col>
          <Col cap="plain">
            <IconButton icon="settings" />
          </Col>
          <Col cap="tonal">
            <IconButton icon="settings" tonal />
          </Col>
          <Col cap="selected">
            <IconButton icon="mic_off" selected />
          </Col>
          <Col cap="disabled">
            <IconButton icon="settings" disabled />
          </Col>
          <Col cap="FAB 56">
            <Fab icon="add" />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="02"
        title="Button group"
        desc="Segmented control on a --s2 track; the connected group's selected member grows, turns --primary, rounds fully and shows a check."
      >
        <Lane $end>
          <Col cap="text · selected">
            <Segmented
              value={seg}
              onChange={setSeg}
              options={[
                { value: 'system', label: 'System' },
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
              ]}
            />
          </Col>
          <Col cap="icon only · 36">
            <Segmented
              size={36}
              value={view}
              onChange={setView}
              options={[
                { value: 'list', icon: 'dvr' },
                { value: 'grid', icon: 'grid_view' },
              ]}
            />
          </Col>
          <Col cap="disabled option">
            <Segmented
              value={clock}
              onChange={setClock}
              options={[
                { value: '12h', label: '12h' },
                { value: '24h', label: '24h' },
                { value: 'auto', label: 'Auto', disabled: true },
              ]}
            />
          </Col>
        </Lane>
        <SubLabel>Connected group · selection morphs</SubLabel>
        <Col cap="live · click" w={420}>
          <ConnectedGroup
            value={grp}
            onChange={setGrp}
            options={[
              { value: '1s', label: '1s' },
              { value: '5s', label: '5s' },
              { value: '60s', label: '60s' },
              { value: '5min', label: '5 min' },
            ]}
          />
        </Col>
      </Sec>

      <Sec
        n="03"
        title="Tabs & chips"
        desc="App tabs on a pill track (selected lifts to --s1, optional badge). Scrollable category tabs scroll sideways with the wheel + fade arrows; an off plugin shows a power icon. Filter chips fill --pc when on."
      >
        <Lane>
          <Col cap="app tabs · badge · disabled">
            <Tabs
              value={tab}
              onChange={setTab}
              options={[
                { value: 'home', label: 'Home' },
                { value: 'tel', label: 'Telemetry' },
                { value: 'plug', label: 'Plugins', badge: 3 },
                { value: 'set', label: 'Settings', disabled: true },
              ]}
            />
          </Col>
        </Lane>
        <SubLabel>Scrollable category tabs</SubLabel>
        <Col cap="wheel + arrows · selected --pc · plugin-off icon" w={380}>
          <ScrollableTabs
            value={cat}
            onChange={setCat}
            options={[
              { value: 'telemetry', label: 'Telemetry' },
              { value: 'actions', label: 'Actions' },
              { value: 'discord', label: 'Discord' },
              { value: 'spotify', label: 'Spotify', off: true },
              { value: 'clock', label: 'Clock' },
              { value: 'obs', label: 'OBS Studio' },
            ]}
          />
        </Col>
        <SubLabel>Filter chips</SubLabel>
        <Lane>
          <Col cap="selected">
            <Chip label="Gaming" selected={filters.includes('gaming')} onClick={() => tf('gaming')} />
          </Col>
          <Col cap="with count">
            <Chip label="System" count={9} selected={filters.includes('system')} onClick={() => tf('system')} />
          </Col>
          <Col cap="with icon">
            <Chip label="Lyrics" icon="lyrics" selected={filters.includes('lyrics')} onClick={() => tf('lyrics')} />
          </Col>
          <Col cap="disabled">
            <Chip label="Media" disabled />
          </Col>
        </Lane>
        <SubLabel>Floating tab bar · selected expands</SubLabel>
        <Col cap="phone nav · live">
          <FloatingTabBar
            value={nav}
            onChange={setNav}
            items={[
              { value: 'deck', label: 'Deck', icon: 'widgets' },
              { value: 'tel', label: 'Telemetry', icon: 'monitoring' },
              { value: 'plug', label: 'Plugins', icon: 'extension' },
              { value: 'set', label: 'Settings', icon: 'settings' },
            ]}
          />
        </Col>
      </Sec>
    </>
  )
}
