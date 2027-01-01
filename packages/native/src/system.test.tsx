import { act, fireEvent, render, screen } from '@testing-library/react'
import { createRef, type ReactElement, type Ref } from 'react'
import type { TextInputInstance, ViewInstance } from 'react-native'
import { describe, expect, it, vi } from 'vitest'
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Check,
  Chip,
  ConnectedGroup,
  ContextMenu,
  Dialog,
  Drawer,
  DropArea,
  EmptyState,
  Fab,
  FieldLabel,
  FieldText,
  FloatingTabBar,
  HueSlider,
  IconButton,
  IconGrid,
  Link,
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
  Switch,
  Tabs,
  TextArea,
  TextField,
  Toast,
  ToastRegion,
  Toggle,
  Tooltip,
  TreeSelect,
  Fader,
  WaveProgress,
} from './index'
import * as core from '@unspoken/vessel-ui-core'
import { createToaster } from '@unspoken/vessel-ui-core'
import * as chrome from './components/TileChrome'
import { Calendar } from './controls/calendar'
import { Combobox } from './controls/combobox'
import { DatePicker } from './controls/datepicker'
import { DateRangePicker } from './controls/daterangepicker'
import { RangeCalendar } from './controls/rangecalendar'
import { TimePicker } from './controls/timepicker'
import { NumberField } from './controls/numberfield'
import { Pagination } from './controls/pagination'
import { RangeSlider } from './controls/rangeslider'
import { Table } from './controls/table'
import { layoutStyle, type StyleProps } from './system'

const no = () => {}
const opts = [
  { value: 'a', label: 'A', icon: 'mic' },
  { value: 'b', label: 'B', icon: 'mic' },
]
const slider = { min: 0, max: 10, value: 5, display: '5', onChange: no }

// Every control, as the caller sizes, places and paints it.
const CONTROLS: Record<string, (p: StyleProps) => ReactElement> = {
  Button: (p) => <Button {...p}>x</Button>,
  IconButton: (p) => <IconButton icon="mic" {...p} />,
  Fab: (p) => <Fab {...p} />,
  Segmented: (p) => <Segmented options={opts} value="a" onChange={no} {...p} />,
  Tabs: (p) => <Tabs options={opts} value="a" onChange={no} {...p} />,
  Chip: (p) => <Chip label="x" {...p} />,
  RadioGroup: (p) => <RadioGroup options={opts} value="a" onChange={no} {...p} />,
  ConnectedGroup: (p) => <ConnectedGroup options={opts} value="a" onChange={no} {...p} />,
  ScrollableTabs: (p) => <ScrollableTabs options={opts} value="a" onChange={no} {...p} />,
  Breadcrumbs: (p) => <Breadcrumbs path={['a', 'b']} {...p} />,
  FloatingTabBar: (p) => <FloatingTabBar options={opts} value="a" onChange={no} {...p} />,
  TextField: (p) => <TextField value="" onChange={no} {...p} />,
  TextArea: (p) => <TextArea value="" onChange={no} {...p} />,
  SecretField: (p) => <SecretField value="" onChange={no} {...p} />,
  SearchBar: (p) => <SearchBar value="" onChange={no} {...p} />,
  Stepper: (p) => <Stepper value={1} onChange={no} {...p} />,
  FieldLabel: (p) => <FieldLabel label="x" {...p} />,
  FieldText: ({ ref, ...p }) => <FieldText value="" ref={ref as Ref<TextInputInstance>} {...p} />,
  Toggle: (p) => <Toggle label="x" on onChange={no} {...p} />,
  Check: (p) => <Check on {...p} />,
  MultiSelect: (p) => <MultiSelect options={opts} value={[]} onChange={no} {...p} />,
  Note: (p) => <Note {...p}>x</Note>,
  IconGrid: (p) => <IconGrid icons={['mic']} value="mic" onChange={no} {...p} />,
  Slider: (p) => <Slider {...slider} {...p} />,
  'Slider (compact)': (p) => <Slider {...slider} compact {...p} />,
  'Slider (inline)': (p) => <Slider {...slider} inline {...p} />,
  HueSlider: (p) => <HueSlider value={10} onChange={no} {...p} />,
  Fader: (p) => <Fader label="x" value={50} {...p} />,
  TreeSelect: (p) => <TreeSelect sections={[]} {...p} />,
  PathField: (p) => <PathField value="" {...p} />,
  DropArea: (p) => <DropArea {...p} />,
  ShortcutRecorder: (p) => <ShortcutRecorder combo={[]} onChange={no} {...p} />,
  StatusDot: (p) => <StatusDot {...p} />,
  Progress: ({ width, ...p }) => <Progress width={width} {...p} />,
  Skeleton: (p) => <Skeleton {...p} />,
  WaveProgress: ({ width, ...p }) => <WaveProgress width={width} {...p} />,
  Loader: (p) => <Loader {...p} />,
  'Loader (container)': (p) => <Loader container {...p} />,
  Toast: (p) => <Toast title="x" {...p} />,
  Tooltip: (p) => (
    <Tooltip label="x" {...p}>
      <span />
    </Tooltip>
  ),
  ListRow: (p) => <ListRow icon="mic" title="x" {...p} />,
  Menu: (p) => <Menu items={[]} {...p} />,
  ContextMenu: (p) => (
    <ContextMenu items={[]} {...p}>
      <Button>x</Button>
    </ContextMenu>
  ),
  EmptyState: (p) => <EmptyState icon="mic" title="x" {...p} />,
  Avatar: (p) => <Avatar name="x" {...p} />,
  AvatarGroup: (p) => (
    <AvatarGroup {...p}>
      <Avatar name="x" />
    </AvatarGroup>
  ),
  Card: (p) => <Card title="x" {...p} />,
  'Card (pressable)': (p) => <Card title="x" onClick={no} {...p} />,
  Link: (p) => (
    <Link href="#x" {...p}>
      x
    </Link>
  ),
  Alert: (p) => <Alert title="x" {...p} />,
  Accordion: (p) => <Accordion items={[]} {...p} />,
  Combobox: (p) => <Combobox options={opts} {...p} />,
  NumberField: (p) => <NumberField {...p} />,
  RangeSlider: (p) => <RangeSlider {...p} />,
  Calendar: (p) => <Calendar {...p} />,
  DatePicker: (p) => <DatePicker {...p} />,
  DateRangePicker: (p) => <DateRangePicker {...p} />,
  RangeCalendar: (p) => <RangeCalendar {...p} />,
  TimePicker: (p) => <TimePicker {...p} />,
  Pagination: (p) => <Pagination count={3} {...p} />,
  // It has no `height` of its own: `maxHeight` is that of its rows.
  Table: ({ height, maxHeight: _, style, ...p }) => <Table columns={[]} rows={[]} {...p} style={[style, { height }]} />,
  PageStrip: (p) => <PageStrip count={2} page={0} onPageChange={no} {...p} />,
}

describe('style and layout props', () => {
  it.each(Object.entries(CONTROLS))('%s puts them on its root, over its own', (_, draw) => {
    const { container } = render(
      draw({ width: 123, height: 77, margin: 5, style: { backgroundColor: '#010203', marginTop: 9 } }),
    )
    const { style } = container.firstElementChild as HTMLElement
    expect([style.width, style.height, style.backgroundColor]).toEqual(['123px', '77px', 'rgba(1, 2, 3, 1.00)'])
    expect([style.marginTop, style.marginBottom]).toEqual(['9px', '5px'])
    // a minimum of the control's own would hide the size
    expect(style.minWidth === '' || Number.parseFloat(style.minWidth) === 0).toBe(true)
    expect(style.minHeight === '' || Number.parseFloat(style.minHeight) === 0).toBe(true)
  })

  it.each([
    ...Object.entries(CONTROLS),
    ['Badge', (p: StyleProps) => <Badge {...p}>7</Badge>] as const,
    ['Switch', (p: StyleProps) => <Switch on {...p} />] as const,
    ['Switch (interactive)', (p: StyleProps) => <Switch on onChange={no} {...p} />] as const,
    ['Select', (p: StyleProps) => <Select value="a" placeholder="x" options={opts} onChange={no} {...p} />] as const,
  ])('%s: ref, testID and id lead to its root', (_, draw) => {
    const ref = createRef<ViewInstance>()
    const { container } = render(draw({ ref, testID: 'here', id: 'my-id' }))
    const root = container.firstElementChild
    expect(ref.current).toBe(root)
    expect(screen.getByTestId('here')).toBe(root)
    expect(root?.id).toBe('my-id')
  })

  it.each([
    ['Dialog', (p: StyleProps) => <Dialog open title="x" {...p} />],
    ['Dialog (inline)', (p: StyleProps) => <Dialog open inline title="x" {...p} />],
    [
      'Drawer',
      (p: StyleProps) => (
        <Drawer open onClose={no} title="x" {...p}>
          x
        </Drawer>
      ),
    ],
    ['ToastRegion', (p: StyleProps) => <ToastRegion toaster={createToaster()} {...p} />],
  ])('%s: ref and testID lead to what it opens', (_, draw) => {
    const ref = createRef<ViewInstance>()
    render(draw({ ref, testID: 'here' }))
    expect(ref.current).toBeTruthy()
    expect(screen.getByTestId('here')).toBe(ref.current)
  })

  it('covers every control the package exports', async () => {
    const parts = [
      'ConfigProvider',
      'VesselProvider',
      'Icon',
      'Tile',
      'TileStateContext',
      'UndoBar',
      ...Object.keys(chrome),
    ]
    const others = new Set([...parts, ...Object.keys(core)])
    const all = Object.keys(await import('./index')).filter((k) => /^[A-Z][a-z]/.test(k) && !others.has(k))
    expect(all.length).toBeGreaterThan(50)
    const covered = new Set([
      ...Object.keys(CONTROLS).map((k) => k.split(' ')[0]),
      'Badge',
      'Dialog',
      'Drawer',
      'MenuButton',
      'Popover',
      'Select',
      'Switch',
      'ToastRegion',
    ])
    expect(all.filter((k) => !covered.has(k))).toEqual([])
  })

  it('without them a control keeps its own size', () => {
    const { container } = render(<Button>x</Button>)
    const { style } = container.firstElementChild as HTMLElement
    expect([style.minHeight, style.width, style.borderTopLeftRadius || style.borderRadius]).toEqual([
      '48px',
      '',
      '24px',
    ])
  })

  it('Badge: its row is placed, its pill is painted and fills a given size', () => {
    const { container } = render(
      <Badge width={90} height={40} margin={3} style={{ backgroundColor: '#010203' }}>
        7
      </Badge>,
    )
    const row = container.firstElementChild as HTMLElement
    const pill = row.firstElementChild as HTMLElement
    expect([row.style.width, row.style.height, row.style.backgroundColor]).toEqual(['90px', '40px', ''])
    expect([pill.style.flexGrow, pill.style.height, pill.style.backgroundColor]).toEqual([
      '1',
      '',
      'rgba(1, 2, 3, 1.00)',
    ])
  })

  it('Badge: grows with its row; a capped one cuts its label', () => {
    const pill = (el: ReactElement) => {
      const { container } = render(el)
      return (container.querySelector('div > div > div') as HTMLElement).style
    }
    expect(pill(<Badge flex={1}>7</Badge>).flexGrow).toBe('1')
    expect(pill(<Badge>7</Badge>).flexGrow).toBe('0')
    expect(pill(<Badge maxWidth={60}>7</Badge>).flexShrink).toBe('1')
  })

  it.each([
    ['static', undefined],
    ['interactive', no],
  ])('Switch (%s): placed on its root, painted on its track', (_, f) => {
    const { container } = render(
      <Switch on onChange={f} width={80} margin={5} style={{ backgroundColor: '#010203' }} />,
    )
    const root = container.firstElementChild as HTMLElement
    const track = root.firstElementChild as HTMLElement
    expect([root.style.width, root.style.marginTop, root.style.backgroundColor]).toEqual(['80px', '5px', ''])
    expect([track.style.width, track.style.backgroundColor]).toEqual(['52px', 'rgba(1, 2, 3, 1.00)'])
  })

  it('Select: a height sizes the field, so the open sheet still has room', () => {
    const { container } = render(
      <Select value="a" placeholder="x" options={opts} onChange={no} onBrowse={no} width={123} height={60} />,
    )
    const root = container.firstElementChild as HTMLElement
    const field = screen.getByRole('combobox')
    expect([root.style.width, root.style.height, field.style.minHeight]).toEqual(['123px', '', '60px'])
    expect(screen.getByRole('button', { name: 'Browse' }).style.minHeight).toBe('60px')
  })

  it('FloatingTabBar and IconGrid: a padding of the caller stays outside the box they measure', () => {
    for (const el of [
      <FloatingTabBar key="f" options={opts} value="a" onChange={no} style={{ padding: 20 }} />,
      <IconGrid key="i" icons={['mic']} value="mic" onChange={no} style={{ padding: 20 }} />,
    ]) {
      const { container, unmount } = render(el)
      const root = container.firstElementChild as HTMLElement
      expect(root.children).toHaveLength(1)
      expect([root.style.paddingTop, (root.firstElementChild as HTMLElement).style.paddingTop === '20px']).toEqual([
        '20px',
        false,
      ])
      unmount()
    }
  })

  it('Dialog: they go on the card, not the scrim', () => {
    render(<Dialog open inline title="Remove?" width={400} style={{ backgroundColor: '#010203' }} />)
    const card = screen.getByRole('heading', { name: 'Remove?' }).parentElement as HTMLElement
    expect([card.style.width, card.style.backgroundColor]).toEqual(['400px', 'rgba(1, 2, 3, 1.00)'])
  })

  it('Drawer and ToastRegion: they go on the panel and on the region', () => {
    const drawer = render(
      <Drawer open onClose={no} title="Filters" width={300} style={{ backgroundColor: '#010203' }}>
        x
      </Drawer>,
    )
    const { style } = screen.getByRole('group', { name: 'Filters' })
    expect([style.width, style.backgroundColor]).toEqual(['300px', 'rgba(1, 2, 3, 1.00)'])
    drawer.unmount()
    const { container } = render(<ToastRegion toaster={createToaster()} width={200} />)
    expect((container.firstElementChild as HTMLElement).style.width).toBe('200px')
  })

  it('layoutStyle: booleans for grow and shrink, unset props left out', () => {
    expect(layoutStyle({ grow: true, shrink: false, basis: '50%' })).toEqual({
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: '50%',
    })
    expect(layoutStyle({ width: undefined, height: null, basis: null })).toEqual({})
  })
})

describe('a pressed control', () => {
  it('takes a transform written as a string too', () => {
    const { container } = render(
      <Button style={{ transform: 'translate(4px, 50%) rotate(4deg) translateX(3px)' }}>x</Button>,
    )
    const { style } = container.firstElementChild as HTMLElement
    expect(style.transform).toBe('translateX(4px) translateY(50%) rotate(4deg) translateX(3px) scale(1)')
  })

  it('squares its corners while held, keeps the caller transform, and lets go', async () => {
    vi.useFakeTimers()
    const { container } = render(<Button style={{ transform: [{ rotate: '4deg' }] }}>x</Button>)
    const root = container.firstElementChild as HTMLElement
    const radius = () => root.style.borderTopLeftRadius || root.style.borderRadius
    expect(root.style.transform).toBe('rotate(4deg) scale(1)')
    fireEvent.mouseDown(root)
    act(() => void vi.advanceTimersByTime(400))
    expect(radius()).toBe('14px')
    expect(root.style.transform).not.toBe('rotate(4deg) scale(1)')
    fireEvent.mouseUp(root)
    act(() => void vi.advanceTimersByTime(1500))
    expect(radius()).toBe('24px')
    vi.useRealTimers()
  })
})
