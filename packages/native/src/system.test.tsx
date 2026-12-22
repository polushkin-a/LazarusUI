import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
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
  HueSlider,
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
  Switch,
  Tabs,
  TextArea,
  TextField,
  Toast,
  Toggle,
  Tooltip,
  TreeSelect,
  VolumeFader,
  WaveProgress,
} from './controls'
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
  FieldText: (p) => <FieldText value="" {...p} />,
  Switch: (p) => <Switch active {...p} />,
  'Switch (interactive)': (p) => <Switch active onValueChange={no} {...p} />,
  Toggle: (p) => <Toggle title="x" on onChange={no} {...p} />,
  Check: (p) => <Check on {...p} />,
  MultiSelect: (p) => <MultiSelect options={opts} selected={[]} onChange={no} {...p} />,
  Note: (p) => <Note {...p}>x</Note>,
  IconGrid: (p) => <IconGrid icons={['mic']} value="mic" onChange={no} {...p} />,
  Select: (p) => <Select value="a" placeholder="x" options={opts} onChange={no} {...p} />,
  Slider: (p) => <Slider {...slider} {...p} />,
  'Slider (compact)': (p) => <Slider {...slider} compact {...p} />,
  'Slider (inline)': (p) => <Slider {...slider} inline {...p} />,
  HueSlider: (p) => <HueSlider value={10} onChange={no} {...p} />,
  VolumeFader: (p) => <VolumeFader title="x" value={50} {...p} />,
  TreeSelect: (p) => <TreeSelect sections={[]} {...p} />,
  PathField: (p) => <PathField value="" {...p} />,
  DropArea: (p) => <DropArea {...p} />,
  ShortcutRecorder: (p) => <ShortcutRecorder combo={[]} onChange={no} {...p} />,
  StatusDot: (p) => <StatusDot {...p} />,
  Progress: ({ width, ...p }) => <Progress width={width} {...p} />,
  Skeleton: (p) => <Skeleton {...p} />,
  WaveProgress: ({ width, ...p }) => <WaveProgress width={width as number} {...p} />,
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
  EmptyState: (p) => <EmptyState icon="mic" title="x" {...p} />,
  PageStrip: (p) => <PageStrip pages={2} page={0} onPage={no} {...p} />,
}

describe('style and layout props', () => {
  it.each(Object.entries(CONTROLS))('%s puts them on its root, over its own', (_, draw) => {
    const { container } = render(
      draw({ width: 123, height: 77, margin: 5, style: { backgroundColor: '#010203', marginTop: 9 } }),
    )
    const { style } = container.firstElementChild as HTMLElement
    expect([style.width, style.height, style.backgroundColor]).toEqual(['123px', '77px', 'rgba(1, 2, 3, 1.00)'])
    expect([style.marginTop, style.marginBottom]).toEqual(['9px', '5px'])
  })

  it('covers every control the package exports', async () => {
    const all = Object.keys(await import('./controls')).filter((k) => /^[A-Z][a-z]/.test(k))
    const covered = new Set([...Object.keys(CONTROLS).map((k) => k.split(' ')[0]), 'Badge', 'Dialog'])
    expect(all.filter((k) => !covered.has(k))).toEqual([])
  })

  it('without them a control keeps its own size', () => {
    const { container } = render(<Button>x</Button>)
    const { style } = container.firstElementChild as HTMLElement
    expect([style.height, style.width, style.borderTopLeftRadius || style.borderRadius]).toEqual(['48px', '', '24px'])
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
      'auto',
      'rgba(1, 2, 3, 1.00)',
    ])
  })

  it('Dialog: they go on the card, not the scrim', () => {
    render(<Dialog inline title="Remove?" width={400} style={{ backgroundColor: '#010203' }} />)
    const card = screen.getByRole('heading', { name: 'Remove?' }).parentElement as HTMLElement
    expect([card.style.width, card.style.backgroundColor]).toEqual(['400px', 'rgba(1, 2, 3, 1.00)'])
  })

  it('layoutStyle: booleans for grow and shrink, unset props left out', () => {
    expect(layoutStyle({ grow: true, shrink: false, basis: '50%' })).toEqual({
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: '50%',
    })
    expect(layoutStyle({ width: undefined })).toEqual({})
  })
})

describe('a pressed control', () => {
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
