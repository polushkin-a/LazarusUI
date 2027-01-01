// Shared specimen data for the React DOM ↔ React Native parity table: both columns render the same component
// with these exact props, so any visual difference is the renderer's, not the demo's.
// The web's types: what fits them fits the native twins too (whose icons can also be functions).
import type { MenuEntry, SelectOption, TreeSection } from '@unspoken/vessel-ui'

/** Table rows: key → component name + what the specimens show. Both spec files implement every key. */
export const ROWS: { key: string; name: string; cap: string }[] = [
  { key: 'button', name: 'Button', cap: 'filled · tonal · outlined · text · danger · loading · disabled · sizes' },
  { key: 'iconButton', name: 'IconButton · Fab', cap: 'plain · tonal · selected · disabled · FAB 56' },
  { key: 'segmented', name: 'Segmented', cap: 'text · icon-only 36 · disabled option · disabled' },
  { key: 'connected', name: 'ConnectedGroup', cap: 'selected member grows + checks' },
  { key: 'tabs', name: 'Tabs', cap: 'badge · disabled' },
  { key: 'scrollTabs', name: 'ScrollableTabs', cap: 'scrolls sideways · arrows' },
  { key: 'chip', name: 'Chip', cap: 'selected · count · icon · disabled' },
  { key: 'floatBar', name: 'FloatingTabBar', cap: 'selected expands with its label' },
  { key: 'pageStrip', name: 'PageStrip', cap: 'big page selector · current · drop target · add page' },
  { key: 'radio', name: 'RadioGroup', cap: 'list · cards' },
  { key: 'breadcrumbs', name: 'Breadcrumbs', cap: 'full · collapsed · at root' },
  { key: 'textField', name: 'TextField', cap: 'label + helper · icon + suffix · counter · error · disabled' },
  { key: 'textArea', name: 'TextArea', cap: 'counter while focused · error' },
  { key: 'secret', name: 'SecretField', cap: 'set (Edit / Remove) · editing with reveal' },
  { key: 'search', name: 'SearchBar', cap: 'match count + clear while typing' },
  { key: 'stepper', name: 'Stepper', cap: 'tap the value to type · limits dim · disabled' },
  { key: 'numberfield', name: 'NumberField', cap: 'unit · hold − or + · another language · error' },
  { key: 'datepicker', name: 'DatePicker', cap: 'type a date or pick it · helper · error, disabled' },
  { key: 'daterange', name: 'DateRangePicker', cap: 'two dates in one field · helper · error, disabled' },
  { key: 'timepicker', name: 'TimePicker', cap: '24 hours · AM and PM · error, disabled' },
  { key: 'calendar', name: 'Calendar', cap: 'first day · days off' },
  { key: 'rangecalendar', name: 'RangeCalendar', cap: 'first and last day · over days off' },
  { key: 'select', name: 'Select', cap: 'groups · icons · hints · disabled row · error · Browse' },
  { key: 'combobox', name: 'Combobox', cap: 'type to filter · a text of its own · disabled' },
  { key: 'fieldText', name: 'FieldLabel · FieldText', cap: 'label + kind tag · text pill' },
  { key: 'toggle', name: 'Toggle', cap: 'row · card · disabled · knob swells on hover / press' },
  { key: 'check', name: 'Check', cap: 'off · on · mixed · required' },
  { key: 'multi', name: 'MultiSelect', cap: 'select all (tri-state)' },
  { key: 'avatar', name: 'Avatar · AvatarGroup', cap: 'picture · initials · glyph · sizes · presence · +N' },
  { key: 'card', name: 'Card', cap: 'filled · outlined · elevated · pressable with its own buttons · disabled' },
  { key: 'accordion', name: 'Accordion', cap: 'one at a time · icon · sub · disabled' },
  { key: 'alert', name: 'Alert', cap: 'info · ok · warn · crit · action · close' },
  { key: 'link', name: 'Link', cap: 'in text · external · inherit' },
  { key: 'note', name: 'Note', cap: 'info · warn · ok' },
  { key: 'iconGrid', name: 'IconGrid', cap: 'selected · disabled · upload cell' },
  {
    key: 'slider',
    name: 'Slider',
    cap: 'readout · labelled + marks · -50 to 50 · a step that grows at the marks · compact (drag for the bubble) · disabled',
  },
  { key: 'rangeslider', name: 'RangeSlider', cap: 'labelled + marks · a least gap · disabled' },
  { key: 'fader', name: 'Fader', cap: 'drag · warn > 150 · read-only' },
  { key: 'tree', name: 'TreeSelect', cap: 'sections → groups → items · tri-state · over limit · warning · disabled' },
  { key: 'path', name: 'PathField', cap: 'set · empty · drag-over · error' },
  { key: 'drop', name: 'DropArea', cap: 'idle · over · uploading · success · error · disabled' },
  { key: 'shortcut', name: 'ShortcutRecorder', cap: 'empty · combo · conflict · disabled' },
  { key: 'badge', name: 'Badge · StatusDot', cap: 'tones · compact mono · dots' },
  { key: 'toast', name: 'Toast', cap: 'info with action · crit · auto-drain ok' },
  { key: 'tooltip', name: 'Tooltip', cap: 'hover (web) / long-press (touch)' },
  {
    key: 'progress',
    name: 'Progress · Skeleton · WaveProgress · Loader',
    cap: 'determinate · indeterminate · shimmer · wave · morph',
  },
  { key: 'listRow', name: 'ListRow', cap: 'chevron · value · slot · disabled' },
  { key: 'table', name: 'Table', cap: 'sort · select · pages · press a row · low rows · 3000 rows · empty' },
  { key: 'pagination', name: 'Pagination', cap: 'numbers · compact · disabled' },
  { key: 'popover', name: 'Popover', cap: 'a small form · a short text, above' },
  { key: 'menubutton', name: 'MenuButton', cap: 'icon button · end edges in line' },
  { key: 'contextmenu', name: 'ContextMenu', cap: 'right click · long press' },
  { key: 'drawer', name: 'Drawer', cap: 'start · end · bottom sheet' },
  { key: 'toastregion', name: 'ToastRegion', cap: 'a queue of toasts · an error stays' },
  { key: 'menu', name: 'Menu', cap: 'icons · shortcuts · divider · danger · submenu · ticks' },
  { key: 'dialog', name: 'Dialog', cap: 'inline confirm (crit)' },
  { key: 'empty', name: 'EmptyState', cap: 'icon · text · action' },
]

export const SEG_THEME = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]
export const SEG_VIEW = [
  { value: 'list', icon: 'dvr', title: 'List' },
  { value: 'grid', icon: 'grid_view', title: 'Grid' },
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
  { value: 'files', label: 'Files' },
  { value: 'shared', label: 'Shared', badge: 3 },
  { value: 'set', label: 'Settings', disabled: true },
]
export const CATS = [
  { value: 'overview', label: 'Overview' },
  { value: 'activity', label: 'Activity' },
  { value: 'messages', label: 'Messages' },
  { value: 'music', label: 'Music' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'video', label: 'Video' },
]
export const NAV = [
  { value: 'home', label: 'Home', icon: 'home' },
  { value: 'stats', label: 'Stats', icon: 'monitoring' },
  { value: 'apps', label: 'Apps', icon: 'apps' },
  { value: 'set', label: 'Settings', icon: 'settings', disabled: true },
]
export const RADIO = [
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'usb', label: 'USB tether' },
  { value: 'bt', label: 'Bluetooth', disabled: true },
]
export const RADIO_CARDS = [
  { value: 'main', label: 'Office desktop', sub: '192.168.1.20 · paired' },
  { value: 'laptop', label: 'Laptop', sub: 'Last seen 2 days ago' },
]
export const CRUMBS = ['Projects', 'Website', 'Assets', 'Logos']
export const SELECT: SelectOption[] = [
  { value: 'site', label: 'Website', icon: 'language', group: 'Active', hint: 'web' },
  { value: 'app', label: 'Mobile app', icon: 'smartphone', group: 'Active', hint: 'ios' },
  { value: 'video', label: 'Launch video', icon: 'videocam', group: 'Archived', hint: 'mp4' },
  { value: 'chat', label: 'Support chat', icon: 'forum', group: 'Archived', disabled: true },
]
export const MULTI = [
  { value: 'd1', label: 'Headset', sub: 'USB' },
  { value: 'd2', label: 'Speakers', sub: 'Built-in' },
  { value: 'd3', label: 'Display audio', sub: 'HDMI' },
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
    id: 'docs',
    name: 'Documents',
    icon: 'folder_open',
    total: 32,
    rows: [
      {
        path: 'documents/reports/2026-q3-financial-summary.pdf',
        name: 'Q3 summary',
        value: '2.4 MB',
        group: 'Reports',
      },
      { path: 'documents/reports/q4.pdf', name: 'Q4 summary', value: '3.1 MB', group: 'Reports' },
      { path: 'documents/notes/ideas.md', name: 'Ideas', value: '12 KB', group: 'Notes' },
    ],
  },
  {
    id: 'media',
    name: 'Media',
    icon: 'photo_library',
    total: 28,
    rows: [{ path: 'media/video/raw-footage.mov', name: 'Raw footage', value: '18 GB', crit: true }],
  },
  {
    id: 'archive',
    name: 'Archive',
    icon: 'hard_drive',
    total: 6,
    rows: [{ path: 'archive/backups/2019.zip', name: 'Old backups', warn: true }],
  },
  { id: 'shared', name: 'Shared drive', icon: 'lan', total: 4, rows: [], disabled: true },
]
export const MENU: MenuEntry[] = [
  { icon: 'edit', label: 'Rename page', shortcut: 'F2' },
  { icon: 'content_copy', label: 'Duplicate', shortcut: 'Ctrl D' },
  { divider: true },
  { icon: 'delete', label: 'Delete page', danger: true },
]
export const VIEW_MENU: MenuEntry[] = [
  { icon: 'folder', label: 'Move to', items: [{ label: 'Archive' }, { label: 'Trash', danger: true }] },
  { label: 'Show the grid', checked: true, keepOpen: true, shortcut: 'G' },
  { heading: 'Sort by' },
  { label: 'Name', radio: true, checked: true },
  { label: 'Date', radio: true, checked: false },
]
export const SECRET = 'demo4f8a91c2d7e6b0'

/** A picture that needs no network: two soft hills. */
export const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='160' viewBox='0 0 320 160' preserveAspectRatio='xMidYMid slice'%3E%3Crect width='320' height='160' fill='%23f3b07a'/%3E%3Ccircle cx='160' cy='70' r='30' fill='%23fff1d6'/%3E%3Cpath d='M0 120Q80 60 170 110T320 90V160H0Z' fill='%23b0578d'/%3E%3Cpath d='M0 140Q110 100 210 135T320 125V160H0Z' fill='%235b3a78'/%3E%3C/svg%3E"
export const FAQ = [
  {
    value: 'sync',
    icon: 'sync',
    title: 'How often does it sync?',
    content: 'Every change is sent at once. Without a connection it waits and goes out when you are back online.',
  },
  {
    value: 'plan',
    icon: 'diamond',
    title: 'Can I change my plan?',
    sub: 'Billing',
    content: 'Yes, at any time. The new price starts with the next month.',
  },
  { value: 'export', icon: 'download', title: 'Export my data', sub: 'Coming soon', content: '…', disabled: true },
]
export const CITIES = [
  { value: 'ber', label: 'Berlin', sub: 'Germany' },
  { value: 'lim', label: 'Lima', sub: 'Peru', disabled: true },
  { value: 'lis', label: 'Lisbon', sub: 'Portugal' },
  { value: 'sao', label: 'São Paulo', sub: 'Brazil' },
  { value: 'tor', label: 'Toronto', sub: 'Canada' },
]
export const PHOTOS = [
  { id: 'p1', name: 'Harbour', kind: 'Raw', size: 24.5 },
  { id: 'p2', name: 'Lighthouse', kind: 'JPEG', size: 3.2 },
  { id: 'p3', name: 'Market', kind: 'JPEG', size: 4.1 },
  { id: 'p4', name: 'Old town', kind: 'Raw', size: 26 },
  { id: 'p5', name: 'Pier', kind: 'JPEG', size: 2.8 },
  { id: 'p6', name: 'Sunset', kind: 'Raw', size: 25.1 },
  { id: 'p7', name: 'Tram', kind: 'JPEG', size: null },
]

/** A long table; the names of some rows take more than one line in a narrow place. */
export const FRAMES = Array.from({ length: 3000 }, (_, i) => ({
  id: i + 1,
  name: `Frame ${i + 1}${i % 9 === 4 ? ' of the series taken from the bridge in the evening' : ''}`,
  kind: i % 4 ? 'JPEG' : 'Raw',
  size: 2 + ((i * 7) % 30) / 10,
}))

/** The specimens' slider marks: a price, an exposure around zero, and a delay whose step grows at the marks. */
export const PRICES = [
  { value: 0, label: '€0' },
  { value: 50, label: '€50' },
  { value: 100, label: '€100' },
]
export const EXPOSURE = [
  { value: -50, label: '-50' },
  { value: 0, label: '0' },
  { value: 50, label: '50' },
]
export const DELAY = [
  { value: 0, label: '0', step: 10 },
  { value: 100, label: '100', step: 100 },
  { value: 1000, label: '1 s', step: 1000 },
  { value: 10_000, label: '10 s' },
]
/** A volume: twice as loud at most, with its default marked. */
export const VOLUME = {
  max: 200,
  step: 5,
  marks: [
    { value: 0, label: '0' },
    25,
    50,
    75,
    { value: 100, label: '100 · default' },
    125,
    150,
    175,
    { value: 200, label: '200' },
  ],
}
