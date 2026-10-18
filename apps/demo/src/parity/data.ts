// Shared specimen data for the React DOM ↔ React Native parity table: both columns render the same component
// with these exact props, so any visual difference is the renderer's, not the demo's.
import type { MenuEntry, MultiItem, SelectOption, TreeSection } from '@lazarus-ui/native'

/** Table rows: key → component name + what the specimens show. Both spec files implement every key. */
export const ROWS: { key: string; name: string; cap: string }[] = [
  { key: 'button', name: 'Button', cap: 'filled · tonal · outlined · text · danger · loading · disabled · sizes' },
  { key: 'iconButton', name: 'IconButton · Fab', cap: 'plain · tonal · selected · disabled · FAB 56' },
  { key: 'segmented', name: 'Segmented', cap: 'text · icon-only 36 · disabled option' },
  { key: 'connected', name: 'ConnectedGroup', cap: 'selected member grows + checks' },
  { key: 'tabs', name: 'Tabs', cap: 'badge · disabled' },
  { key: 'scrollTabs', name: 'ScrollableTabs', cap: 'scrolls sideways · arrows · plugin-off icon' },
  { key: 'chip', name: 'Chip', cap: 'selected · count · icon · disabled' },
  { key: 'floatBar', name: 'FloatingTabBar', cap: 'selected expands with its label' },
  { key: 'radio', name: 'RadioGroup', cap: 'list · cards' },
  { key: 'breadcrumbs', name: 'Breadcrumbs', cap: 'full · collapsed · at root' },
  { key: 'textField', name: 'TextField', cap: 'label + helper · icon + suffix · counter · error · disabled' },
  { key: 'textArea', name: 'TextArea', cap: 'counter while focused · error' },
  { key: 'secret', name: 'SecretField', cap: 'set (Edit / Remove) · editing with reveal' },
  { key: 'search', name: 'SearchBar', cap: 'match count + clear while typing' },
  { key: 'stepper', name: 'Stepper', cap: 'tap the value to type · limits dim · disabled' },
  { key: 'select', name: 'Select', cap: 'groups · icons · hints · disabled row · error · Browse' },
  { key: 'fieldText', name: 'FieldLabel · FieldText', cap: 'label + kind tag · text pill' },
  { key: 'toggle', name: 'Toggle · Switch', cap: 'row · card · disabled · bare switch' },
  { key: 'check', name: 'Check', cap: 'off · on · mixed · required' },
  { key: 'multi', name: 'MultiSelect', cap: 'select all (tri-state) · in use' },
  { key: 'note', name: 'Note', cap: 'info · warn · ok' },
  { key: 'iconGrid', name: 'IconGrid', cap: 'selected · disabled · upload cell' },
  { key: 'slider', name: 'Slider', cap: 'readout · labelled + ticks + scale · compact (Cell size)' },
  { key: 'fader', name: 'VolumeFader', cap: 'drag · warn > 150 · read-only' },
  { key: 'tree', name: 'TreeSelect', cap: 'tri-state sections · warning row' },
  { key: 'path', name: 'PathField', cap: 'set · empty · drag-over · error' },
  { key: 'drop', name: 'DropArea', cap: 'idle · over · uploading · success · error' },
  { key: 'shortcut', name: 'ShortcutRecorder', cap: 'empty · combo · conflict' },
  { key: 'badge', name: 'Badge · StatusDot', cap: 'tones · compact mono · dots' },
  { key: 'toast', name: 'Toast', cap: 'info with action · crit · auto-drain ok' },
  { key: 'tooltip', name: 'Tooltip', cap: 'hover (web) / long-press (touch)' },
  {
    key: 'progress',
    name: 'Progress · Skeleton · WaveProgress · Loader',
    cap: 'determinate · indeterminate · shimmer · wave · morph',
  },
  { key: 'csv', name: 'CsvRecorder', cap: 'tap to record · timer · wave' },
  { key: 'listRow', name: 'ListRow', cap: 'chevron · value · slot · disabled' },
  { key: 'menu', name: 'Menu', cap: 'icons · shortcuts · divider · danger' },
  { key: 'dialog', name: 'Dialog', cap: 'inline confirm (crit)' },
  { key: 'empty', name: 'EmptyState', cap: 'icon · text · action' },
]

export const SEG_THEME = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]
export const SEG_VIEW = [
  { value: 'list', icon: 'dvr' },
  { value: 'grid', icon: 'grid_view' },
]
export const SEG_CLOCK = [
  { value: '12h', label: '12h' },
  { value: '24h', label: '24h' },
  { value: 'auto', label: 'Auto', disabled: true },
]
export const GROUP = [
  { value: '1s', label: '1s' },
  { value: '5s', label: '5s' },
  { value: '60s', label: '60s' },
  { value: '5min', label: '5 min' },
]
export const TABS = [
  { value: 'home', label: 'Home' },
  { value: 'tel', label: 'Telemetry' },
  { value: 'plug', label: 'Plugins', badge: 3 },
  { value: 'set', label: 'Settings', disabled: true },
]
export const CATS = [
  { value: 'telemetry', label: 'Telemetry' },
  { value: 'actions', label: 'Actions' },
  { value: 'discord', label: 'Discord' },
  { value: 'spotify', label: 'Spotify', off: true },
  { value: 'clock', label: 'Clock' },
  { value: 'obs', label: 'OBS Studio' },
]
export const NAV = [
  { value: 'deck', label: 'Deck', icon: 'widgets' },
  { value: 'tel', label: 'Telemetry', icon: 'monitoring' },
  { value: 'plug', label: 'Plugins', icon: 'extension' },
  { value: 'set', label: 'Settings', icon: 'settings' },
]
export const RADIO = [
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'usb', label: 'USB tether' },
  { value: 'bt', label: 'Bluetooth', disabled: true },
]
export const RADIO_CARDS = [
  { value: 'main', label: 'Main rig', sub: '192.168.1.20 · paired' },
  { value: 'laptop', label: 'Laptop', sub: 'Last seen 2 days ago' },
]
export const CRUMBS = ['Telemetry', 'GPU', 'Temperatures', 'Hotspot']
export const SELECT: SelectOption[] = [
  { value: 'cs2', label: 'Counter-Strike 2', icon: 'stadia_controller', group: 'Games', hint: 'cs2.exe' },
  { value: 'val', label: 'Valorant', icon: 'stadia_controller', group: 'Games', hint: 'VALORANT.exe' },
  { value: 'obs', label: 'OBS Studio', icon: 'videocam', group: 'Apps', hint: 'obs64.exe' },
  { value: 'disc', label: 'Discord', icon: 'forum', group: 'Apps', disabled: true },
]
export const MULTI: MultiItem[] = [
  { value: 'd1', name: 'Arctis Nova Pro', sub: 'USB · headset', current: true },
  { value: 'd2', name: 'Realtek Audio', sub: 'Speakers' },
  { value: 'd3', name: 'NVIDIA HDMI', sub: 'Monitor' },
]
export const ICONS = [
  'rocket_launch',
  'folder_open',
  'link',
  'keyboard',
  'screenshot_monitor',
  'text_fields',
  'mic',
  'headphones',
  'videocam',
  'bolt',
]
export const TREE: TreeSection[] = [
  {
    id: 'cpu',
    name: 'AMD Ryzen 7 7800X3D',
    icon: 'developer_board',
    total: 58,
    rows: [
      { path: 'hardware.cpu.temperature.core_tctl_tdie', name: 'Core (Tctl/Tdie)', value: '62°C' },
      { path: 'hardware.cpu.load.cpu_total', name: 'CPU total', value: '43%' },
    ],
  },
  {
    id: 'ssd',
    name: 'Samsung SSD 970 EVO Plus',
    icon: 'hard_drive',
    total: 22,
    rows: [{ path: 'hardware.ssd0.smart.raw', name: 'SMART attributes', value: '29 attr', warn: true }],
  },
]
export const MENU: MenuEntry[] = [
  { icon: 'edit', label: 'Rename page', shortcut: 'F2' },
  { icon: 'content_copy', label: 'Duplicate', shortcut: 'Ctrl D' },
  { divider: true, label: '-' },
  { icon: 'delete', label: 'Delete page', danger: true },
]
export const SECRET = 'demo4f8a91c2d7e6b0'
