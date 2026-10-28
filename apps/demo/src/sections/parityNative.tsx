// The React Native column of the parity table — every @lazarus-ui/native control, one specimen per ROWS key.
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
  CsvRecorder,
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
  VolumeFader,
  WaveProgress,
} from '@lazarus-ui/native'
import * as D from '../parity/data'

const Row = ({ children, col }: { children: ReactNode; col?: boolean }) => (
  <View
    style={{
      flexDirection: col ? 'column' : 'row',
      flexWrap: col ? 'nowrap' : 'wrap',
      gap: 12,
      alignItems: col ? 'stretch' : 'center',
    }}
  >
    {children}
  </View>
)

function Switchy() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return (
    <Row col>
      <Toggle title="Haptics" sub="Vibrate on tap" on={a} onToggle={() => setA(!a)} />
      <Toggle card title="Keep screen awake" sub="While the dashboard is open" on={b} onToggle={() => setB(!b)} />
      <Toggle title="Start with Windows" sub="Not wired yet" on={false} onToggle={() => {}} disabled />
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
      <IconButton icon="settings" />
      <IconButton icon="settings" tonal />
      <IconButton icon="mic_off" selected />
      <IconButton icon="settings" disabled />
      <Fab icon="add" />
    </Row>
  ),
  segmented: function Seg() {
    const [a, setA] = useState('dark')
    const [b, setB] = useState('list')
    const [c, setC] = useState('24h')
    return (
      <Row>
        <Segmented value={a} onChange={setA} options={D.SEG_THEME} />
        <Segmented size={36} value={b} onChange={setB} options={D.SEG_VIEW} />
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
    const [v, setV] = useState('telemetry')
    return (
      <View style={{ width: 300 }}>
        <ScrollableTabs value={v} onChange={setV} options={D.CATS} />
      </View>
    )
  },
  chip: function Ch() {
    const [on, setOn] = useState<string[]>(['gaming'])
    const tf = (v: string) => setOn((f) => (f.includes(v) ? f.filter((x) => x !== v) : [...f, v]))
    return (
      <Row>
        <Chip label="Gaming" selected={on.includes('gaming')} onClick={() => tf('gaming')} />
        <Chip label="System" count={9} selected={on.includes('system')} onClick={() => tf('system')} />
        <Chip label="Lyrics" icon="lyrics" selected={on.includes('lyrics')} onClick={() => tf('lyrics')} />
        <Chip label="Media" disabled />
      </Row>
    )
  },
  floatBar: function Fb() {
    const [v, setV] = useState('deck')
    return <FloatingTabBar value={v} onChange={setV} items={D.NAV} />
  },
  pageStrip: function Ps() {
    const [n, setN] = useState(3)
    const [p, setP] = useState(0)
    return (
      <Row>
        <PageStrip
          pages={n}
          page={p}
          onPage={setP}
          onAdd={() => {
            setN(n + 1)
            setP(n)
          }}
        />
        <PageStrip pages={3} page={0} hot={1} onPage={() => {}} />
      </Row>
    )
  },
  radio: function Ra() {
    const [a, setA] = useState('wifi')
    const [b, setB] = useState('main')
    return (
      <Row col>
        <RadioGroup items={D.RADIO} value={a} onChange={setA} />
        <RadioGroup cards items={D.RADIO_CARDS} value={b} onChange={setB} />
      </Row>
    )
  },
  breadcrumbs: () => (
    <Row col>
      <Breadcrumbs path={D.CRUMBS} onDeeper={() => {}} />
      <Breadcrumbs path={D.CRUMBS} collapse />
      <Breadcrumbs path={['Telemetry']} canBack={false} />
    </Row>
  ),
  textField: function Tf() {
    const [a, setA] = useState('Main rig')
    const [b, setB] = useState('250')
    const [c, setC] = useState('GG WP')
    return (
      <Row col>
        <TextField label="Device name" required helper="Shown on the phone" value={a} onChange={setA} />
        <TextField icon="schedule" suffix="ms" value={b} onChange={setB} />
        <TextField label="Text to type" maxLength={40} value={c} onChange={setC} />
        <TextField label="Port" value="80800" error="Port must be 1–65535" onChange={() => {}} />
        <TextField label="Disabled" value="Locked" disabled onChange={() => {}} />
      </Row>
    )
  },
  textArea: function Ta() {
    const [a, setA] = useState('gg wp, see you next round')
    return (
      <Row col>
        <TextArea label="Message" max={200} value={a} onChange={setA} />
        <TextArea value="" placeholder="Required" error="Can't be empty" onChange={() => {}} />
      </Row>
    )
  },
  secret: function Se() {
    const [a, setA] = useState(D.SECRET)
    const [b, setB] = useState('')
    return (
      <Row col>
        <SecretField label="Client secret" value={a} onChange={setA} helper="Stored on this PC only" />
        <SecretField label="Token" value={b} onChange={setB} />
      </Row>
    )
  },
  search: function Sb() {
    const [q, setQ] = useState('gpu')
    return <SearchBar value={q} matches={7} placeholder="Search sensors" onChange={setQ} />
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
    const [a, setA] = useState('cs2')
    const [b, setB] = useState('')
    return (
      <Row col>
        <Select value={a} placeholder="Pick an app" options={D.SELECT} onPick={setA} onBrowse={() => {}} />
        <Select value={b} placeholder="Pick an app" options={D.SELECT} onPick={setB} searchable error="Choose an app" />
        <Select
          value=""
          placeholder="Choose a channel first"
          options={[]}
          onPick={() => {}}
          disabled
          note="Depends on Server"
        />
      </Row>
    )
  },
  fieldText: function Ft() {
    const [v, setV] = useState('https://twitch.tv')
    return (
      <Row col>
        <FieldLabel label="URL" kind="isText" />
        <FieldText value={v} onChangeText={setV} />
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
    const tf = (v: string) => setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))
    return (
      <MultiSelect
        items={D.MULTI}
        selected={sel}
        onToggle={tf}
        onAll={() => setSel(sel.length === D.MULTI.length ? [] : D.MULTI.map((i) => i.value))}
        countLabel={`${sel.length} of ${D.MULTI.length}`}
      />
    )
  },
  note: () => (
    <Row col>
      <Note>Edits apply on the phone instantly.</Note>
      <Note tone="warn">Needs an extra Discord scope.</Note>
      <Note tone="ok">Connected to Spotify.</Note>
    </Row>
  ),
  iconGrid: function Ig() {
    const [v, setV] = useState('rocket_launch')
    return <IconGrid icons={D.ICONS} value={v} onPick={setV} disabledIcons={['videocam']} onUpload={() => {}} />
  },
  slider: function Sd() {
    const [a, setA] = useState(40)
    const [b, setB] = useState(250)
    const [c, setC] = useState(68)
    return (
      <Row col>
        <Slider min={0} max={100} value={a} display={`${a}%`} onChange={setA} />
        <Slider
          label="Polling interval"
          min={100}
          max={2000}
          step={50}
          value={b}
          display={`${b} ms`}
          onChange={setB}
          ticks={[0.25, 0.5, 0.75]}
          scale={['100', '1000', '2000']}
        />
        <Slider compact icon="grid_view" min={48} max={120} step={2} value={c} display={`${c} pt`} onChange={setC} />
        <Slider inline min={0} max={100} step={5} value={a} display={`${a}%`} onChange={setA} />
        <Slider min={0} max={100} value={30} display="30%" onChange={() => {}} disabled readout={false} />
      </Row>
    )
  },
  fader: function Fa() {
    const [a, setA] = useState(100)
    const [b, setB] = useState(175)
    return (
      <Row col>
        <VolumeFader name="Sasha" value={a} onChange={setA} />
        <VolumeFader name="Dmitri" value={b} onChange={setB} />
        <VolumeFader name="You" value={100} readOnly />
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
      <DropArea state="uploading" title="Installing discord.zip" progress={0.62} />
      <DropArea state="success" title="Discord installed" sub="12 tile types added" />
      <DropArea state="error" title="Not a plugin" sub="No manifest.json found" />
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
        Plugin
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
        title="Plugin updated"
        text="Discord 1.4 is ready."
        action={{ label: 'Open', onClick: () => {} }}
        progress={0.7}
      />
      <Toast level="crit" title="GPU hotspot 96°C" text="Over the 90°C limit." progress={0.4} />
      <Toast level="ok" title="Paired" text="Pixel 8 connected." auto />
    </Row>
  ),
  tooltip: () => (
    <Row>
      <Tooltip label="Rename page" shortcut="F2">
        <IconButton icon="edit" tonal />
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
  csv: () => (
    <Row col>
      <CsvRecorder />
      <CsvRecorder result={{ ok: true, title: 'Saved · 212 KB', detail: 'lazarus-2026-10-10-2141.csv' }} />
      <CsvRecorder result={{ ok: false, title: "Can't write the log", detail: 'D:\\Logs is read-only' }} />
      <CsvRecorder disabled />
    </Row>
  ),
  listRow: () => (
    <Row col>
      <ListRow icon="wifi" title="Main rig" sub="192.168.1.20" chevron />
      <ListRow icon="schedule" title="Polling" sub="How often sensors refresh" value="250 ms" />
      <ListRow icon="dark_mode" title="Theme" right={<Badge tone="pc">Dark</Badge>} />
      <ListRow icon="extension" title="Plugins" sub="Coming soon" disabled chevron />
    </Row>
  ),
  menu: () => <Menu items={D.MENU} />,
  dialog: () => <Dialog inline title="Remove this tile?" body="CPU temp leaves page 1. You can undo for 5 seconds." />,
  empty: () => (
    <EmptyState
      icon="extension_off"
      title="Discord is turned off"
      text="Turn it on in Plugins to add its tiles."
      action={{ label: 'Open Plugins', onClick: () => {} }}
    />
  ),
}
