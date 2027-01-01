// Every control with nothing but what it requires, played by packages/core/test/play.ts.
import { createToaster, getTheme } from '@unspoken/vessel-ui-core'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { play, playDisabled } from '../../core/test/play'
import { layout } from '../vite/layout'
import * as ui from './index'

const t = getTheme('palenight', 'dark')
const V = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B', disabled: true },
  { value: 'c', label: 'C' },
]
const I = V.map((o) => ({ ...o, icon: 'add' }))
const tree = [
  {
    id: 's',
    name: 'S',
    icon: 'folder',
    rows: [
      { path: '/a', name: 'a' },
      { path: '/b', name: 'b', group: 'g' },
    ],
  },
]
const menu = [{ label: 'One' }, { label: 'More', items: [{ label: 'Two' }] }, { divider: true as const }]
const no = () => {}
/** happy-dom measures nothing: everything drawn is 300 × 50 here. */
const measured = () => {
  for (const e of document.body.children) layout(e, 300, 50, true)
}

const LEAST: Record<string, ReactElement> = {
  Accordion: <ui.Accordion items={[{ value: 'a', title: 'A', content: 'x' }]} />,
  'Accordion, empty': <ui.Accordion items={[]} />,
  Alert: <ui.Alert />,
  Avatar: <ui.Avatar />,
  AvatarGroup: <ui.AvatarGroup>{[]}</ui.AvatarGroup>,
  Badge: <ui.Badge>7</ui.Badge>,
  StatusDot: <ui.StatusDot />,
  Breadcrumbs: <ui.Breadcrumbs path={['A', 'B']} />,
  'Breadcrumbs, empty': <ui.Breadcrumbs path={[]} />,
  Button: <ui.Button>x</ui.Button>,
  IconButton: <ui.IconButton icon="add" aria-label="Add" />,
  Fab: <ui.Fab />,
  Calendar: <ui.Calendar />,
  Card: <ui.Card />,
  Check: <ui.Check />,
  Chip: <ui.Chip label="A" />,
  Combobox: <ui.Combobox options={V} />,
  'Combobox, empty': <ui.Combobox options={[]} />,
  ConnectedGroup: <ui.ConnectedGroup options={V} />,
  'ConnectedGroup, empty': <ui.ConnectedGroup options={[]} />,
  ContextMenu: (
    <ui.ContextMenu items={menu}>
      <button type="button">x</button>
    </ui.ContextMenu>
  ),
  DatePicker: <ui.DatePicker />,
  DateRangePicker: <ui.DateRangePicker />,
  RangeCalendar: <ui.RangeCalendar />,
  TimePicker: <ui.TimePicker />,
  Dialog: <ui.Dialog open title="T" />,
  Drawer: <ui.Drawer open onClose={no} />,
  EmptyState: <ui.EmptyState title="T" />,
  Fader: <ui.Fader label="F" />,
  FieldLabel: <ui.FieldLabel label="L" />,
  FieldText: <ui.FieldText />,
  PathField: <ui.PathField value="" />,
  DropArea: <ui.DropArea />,
  FloatingTabBar: <ui.FloatingTabBar options={I} />,
  'FloatingTabBar, empty': <ui.FloatingTabBar options={[]} />,
  IconGrid: <ui.IconGrid icons={['add', 'close']} />,
  'IconGrid, empty': <ui.IconGrid icons={[]} />,
  Link: <ui.Link href="#x">x</ui.Link>,
  ListRow: <ui.ListRow title="T" />,
  Menu: <ui.Menu items={menu} />,
  'Menu, empty': <ui.Menu items={[]} />,
  MenuButton: <ui.MenuButton trigger={<ui.Button>M</ui.Button>} items={menu} />,
  MultiSelect: <ui.MultiSelect options={V} />,
  'MultiSelect, empty': <ui.MultiSelect options={[]} />,
  Note: <ui.Note>x</ui.Note>,
  NumberField: <ui.NumberField />,
  PageStrip: <ui.PageStrip count={3} />,
  Pagination: <ui.Pagination count={30} />,
  'Pagination, empty': <ui.Pagination count={0} />,
  Popover: <ui.Popover trigger={<ui.Button>P</ui.Button>}>x</ui.Popover>,
  Progress: <ui.Progress />,
  Skeleton: <ui.Skeleton />,
  WaveProgress: <ui.WaveProgress />,
  Loader: <ui.Loader />,
  RadioGroup: <ui.RadioGroup options={V} />,
  'RadioGroup, empty': <ui.RadioGroup options={[]} />,
  RangeSlider: <ui.RangeSlider />,
  ScrollableTabs: <ui.ScrollableTabs options={V} />,
  'ScrollableTabs, empty': <ui.ScrollableTabs options={[]} />,
  SearchBar: <ui.SearchBar />,
  SecretField: <ui.SecretField />,
  Segmented: <ui.Segmented options={V} />,
  'Segmented, empty': <ui.Segmented options={[]} />,
  Select: <ui.Select options={V} />,
  'Select, empty': <ui.Select options={[]} />,
  ShortcutRecorder: <ui.ShortcutRecorder />,
  Slider: <ui.Slider />,
  HueSlider: <ui.HueSlider />,
  Stepper: <ui.Stepper />,
  Table: <ui.Table columns={[{ key: 'a', title: 'A' }]} rows={[]} />,
  'Table, empty': <ui.Table columns={[]} rows={[]} />,
  Tabs: <ui.Tabs options={V} />,
  'Tabs, empty': <ui.Tabs options={[]} />,
  TextField: <ui.TextField />,
  TextArea: <ui.TextArea />,
  Toast: <ui.Toast title="T" />,
  ToastRegion: <ui.ToastRegion toaster={createToaster()} />,
  Switch: <ui.Switch />,
  Toggle: <ui.Toggle label="x" />,
  Tooltip: (
    <ui.Tooltip label="L">
      <button type="button">x</button>
    </ui.Tooltip>
  ),
  TreeSelect: <ui.TreeSelect sections={tree} />,
  'TreeSelect, empty': <ui.TreeSelect sections={[]} />,
  Icon: <ui.Icon name="add" />,
  VesselProvider: <ui.VesselProvider theme={t}>x</ui.VesselProvider>,
  ConfigProvider: <ui.ConfigProvider>x</ui.ConfigProvider>,
}

describe('with nothing but what is required, pressed, typed at and taken away', () => {
  it.each(Object.entries(LEAST))('%s', (_, ui) => {
    expect(play(ui, measured)).toEqual([])
  })
})

type Draw = (f: (...a: unknown[]) => void, off: boolean) => ReactElement
const OFF: Record<string, Draw> = {
  Button: (f, off) => <ui.Button disabled={off} onClick={f} children="x" />,
  IconButton: (f, off) => <ui.IconButton icon="add" disabled={off} onClick={f} />,
  Fab: (f, off) => <ui.Fab disabled={off} onClick={f} />,
  Card: (f, off) => <ui.Card title="x" disabled={off} onClick={f} />,
  Check: (f, off) => <ui.Check label="x" disabled={off} onChange={f} />,
  Chip: (f, off) => <ui.Chip label="x" disabled={off} onClick={f} onRemove={f} onSelectedChange={f} />,
  Combobox: (f, off) => <ui.Combobox options={V} defaultValue="a" disabled={off} onChange={f} onOpenChange={f} />,
  ConnectedGroup: (f, off) => <ui.ConnectedGroup options={V} disabled={off} onChange={f} />,
  ContextMenu: (f, off) => (
    <ui.ContextMenu items={menu} disabled={off} onOpenChange={f}>
      <button type="button">x</button>
    </ui.ContextMenu>
  ),
  DatePicker: (f, off) => <ui.DatePicker defaultValue="2026-01-02" disabled={off} onChange={f} onOpenChange={f} />,
  DateRangePicker: (f, off) => (
    <ui.DateRangePicker defaultValue={['2026-01-02', '2026-01-04']} disabled={off} onChange={f} onOpenChange={f} />
  ),
  TimePicker: (f, off) => <ui.TimePicker defaultValue="09:30" disabled={off} onChange={f} onOpenChange={f} />,
  Fader: (f, off) => <ui.Fader label="F" disabled={off} onChange={f} onChangeEnd={f} />,
  PathField: (f, off) => <ui.PathField value="/a" disabled={off} onBrowse={f} onDropPath={f} />,
  DropArea: (f, off) => <ui.DropArea state={off ? 'disabled' : undefined} onClick={f} onFiles={f} />,
  IconGrid: (f, off) => <ui.IconGrid icons={['add']} disabled={off} onChange={f} onUpload={f} />,
  ListRow: (f, off) => <ui.ListRow title="x" disabled={off} onClick={f} />,
  MultiSelect: (f, off) => <ui.MultiSelect options={V} disabled={off} onChange={f} />,
  NumberField: (f, off) => <ui.NumberField defaultValue={3} disabled={off} onChange={f} />,
  Pagination: (f, off) => <ui.Pagination count={5} disabled={off} onPageChange={f} />,
  RadioGroup: (f, off) => <ui.RadioGroup options={V} disabled={off} onChange={f} />,
  RangeSlider: (f, off) => <ui.RangeSlider disabled={off} onChange={f} onChangeEnd={f} />,
  SearchBar: (f, off) => <ui.SearchBar defaultValue="x" disabled={off} onChange={f} />,
  SecretField: (f, off) => <ui.SecretField defaultValue="abcdefghijklmn" disabled={off} onChange={f} />,
  Segmented: (f, off) => <ui.Segmented options={V} disabled={off} onChange={f} />,
  Select: (f, off) => <ui.Select options={V} disabled={off} onChange={f} onOpenChange={f} onBrowse={f} />,
  ShortcutRecorder: (f, off) => <ui.ShortcutRecorder defaultCombo={['A']} disabled={off} onChange={f} />,
  Slider: (f, off) => <ui.Slider disabled={off} onChange={f} onChangeEnd={f} />,
  HueSlider: (f, off) => <ui.HueSlider disabled={off} onChange={f} onChangeEnd={f} />,
  Stepper: (f, off) => <ui.Stepper defaultValue={1} disabled={off} onChange={f} />,
  TextField: (f, off) => <ui.TextField disabled={off} onChange={f} />,
  TextArea: (f, off) => <ui.TextArea disabled={off} onChange={f} />,
  Switch: (f, off) => <ui.Switch disabled={off} onChange={f} />,
  Toggle: (f, off) => <ui.Toggle label="x" disabled={off} onChange={f} />,
  TreeSelect: (f, off) => <ui.TreeSelect sections={tree} disabled={off} onChange={f} />,
}
describe('disabled, it tells its handlers nothing', () => {
  it.each(Object.entries(OFF))('%s', (_, draw) => playDisabled(draw, measured))
})

it('covers every component of the package', () => {
  const drawn = new Set(Object.keys(LEAST).map((k) => k.split(',')[0]))
  const chrome =
    /Badge$|Ring$|^(EditOutline|PressVeil|DropGhost|SizeChip|Resize\w+|UndoBar|GhostChip|EdgeCue|Tile|GridView|Fields)$/
  const all = Object.entries(ui).filter(([k, v]) => /^[A-Z][a-z]/.test(k) && typeof v === 'function')
  expect(all.length).toBeGreaterThan(60)
  expect(all.map(([k]) => k).filter((k) => !drawn.has(k) && !chrome.test(k))).toEqual([])
})
