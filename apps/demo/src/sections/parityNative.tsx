// The React Native column of the parity table — every @unspoken/vessel-ui-native control, one specimen per ROWS key.
// Mirrors dom/parity.web.tsx line for line (same specimens, props, initial state) — keep the two in step.
import { type ReactNode, useState } from 'react'
import { View } from 'react-native'
import {
  Badge,
  Breadcrumbs,
  Button,
  Check,
  Chip,
  ConnectedGroup,
  Dialog,
  DropArea,
  EmptyState,
  Fab,
  FieldLabel,
  FieldText,
  FloatingTabBar,
  IconButton,
  IconGrid,
  ListRow,
  Loader,
  Menu,
  MultiSelect,
  Note,
  PageStrip,
  PathField,
  Progress,
  RadioGroup,
  ScrollableTabs,
  SearchBar,
  SecretField,
  Segmented,
  Select,
  ShortcutRecorder,
  Skeleton,
  Slider,
  StatusDot,
  Stepper,
  Tabs,
  TextArea,
  TextField,
  Toast,
  Toggle,
  Tooltip,
  TreeSelect,
  Fader,
  WaveProgress,
  useVesselTheme,
} from '@unspoken/vessel-ui-native'
import * as D from '../parity/data'
import { BASICS } from './basicsNative'
import { OVERLAYS } from './overlaysNative'
import { PICKERS } from './pickersNative'
import { TABLES } from './tableNative'
import { Row } from './Row'

/** The colour of a volume: too loud, or off. */
const useLevel = () => {
  const t = useVesselTheme()
  return (v: number) => (v > 150 ? t.warn : v > 0 ? undefined : t.crit)
}

function Switchy() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return (
    <Row col>
      <Toggle label="Haptics" sub="Vibrate on tap" on={a} onChange={setA} />
      <Toggle card label="Keep screen awake" sub="While the app is open" on={b} onChange={setB} />
      <Toggle label="Start with Windows" sub="Not wired yet" on={false} onChange={() => {}} disabled />
    </Row>
  )
}

export const RN_SPECS: Record<string, () => ReactNode> = {
  button: () => (
    <Row>
      <Button icon="check">Save</Button>
      <Button variant="tonal" icon="tune">
        Filters
      </Button>
      <Button variant="outlined">Cancel</Button>
      <Button variant="text">Learn more</Button>
      <Button variant="danger" icon="delete">
        Remove
      </Button>
      <Button loading>Saving</Button>
      <Button disabled>Save</Button>
      <Button size="medium" variant="tonal" icon="tune">
        Medium
      </Button>
      <Button size="small" variant="tonal" icon="add">
        Small
      </Button>
    </Row>
  ),
  iconButton: () => (
    <Row>
      <IconButton title="Settings" icon="settings" />
      <IconButton title="Settings" icon="settings" tonal />
      <IconButton title="Mute" icon="mic_off" selected />
      <IconButton title="Settings" icon="settings" disabled />
      <Fab title="Add" icon="add" iconSize={30} />
    </Row>
  ),
  segmented: function Seg() {
    const [a, setA] = useState('dark')
    const [b, setB] = useState('list')
    const [c, setC] = useState('24h')
    return (
      <Row>
        <Segmented value={a} onChange={setA} options={D.SEG_THEME} />
        <Segmented value={b} onChange={setB} options={D.SEG_VIEW} />
        <Segmented value={c} onChange={setC} options={D.SEG_CLOCK} />
        <Segmented value="12h" onChange={() => {}} options={D.SEG_CLOCK.slice(0, 2)} disabled />
      </Row>
    )
  },
  connected: function Con() {
    const [v, setV] = useState('5s')
    return <ConnectedGroup value={v} onChange={setV} options={D.GROUP} />
  },
  tabs: function Tb() {
    const [v, setV] = useState('home')
    return <Tabs value={v} onChange={setV} options={D.TABS} />
  },
  scrollTabs: function St() {
    const [v, setV] = useState('overview')
    return (
      <View style={{ width: 300 }}>
        <ScrollableTabs value={v} onChange={setV} options={D.CATS} />
      </View>
    )
  },
  chip: function Ch() {
    const [on, setOn] = useState<string[]>(['work'])
    const tf = (v: string) => setOn((f) => (f.includes(v) ? f.filter((x) => x !== v) : [...f, v]))
    return (
      <Row>
        <Chip label="Work" selected={on.includes('work')} onClick={() => tf('work')} />
        <Chip label="System" count={9} selected={on.includes('system')} onClick={() => tf('system')} />
        <Chip label="Starred" icon="star" selected={on.includes('starred')} onClick={() => tf('starred')} />
        <Chip label="Media" disabled />
      </Row>
    )
  },
  floatBar: function Fb() {
    const [v, setV] = useState('home')
    return <FloatingTabBar value={v} onChange={setV} options={D.NAV} />
  },
  pageStrip: function Ps() {
    const [n, setN] = useState(3)
    const [p, setP] = useState(0)
    return (
      <Row>
        <PageStrip
          count={n}
          page={p}
          onPageChange={setP}
          onAdd={() => {
            setN(n + 1)
            setP(n)
          }}
        />
        <PageStrip count={3} page={0} hot={1} onPageChange={() => {}} />
      </Row>
    )
  },
  radio: function Ra() {
    const [a, setA] = useState('wifi')
    const [b, setB] = useState('main')
    return (
      <Row col>
        <RadioGroup options={D.RADIO} value={a} onChange={setA} />
        <RadioGroup cards options={D.RADIO_CARDS} value={b} onChange={setB} />
      </Row>
    )
  },
  breadcrumbs: () => (
    <Row col>
      <Breadcrumbs path={D.CRUMBS} onBack={() => {}} onNavigate={() => {}} />
      <Breadcrumbs path={D.CRUMBS} collapse separator="›" onBack={() => {}} onNavigate={() => {}} />
      <Breadcrumbs path={['Projects']} canBack={false} onBack={() => {}} />
    </Row>
  ),
  textField: function Tf() {
    const [a, setA] = useState('Office desktop')
    const [b, setB] = useState('250')
    const [c, setC] = useState('On my way')
    return (
      <Row col>
        <TextField label="Device name" required helper="Shown to your other devices" value={a} onChange={setA} />
        <TextField aria-label="Delay" icon="schedule" suffix="ms" value={b} onChange={setB} />
        <TextField label="Text to type" maxLength={40} value={c} onChange={setC} />
        <TextField label="Port" value="80800" error="Port must be 1–65535" onChange={() => {}} />
        <TextField label="Disabled" value="Locked" disabled onChange={() => {}} />
      </Row>
    )
  },
  textArea: function Ta() {
    const [a, setA] = useState('Thanks, see you tomorrow')
    return (
      <Row col>
        <TextArea label="Message" maxLength={200} value={a} onChange={setA} />
        <TextArea aria-label="Reply" value="" placeholder="Required" error="Can't be empty" onChange={() => {}} />
      </Row>
    )
  },
  secret: function Se() {
    const [a, setA] = useState(D.SECRET)
    const [b, setB] = useState('')
    return (
      <Row col>
        <SecretField label="Client secret" value={a} onChange={setA} helper="Stored on this device only" />
        <SecretField label="Token" value={b} onChange={setB} visibleChars={2} />
      </Row>
    )
  },
  search: function Sb() {
    const [q, setQ] = useState('report')
    return <SearchBar value={q} matches={7} placeholder="Search files" onChange={setQ} />
  },
  stepper: function Sp() {
    const [a, setA] = useState(85)
    const [b, setB] = useState(0)
    return (
      <Row>
        <Stepper value={a} min={60} max={100} suffix="°C" onChange={setA} />
        <Stepper value={b} min={0} max={10} onChange={setB} />
        <Stepper value={5} disabled onChange={() => {}} />
      </Row>
    )
  },
  select: function Sl() {
    const [a, setA] = useState('site')
    const [b, setB] = useState('')
    return (
      <Row col>
        <Select value={a} placeholder="Pick a project" options={D.SELECT} onChange={setA} onBrowse={() => {}} />
        <Select
          value={b}
          placeholder="Pick a project"
          options={D.SELECT}
          onChange={setB}
          searchable
          error="Choose a project"
        />
        <Select
          value=""
          placeholder="Choose a folder first"
          options={[]}
          onChange={() => {}}
          disabled
          helper="Depends on Project"
        />
      </Row>
    )
  },
  fieldText: function Ft() {
    const [v, setV] = useState('https://example.com')
    return (
      <Row col>
        <FieldLabel label="URL" kind="isText" />
        <FieldText aria-label="Address" value={v} onChangeText={setV} />
      </Row>
    )
  },
  toggle: () => <Switchy />,
  check: () => (
    <Row>
      <Check on={false} />
      <Check on />
      <Check on={false} mixed />
      <Check on={false} required />
    </Row>
  ),
  multi: function Mu() {
    const [sel, setSel] = useState<string[]>(['d1'])
    return (
      <MultiSelect options={D.MULTI} value={sel} onChange={setSel} labels={{ count: (on, of) => `${on} of ${of}` }} />
    )
  },
  note: () => (
    <Row col>
      <Note>Edits sync to every device instantly.</Note>
      <Note tone="warn">Needs an extra permission.</Note>
      <Note tone="ok">Connected to the service.</Note>
    </Row>
  ),
  iconGrid: function Ig() {
    const [v, setV] = useState('rocket_launch')
    return <IconGrid icons={D.ICONS} value={v} onChange={setV} disabledIcons={['videocam']} onUpload={() => {}} />
  },
  slider: function Sd() {
    const [a, setA] = useState(40)
    const [b, setB] = useState(250)
    const [c, setC] = useState(68)
    return (
      <Row col>
        <Slider aria-label="Volume" min={0} max={100} value={a} display={`${a}%`} onChange={setA} />
        <Slider
          label="Refresh interval"
          min={100}
          max={2000}
          step={50}
          value={b}
          display={`${b} ms`}
          onChange={setB}
          marks={[
            { value: 100, label: '100' },
            575,
            { value: 1050, label: '1050' },
            1525,
            { value: 2000, label: '2000' },
          ]}
        />
        <Slider label="Exposure" min={-50} max={50} origin={0} defaultValue={20} marks={D.EXPOSURE} />
        <Slider aria-label="Delay" max={10_000} spacing="even" defaultValue={700} marks={D.DELAY} />
        <Slider
          aria-label="Row height"
          compact
          icon="grid_view"
          min={48}
          max={120}
          step={2}
          value={c}
          display={`${c} pt`}
          onChange={setC}
        />
        <Slider aria-label="Volume" inline min={0} max={100} step={5} value={a} display={`${a}%`} onChange={setA} />
        <Slider
          aria-label="Locked"
          min={0}
          max={100}
          value={30}
          display="30%"
          onChange={() => {}}
          disabled
          readout={false}
        />
      </Row>
    )
  },
  fader: function Fa() {
    const [a, setA] = useState(100)
    const [b, setB] = useState(175)
    const level = useLevel()
    return (
      <Row col>
        <Fader {...D.VOLUME} color={level} label="Sasha" value={a} onChange={setA} />
        <Fader {...D.VOLUME} color={level} label="Dmitri" value={b} onChange={setB} />
        <Fader {...D.VOLUME} color={level} label="You" value={100} readOnly />
      </Row>
    )
  },
  tree: () => <TreeSelect sections={D.TREE} />,
  path: () => (
    <Row col>
      <PathField value="D:\Videos\Clips" onBrowse={() => {}} />
      <PathField value="" onBrowse={() => {}} />
      <PathField value="" dragOver onBrowse={() => {}} />
      <PathField value="C:\Nope" error="Folder not found" onBrowse={() => {}} />
    </Row>
  ),
  drop: () => (
    <Row col>
      <DropArea />
      <DropArea state="over" />
      <DropArea state="uploading" title="Uploading photos.zip" progress={0.62} />
      <DropArea state="success" title="photos.zip uploaded" sub="128 files added" />
      <DropArea state="error" title="Unsupported file" sub="Only .zip archives are accepted" />
      <DropArea state="disabled" />
    </Row>
  ),
  shortcut: function Sc() {
    const [a, setA] = useState<string[]>([])
    const [b, setB] = useState<string[]>(['Ctrl', 'Shift', 'M'])
    return (
      <Row col>
        <ShortcutRecorder combo={a} onChange={setA} />
        <ShortcutRecorder combo={b} onChange={setB} />
        <ShortcutRecorder combo={['Alt', 'TAB']} conflict="Alt + Tab is reserved by Windows" onChange={() => {}} />
        <ShortcutRecorder combo={[]} disabled onChange={() => {}} />
      </Row>
    )
  },
  badge: () => (
    <Row>
      <Badge tone="pc" icon="extension">
        Beta
      </Badge>
      <Badge tone="ok" icon="check">
        Working
      </Badge>
      <Badge tone="warn" icon="construction">
        Not wired yet
      </Badge>
      <Badge tone="crit">Error</Badge>
      <Badge tone="alert" compact mono>
        3
      </Badge>
      <Badge tone="primary" compact mono>
        v1.2
      </Badge>
      <StatusDot>Connected</StatusDot>
      <StatusDot tone="warn">Slow</StatusDot>
      <StatusDot tone="crit">Lost</StatusDot>
    </Row>
  ),
  toast: () => (
    <Row col>
      <Toast
        title="Update installed"
        text="Version 1.4 is ready."
        action={{ label: 'Open', onClick: () => {} }}
        progress={0.7}
      />
      <Toast tone="crit" title="Storage almost full" text="96 of 100 GB used." progress={0.4} />
      <Toast tone="ok" title="Paired" text="Headphones connected." auto />
    </Row>
  ),
  tooltip: () => (
    <Row>
      <Tooltip label="Rename page" shortcut="F2">
        <IconButton title="Rename page" icon="edit" tonal />
      </Tooltip>
    </Row>
  ),
  progress: () => (
    <Row col>
      <Progress value={0.62} />
      <Progress />
      <Skeleton width="70%" />
      <WaveProgress />
      <Row>
        <Loader />
        <Loader container />
      </Row>
    </Row>
  ),
  listRow: () => (
    <Row col>
      <ListRow icon="wifi" title="Office desktop" sub="192.168.1.20" chevron />
      <ListRow icon="schedule" title="Refresh" sub="How often data reloads" value="250 ms" />
      <ListRow icon="dark_mode" title="Theme" right={<Badge tone="pc">Dark</Badge>} />
      <ListRow icon="extension" title="Extensions" sub="Coming soon" disabled chevron />
    </Row>
  ),
  menu: () => (
    <Row>
      <Menu items={D.MENU} />
      <Menu items={D.VIEW_MENU} />
    </Row>
  ),
  dialog: () => (
    <Dialog
      open
      inline
      icon="delete"
      tone="crit"
      confirmLabel="Remove"
      title="Remove this tile?"
      text="Storage leaves page 1. You can undo for 5 seconds."
    />
  ),
  empty: () => (
    <EmptyState
      icon="extension_off"
      title="Sync is turned off"
      text="Turn it on in Settings to see your files here."
      action={{ label: 'Open Settings', onClick: () => {} }}
    />
  ),
  ...BASICS,
  ...OVERLAYS,
  ...PICKERS,
  ...TABLES,
}
