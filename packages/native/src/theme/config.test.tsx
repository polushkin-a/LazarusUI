// An app's own words and language, set once in the provider, reach every word the controls write themselves.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createToaster, getTheme } from '@unspoken/vessel-ui-core'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { listener, PSEUDO } from '../../../core/test/pseudo'
import { layout } from '../../vite/layout'
import { PageDots } from '../grid'
import {
  Alert,
  Avatar,
  AvatarGroup,
  Breadcrumbs,
  Calendar,
  Chip,
  Combobox,
  ContextMenu,
  DatePicker,
  DateRangePicker,
  Dialog,
  Drawer,
  DropArea,
  IconGrid,
  Link,
  Loader,
  LockBadge,
  Menu,
  MultiSelect,
  NumberField,
  PageStrip,
  Pagination,
  PathField,
  Progress,
  RangeCalendar,
  RangeSlider,
  RemoveBadge,
  RotateBadge,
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
} from '../index'

const no = () => {}
const t = getTheme('palenight', 'dark')
const { look, unseen } = listener()
/** Renders under the pseudo words, does `acts`, and returns the texts that did not come from there. */
function plain(ui: ReactNode, ...acts: (() => void)[]) {
  const view = render(
    <VesselProvider theme={t} labels={PSEUDO} locale="ja">
      {ui}
    </VesselProvider>,
  )
  const bare = look()
  for (const one of acts) {
    act(one)
    bare.push(...look())
  }
  view.unmount()
  return [...new Set(bare)]
}
const latin = (s: string) => /\p{Script=Latin}/u.test(s)
const click = (name: string) => () => void fireEvent.click(screen.getByRole('button', { name, hidden: true }))
const opts = [{ value: 'a', label: '[A]' }]

describe('the provider’s words', () => {
  it('fields and pickers', () => {
    expect(plain(<SearchBar value="[x]" onChange={no} />)).toEqual([])
    expect(plain(<SearchBar value="" onChange={no} />)).toEqual([])
    expect(plain(<SecretField value="[s]" onChange={no} />, click('[secretField.edit]'))).toEqual([])
    expect(plain(<SecretField value="[s]" onChange={no} defaultEditing />, click('[secretField.show]'))).toEqual([])
    expect(plain(<Stepper value={1} onChange={no} />)).toEqual([])
    expect(plain(<NumberField aria-label="[n]" />)).toEqual([])
    expect(plain(<PathField value="" onBrowse={no} />)).toEqual([])
    expect(plain(<PathField value="" dragOver />)).toEqual([])
    expect(plain(<DropArea onClick={no} />)).toEqual([])
    expect(plain(<DropArea state="over" />)).toEqual([])
    expect(
      plain(<Select value="" placeholder="[p]" options={[]} onChange={no} searchable onBrowse={no} defaultOpen />),
    ).toEqual([])
    expect(plain(<Combobox options={[]} label="[c]" defaultOpen />)).toEqual([])
    expect(plain(<Combobox options={[]} loading label="[c]" defaultOpen />)).toEqual([])
    expect(plain(<Combobox options={opts} defaultValue="a" label="[c]" />)).toEqual([])
    const typed = (value: string) => () => {
      const box = document.querySelector('input') as HTMLInputElement
      fireEvent.change(box, { target: { value } })
      fireEvent.blur(box)
    }
    expect(plain(<DatePicker label="[d]" min="2030-01-01" />, typed('?'), typed('2020/01/01'))).toEqual([])
    expect(plain(<Calendar />).filter(latin)).toEqual([])
    expect(plain(<TimePicker label="[t]" min="10:00" />, typed('?'), typed('9:00'))).toEqual([])
    const day = (n: number) => () => {
      const grid = document.querySelectorAll('[aria-pressed]')
      fireEvent.click(grid[n] as Element)
    }
    expect(plain(<RangeCalendar />, day(10), day(12)).filter(latin)).toEqual([])
    const end = (i: number, value: string) => () => {
      const half = document.querySelectorAll('input')[i] as Element
      fireEvent.change(half, { target: { value } })
      fireEvent.blur(half)
    }
    const range = <DateRangePicker label="[r]" min="2020-01-01" isDayDisabled={(d) => d === '2020-01-05'} />
    const ends = [end(0, '?'), end(0, '2019/1/1'), end(0, '2020/1/3'), end(1, '2020/1/2'), end(1, '2020/1/8')]
    expect(plain(range, ...ends)).toEqual([])
    expect(plain(<Slider min={0} max={9} value={1} display="1" onChange={no} />)).toEqual([])
    expect(plain(<RangeSlider label="[r]" />)).toEqual([])
    expect(plain(<Fader label="[v]" value={1} readOnly />)).toEqual([])
    expect(plain(<Fader label="[v]" value={1} onChange={no} />)).toEqual([])
    expect(plain(<MultiSelect options={[{ value: 'a', label: '[A]' }]} value={[]} onChange={no} />)).toEqual([])
    const measured = () => layout(document.querySelector('[role="radiogroup"] > div') as HTMLElement, 320, 200)
    expect(plain(<IconGrid icons={[]} value="" onChange={no} onUpload={no} />, measured)).toEqual([])
    const row = { path: 'a', name: '[A]', warn: true }
    const tree = [{ id: 's', name: '[S]', icon: 'folder', total: 1, rows: [row] }]
    expect(plain(<TreeSelect sections={tree} defaultExpanded={['s']} />)).toEqual([])
  })

  it('a shortcut recorder in all its states', () => {
    const meta = () => void fireEvent.keyDown(document, { key: 'Meta', code: 'MetaLeft', metaKey: true })
    expect(plain(<ShortcutRecorder combo={[]} onChange={no} />, click('[shortcutRecorder.record]'), meta)).toEqual([])
    expect(plain(<ShortcutRecorder combo={['[F5]']} onChange={no} />)).toEqual([])
  })

  it('navigation, data and what lies over the page', () => {
    expect(plain(<Pagination count={9} />)).toEqual([])
    expect(plain(<PageStrip count={2} page={0} onPageChange={no} onAdd={no} />)).toEqual([])
    expect(plain(<Breadcrumbs path={['[a]', '[b]']} onBack={no} />)).toEqual([])
    const columns = [{ key: 'a', title: '[A]', sortable: true }]
    expect(plain(<Table columns={columns} rows={[]} />)).toEqual([])
    expect(plain(<Table columns={columns} rows={[]} loading />)).toEqual([])
    for (const dir of ['asc', 'desc'] as const) {
      const rows = [{ a: '[1]' }, { a: '[2]' }]
      const table = <Table columns={columns} rows={rows} selectable pageSize={1} defaultSort={{ key: 'a', dir }} />
      expect(plain(table)).toEqual([])
    }
    expect(plain(<Alert title="[t]" onClose={no} />)).toEqual([])
    expect(plain(<Toast title="[t]" onClose={no} />)).toEqual([])
    expect(plain(<ToastRegion toaster={createToaster()} />)).toEqual([])
    expect(plain(<Drawer open onClose={no} title="[t]" />)).toEqual([])
    expect(plain(<Dialog open title="[t]" />)).toEqual([])
    const people = (['online', 'away', 'busy', 'offline'] as const).map((s) => <Avatar key={s} name="[x]" status={s} />)
    expect(plain(<AvatarGroup max={2}>{people}</AvatarGroup>).filter((s) => s !== 'X')).toEqual([])
    for (const one of people) expect(plain(one).filter((s) => s !== 'X')).toEqual([])
    expect(plain(<Chip label="[c]" />)).toEqual([])
    expect(
      plain(
        <Link href="/" external>
          [l]
        </Link>,
      ),
    ).toEqual([])
    expect(plain(<Loader />)).toEqual([])
    const more = [{ label: '[more]', items: [{ label: '[A]' }] }]
    const into = () => void fireEvent.click(screen.getByRole('menuitem'))
    expect(plain(<Menu items={more} />, into)).toEqual([])
    const area = <span>[area]</span>
    const ask = () => void fireEvent.contextMenu(screen.getByText('[area]'), { clientX: 9 })
    expect(plain(<ContextMenu items={more}>{area}</ContextMenu>, ask)).toEqual([])
    expect(plain(<Progress value={1} />)).toEqual([])
  })
  it('the tile grid’s chrome', () => {
    expect(
      plain(
        <>
          <PageDots t={t} count={2} page={0} onPageChange={no} />
          <RemoveBadge t={t} />
          <LockBadge t={t} />
          <RotateBadge t={t} />
          <UndoBar t={t} label="[u]" onUndo={no} />
        </>,
      ),
    ).toEqual([])
  })

  it('…every one of them has been on the page, but for the grid’s (see tileA11y.test) and those of the web', () => {
    const web = ['breadcrumbs.nav', 'chip.remove', 'link.newTab', 'numberField.format', 'toastRegion.name']
    // The actions of a section and of a card, which react-native-web keeps off the page, what is said and not shown
    // (see timerange.test), and the arrows of a strip that is too narrow.
    const rest = [
      'pageStrip.moveBack',
      'pageStrip.moveForward',
      'rangeCalendar.pickEnd',
      'scrollableTabs.scrollBack',
      'scrollableTabs.scrollForward',
      'treeSelect.selectAll',
    ]
    expect(unseen().filter((w) => !w.startsWith('grid.'))).toEqual([...web, ...rest].sort())
  })
})

it('a component’s own words win, then those of the nearest provider; a theme further down keeps them', () => {
  const month = () => screen.getAllByText(/2030/).map((m) => m.textContent)
  const onClose = vi.fn()
  render(
    <VesselProvider theme={t} locale="de" labels={{ drawer: { close: 'A' }, searchBar: { clear: 'B' } }}>
      <VesselProvider theme={t} labels={{ searchBar: { placeholder: 'C' } }}>
        <SearchBar value="x" onChange={no} />
        <SearchBar value="x" onChange={no} labels={{ clear: 'D' }} placeholder="E" />
        <Calendar defaultValue="2030-03-05" />
        <Calendar defaultValue="2030-03-05" locale="fr" />
        <Drawer open onClose={onClose} title="t" />
      </VesselProvider>
    </VesselProvider>,
  )
  const inputs = [...document.querySelectorAll('input')].map((i) => i.placeholder)
  expect(inputs).toEqual(['C', 'E'])
  expect(month()).toEqual(['März 2030', 'Mars 2030'])
  for (const name of ['B', 'D']) expect(screen.getByRole('button', { name, hidden: true })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'A', hidden: true }))
  expect(onClose).toHaveBeenCalled()
})
