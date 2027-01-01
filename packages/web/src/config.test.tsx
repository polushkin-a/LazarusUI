// An app's own words and language, set once in the provider, reach every word the components write themselves.
import { fireEvent, render, screen } from '@testing-library/react'
import { createToaster } from '@unspoken/vessel-ui-core'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { listener, PSEUDO } from '../../core/test/pseudo'
import {
  Alert,
  Avatar,
  AvatarGroup,
  Breadcrumbs,
  Calendar,
  Chip,
  Combobox,
  ConfigProvider,
  ContextMenu,
  DatePicker,
  DateRangePicker,
  Dialog,
  Drawer,
  DropArea,
  getTheme,
  GridCanvas,
  IconGrid,
  Link,
  Loader,
  LockBadge,
  MultiSelect,
  NumberField,
  PageStrip,
  Pagination,
  PageDots,
  PathField,
  Progress,
  RangeCalendar,
  RangeSlider,
  RemoveBadge,
  ResizeArrowPair,
  RotateBadge,
  ScrollableTabs,
  SearchBar,
  SecretField,
  Select,
  ShortcutRecorder,
  Slider,
  Stepper,
  Table,
  Toast,
  TimePicker,
  ToastRegion,
  TreeSelect,
  UndoBar,
  VesselProvider,
  Fader,
} from './index'

const no = () => {}
const theme = getTheme('palenight', 'dark')

const { look, unseen } = listener()
/** Renders under the pseudo words, does `acts`, and returns the texts that did not come from there. */
function plain(ui: ReactNode, ...acts: (() => void)[]) {
  const view = render(<ConfigProvider labels={PSEUDO}>{ui}</ConfigProvider>)
  const bare = look()
  for (const act of acts) {
    act()
    bare.push(...look())
  }
  view.unmount()
  return [...new Set(bare)]
}
const click = (name: string) => () => fireEvent.click(screen.getByRole('button', { name }))
const opts = [{ value: 'a', label: '[A]' }]

describe('the provider’s words', () => {
  it('fields and pickers', () => {
    const box = () => screen.getByRole('textbox')
    expect(plain(<SearchBar defaultValue="[x]" />)).toEqual([])
    expect(plain(<SecretField value="[secret]" onChange={no} />, click('[secretField.edit]'))).toEqual([])
    expect(plain(<SecretField value="[secret]" onChange={no} defaultEditing />, click('[secretField.show]'))).toEqual(
      [],
    )
    expect(plain(<Stepper />)).toEqual([])
    expect(plain(<NumberField aria-label="[n]" />)).toEqual([])
    expect(plain(<PathField value="" onBrowse={no} />)).toEqual([])
    expect(plain(<PathField value="" dragOver />)).toEqual([])
    expect(plain(<DropArea onClick={no} />)).toEqual([])
    expect(plain(<DropArea state="over" />)).toEqual([])
    expect(plain(<Select options={[]} searchable onBrowse={no} defaultOpen aria-label="[s]" />)).toEqual([])
    const ask = () => void fireEvent.contextMenu(screen.getByText('[area]'))
    expect(plain(<ContextMenu items={[{ label: '[A]' }]}>[area]</ContextMenu>, ask)).toEqual([])
    expect(plain(<Combobox options={[]} aria-label="[c]" defaultOpen />)).toEqual([])
    expect(plain(<Combobox options={[]} loading aria-label="[c]" defaultOpen />)).toEqual([])
    expect(plain(<Combobox options={opts} defaultValue="a" aria-label="[c]" />)).toEqual([])
    const typed = (value: string) => () => {
      fireEvent.change(box(), { target: { value } })
      fireEvent.blur(box())
    }
    const wrong = () => {
      fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '[x]' } })
      fireEvent.blur(screen.getByRole('spinbutton'))
    }
    expect(plain(<NumberField aria-label="[n]" required />, wrong)).toEqual([])
    // Months and weekdays come from the platform, in the locale.
    const date = plain(<DatePicker label="[d]" locale="ja" min="2030-01-01" />, typed('?'), typed('2020/01/01'))
    expect(date.filter((s) => /\p{Script=Latin}/u.test(s))).toEqual([])
    expect(plain(<Calendar locale="ja" />).filter((s) => /\p{Script=Latin}/u.test(s))).toEqual([])
    const latin = (bare: string[]) => bare.filter((s) => /\p{Script=Latin}/u.test(s))
    const time = <TimePicker label="[t]" locale="ja" min="10:00" defaultOpen />
    expect(latin(plain(time, typed('?'), typed('9:00')))).toEqual([])
    const day = (n: number) => () => fireEvent.click(document.querySelectorAll('.vsl-calendar__day')[n] as Element)
    expect(latin(plain(<RangeCalendar locale="ja" />, day(10), day(12)))).toEqual([])
    const end = (i: number, value: string) => () => {
      const half = screen.getAllByRole('textbox')[i] as Element
      fireEvent.change(half, { target: { value } })
      fireEvent.blur(half)
    }
    const range = (
      <DateRangePicker label="[r]" locale="ja" min="2020-01-01" isDayDisabled={(d) => d === '2020-01-05'} defaultOpen />
    )
    const ends = [end(0, '?'), end(0, '2019/1/1'), end(0, '2020/1/3'), end(1, '2020/1/2'), end(1, '2020/1/8')]
    expect(latin(plain(range, ...ends))).toEqual([])
    expect(plain(<Slider />)).toEqual([])
    expect(plain(<RangeSlider label="[r]" />)).toEqual([])
    expect(plain(<Fader label="[v]" readOnly />)).toEqual([])
    expect(plain(<Fader label="[v]" />)).toEqual([])
    expect(plain(<MultiSelect options={[{ value: 'a', label: '[A]' }]} />)).toEqual([])
    expect(plain(<IconGrid icons={[]} onUpload={no} />)).toEqual([])
    const tree = [{ id: 's', name: '[S]', icon: 'folder', total: 1, rows: [{ path: 'a', name: '[A]', warn: true }] }]
    expect(plain(<TreeSelect sections={tree} defaultExpanded={['s']} />)).toEqual([])
  })

  it('a shortcut recorder in all its states', () => {
    const meta = () =>
      fireEvent.keyDown(document.activeElement as Element, { key: 'Meta', code: 'MetaLeft', metaKey: true })
    expect(
      plain(
        <ShortcutRecorder combo={[]} onChange={no} />,
        click('[shortcutRecorder.idle] [shortcutRecorder.record]'),
        meta,
      ),
    ).toEqual([])
    expect(plain(<ShortcutRecorder combo={['[F5]']} onChange={no} />)).toEqual([])
  })

  it('navigation, data and what lies over the page', () => {
    expect(plain(<Pagination count={9} />)).toEqual([])
    expect(plain(<PageDots count={2} />)).toEqual([])
    expect(plain(<PageStrip count={2} page={0} onPageChange={no} onAdd={no} />)).toEqual([])
    expect(plain(<Breadcrumbs path={['[a]', '[b]']} onBack={no} />)).toEqual([])
    // happy-dom lays nothing out: a strip wider than its box, scrolled to the middle.
    const strip = () => screen.getByRole('tablist')
    const wide = () => {
      Object.defineProperties(strip(), { scrollWidth: { value: 300 }, clientWidth: { value: 100 } })
      strip().scrollLeft = 100
      fireEvent.scroll(strip())
    }
    expect(plain(<ScrollableTabs options={opts} />, wide)).toEqual([])
    const columns = [{ key: 'a', title: '[A]', sortable: true }]
    expect(plain(<Table columns={columns} rows={[]} />)).toEqual([])
    expect(plain(<Table columns={columns} rows={[]} loading />)).toEqual([])
    const rows = [{ a: '[1]' }, { a: '[2]' }]
    const sorted = (dir: 'asc' | 'desc') => (
      <Table columns={columns} rows={rows} selectable pageSize={1} defaultSort={{ key: 'a', dir }} />
    )
    expect(plain(sorted('asc'))).toEqual([])
    expect(plain(sorted('desc'))).toEqual([])
    expect(plain(<Alert title="[t]" onClose={no} />)).toEqual([])
    expect(plain(<Toast title="[t]" onClose={no} />)).toEqual([])
    expect(plain(<ToastRegion toaster={createToaster()} />)).toEqual([])
    expect(plain(<Drawer open onClose={no} title="[t]" />)).toEqual([])
    expect(plain(<Dialog open title="[t]" />)).toEqual([])
    const people = (['online', 'away', 'busy', 'offline'] as const).map((s) => <Avatar key={s} name="[x]" status={s} />)
    expect(plain(<AvatarGroup max={2}>{people}</AvatarGroup>).filter((s) => s !== 'X')).toEqual([])
    for (const one of people) expect(plain(one).filter((s) => s !== 'X')).toEqual([])
    expect(plain(<Chip label="[c]" onRemove={no} />)).toEqual([])
    expect(
      plain(
        <Link href="/" external>
          [l]
        </Link>,
      ),
    ).toEqual([])
    expect(plain(<Loader />)).toEqual([])
    expect(plain(<Progress value={1} />)).toEqual([])
  })

  it('the tile grid and its chrome', () => {
    const item = { key: '[t]', x: 0, y: 0, w: 1, h: 1, page: 0 }
    const grid = (it = item) => (
      <GridCanvas
        items={[it, { ...item, key: '[u]', x: 1 }]}
        onChange={no}
        cell={64}
        cols={2}
        rows={1}
        page={0}
        onPageChange={no}
        maxPage={0}
        allowedSizes={() => [
          [1, 1],
          [2, 1],
        ]}
        canRotate={() => true}
        onRemove={no}
        selectedKey="[t]"
        pendingItem={{ w: 3, h: 1 }}
        onDropExternal={no}
        renderTile={() => null}
      />
    )
    const tile = () => document.querySelector('[aria-roledescription]') as HTMLElement
    const key =
      (k: string, o: object = {}) =>
      () =>
        fireEvent.keyDown(tile(), { key: k, ...o })
    expect(plain(grid(), key(' '), key('ArrowRight'), key('Escape'), key(' '), key(' '))).toEqual([])
    expect(plain(grid(), key('ArrowRight', { shiftKey: true }), key('r'))).toEqual([])
    expect(plain(grid({ ...item, w: 2, h: 1 }), key('ArrowLeft', { shiftKey: true }))).toEqual([])
    const area = () => tile().parentElement as HTMLElement
    const over = () => fireEvent.dragOver(area(), { clientX: 0, clientY: 0 })
    expect(plain(grid(), over)).toEqual([])
    expect(plain(grid({ ...item, locked: true } as typeof item), key(' '))).toEqual([])
    expect(
      plain(
        <>
          <RemoveBadge onPress={no} />
          <LockBadge />
          <RotateBadge onPress={no} />
          <RotateBadge disabled />
          <ResizeArrowPair edge="e" vertical={false} outsideFirst canGrow canShrink onHover={no} onPick={no} />
          <UndoBar label="[u]" onUndo={no} />
        </>,
      ),
    ).toEqual([])
  })

  it('…every one of them has been on the page, but for those of a phone', () => {
    const actions = ['moveLeft', 'moveRight', 'moveUp', 'moveDown', 'nextPage', 'previousPage']
    const sizes = ['wider', 'narrower', 'taller', 'shorter', 'longPress', 'doubleTap']
    const states = ['table.ascending', 'table.descending', 'treeSelect.selectAll', 'treeSelect.count']
    const phone = ['notSupported', ...actions, ...sizes].map((w) => `grid.${w}`)
    const strip = ['menu.back', 'pageStrip.moveBack', 'pageStrip.moveForward']
    expect(unseen()).toEqual(['calendar.today', ...phone, 'link.browser', ...strip, ...states])
  })
})

describe('which words win', () => {
  const close = { drawer: { close: 'A' }, searchBar: { clear: 'B' } }
  const names = () => screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))

  it('a component’s own, then the nearest provider’s, word by word', () => {
    render(
      <VesselProvider theme={theme} labels={close}>
        <ConfigProvider labels={{ searchBar: { placeholder: 'C' } }}>
          <SearchBar defaultValue="x" />
          <SearchBar defaultValue="x" labels={{ clear: 'D' }} placeholder="E" />
        </ConfigProvider>
      </VesselProvider>,
    )
    expect(names()).toEqual(['B', 'D'])
    expect(screen.getAllByRole('searchbox').map((b) => b.getAttribute('placeholder'))).toEqual(['C', 'E'])
  })

  it('an `aria-label` that is undefined leaves the default name', () => {
    render(<Loader aria-label={undefined} />)
    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy()
  })

  it('a dialog’s own button texts win over the provider’s', () => {
    render(
      <ConfigProvider labels={{ dialog: { cancel: 'A', confirm: 'B' } }}>
        <Dialog open inline title="t" confirmLabel="Delete" />
      </ConfigProvider>,
    )
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['A', 'Delete'])
  })

  it('locale: the provider’s, unless the component has its own; ConfigProvider adds no element', () => {
    const month = () => [...document.querySelectorAll('.vsl-calendar__title')].map((m) => m.textContent)
    const { container } = render(
      <ConfigProvider locale="de">
        <Calendar defaultValue="2030-03-05" />
        <ConfigProvider labels={{}}>
          <Calendar defaultValue="2030-03-05" />
          <Calendar defaultValue="2030-03-05" locale="fr" />
        </ConfigProvider>
      </ConfigProvider>,
    )
    expect(month()).toEqual(['März 2030', 'März 2030', 'mars 2030'])
    expect(container.children).toHaveLength(3)
  })

  it('a provider that also sets a theme passes the words above it on', () => {
    const onClose = vi.fn()
    render(
      <VesselProvider theme={theme} labels={close}>
        <VesselProvider theme={theme}>
          <Drawer open onClose={onClose} title="t" />
        </VesselProvider>
      </VesselProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'A' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
