// The page gestures.mjs opens: one case per `?case=`. What a case reports stands in #out, as JSON.
import {
  Button,
  DatePicker,
  DropArea,
  Menu,
  ContextMenu,
  DateRangePicker,
  type DayRange,
  createToaster,
  Dialog,
  Drawer,
  getTheme,
  GridCanvas,
  type GridItem,
  PageStrip,
  ScrollableTabs,
  Segmented,
  Slider,
  Table,
  Tabs,
  TextField,
  ToastRegion,
  TimePicker,
  Tooltip,
  UndoBar,
  VesselProvider,
  Fader,
} from '@vessel-ui/web'
import { type ReactNode, useState } from 'react'
import { createRoot } from 'react-dom/client'

const toaster = createToaster()

function Page({ out, children }: { out: unknown; children: ReactNode }) {
  return (
    <div style={{ padding: 16, height: 3000 }}>
      <output id="out">{JSON.stringify(out)}</output>
      {children}
    </div>
  )
}

function Dates() {
  const [stay, setStay] = useState<DayRange>(['2026-03-10', '2026-03-13'])
  const [time, setTime] = useState('14:30')
  return (
    <Page out={{ stay, time }}>
      <div style={{ display: 'grid', gap: 16, width: 'min(288px, 100%)', marginTop: 40 }}>
        <DateRangePicker id="stay" label="Stay" locale="de" value={stay} onChange={setStay} />
        <TimePicker id="time" label="Time" locale="en-US" value={time} onChange={setTime} />
        <div id="narrow" style={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <DateRangePicker locale="de" defaultValue={['2026-03-10', '2026-03-13']} />
        </div>
      </div>
    </Page>
  )
}

function Sliders() {
  const [slider, setSlider] = useState(50)
  const [fader, setFader] = useState(50)
  const [ends, setEnds] = useState(0)
  return (
    <Page out={{ slider, fader, ends }}>
      <Slider id="slider" aria-label="Size" value={slider} onChange={setSlider} onChangeEnd={() => setEnds(ends + 1)} />
      <Fader id="fader" label="Volume" value={fader} onChange={setFader} />
    </Page>
  )
}

function Dialogs() {
  const [dialog, setDialog] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [undone, setUndone] = useState(0)
  return (
    <Page out={{ dialog, drawer, undone }}>
      <Button onClick={() => setDialog(true)}>Open</Button>
      <Dialog open={dialog} title="Dialog" onClose={() => setDialog(false)}>
        <Button
          onClick={() =>
            toaster.show({
              title: 'Saved',
              duration: 30,
              action: { label: 'Undo', onClick: () => setUndone((n) => n + 1) },
            })
          }
        >
          Toast
        </Button>
        <Button onClick={() => setDrawer(true)}>Drawer</Button>
        <Tooltip label="Hint">
          <Button>Hinted</Button>
        </Tooltip>
        <Drawer open={drawer} title="Drawer" onClose={() => setDrawer(false)}>
          In the drawer
        </Drawer>
      </Dialog>
      <ToastRegion toaster={toaster} />
    </Page>
  )
}

const START: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 1, h: 1 },
  { key: 'b', x: 1, y: 0, w: 1, h: 1 },
]
function Grid() {
  const [items, setItems] = useState(START)
  const [selected, setSelected] = useState<string | null>(null)
  const [dialog, setDialog] = useState(false)
  const grid = (
    <GridCanvas
      items={items}
      onChange={setItems}
      onSelect={setSelected}
      cell={64}
      cols={4}
      rows={4}
      page={0}
      maxPage={0}
      onPageChange={() => {}}
      allowedSizes={() => [[1, 1]]}
      renderTile={(i) => <span>{i.key}</span>}
    />
  )
  return (
    <Page out={{ a: items.filter((i) => i.key === 'a').map((i) => [i.x, i.y])[0], selected, dialog }}>
      <Button onClick={() => setDialog(true)}>Open</Button>
      {dialog ? (
        <Dialog open title="Grid" width={360} onClose={() => setDialog(false)}>
          {grid}
        </Dialog>
      ) : (
        grid
      )}
    </Page>
  )
}

/** A grid that keeps its page, in an app that takes 200 ms to save a drop. */
function Pages() {
  const [items, setItems] = useState(START)
  return (
    <Page out={{ b: items.filter((i) => i.key === 'b').map((i) => [i.x, i.y])[0] }}>
      <GridCanvas
        items={items}
        onChange={(next) => setTimeout(() => setItems(next), 200)}
        cell={64}
        cols={4}
        rows={2}
        allowedSizes={() => []}
        renderTile={(i) => <span>{i.key}</span>}
      />
    </Page>
  )
}

/** A board at half its size, with a live tile, everything a tile's buttons do, and a thing to drag in from outside. */
function Board() {
  const [items, setItems] = useState<GridItem[]>([...START, { key: 'live', x: 0, y: 1, w: 2, h: 1 }])
  const [selected, setSelected] = useState<string | null>(null)
  const [pending, setPending] = useState<{ w: number; h: number } | null>(null)
  const [pressed, setPressed] = useState(0)
  const [dropped, setDropped] = useState<number[] | null>(null)
  const boxes = Object.fromEntries(items.map((i) => [i.key, [i.x, i.y, i.w, i.h]]))
  return (
    <Page out={{ ...boxes, selected, pressed, dropped }}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a thing to drag with the mouse alone */}
      <div draggable id="new" onDragStart={() => setPending({ w: 2, h: 1 })} onDragEnd={() => setPending(null)}>
        A new tile
      </div>
      <div style={{ transform: 'scale(0.5)', transformOrigin: '0 0' }}>
        <GridCanvas
          items={items}
          onChange={setItems}
          selectedKey={selected}
          onSelect={setSelected}
          onRemove={(key) => setItems(items.filter((i) => i.key !== key))}
          cell={150}
          cols={4}
          rows={4}
          allowedSizes={() => [
            [1, 1],
            [2, 1],
          ]}
          liveTile={(i) => i.key === 'live'}
          pendingItem={pending}
          onDropExternal={(x, y) => setDropped([x, y])}
          renderTile={(i) =>
            i.key === 'live' ? (
              <div>
                <input aria-label="Name" style={{ width: 120, height: 40 }} />
                <button type="button" onClick={() => setPressed((n) => n + 1)} style={{ width: 120, height: 40 }}>
                  Press
                </button>
              </div>
            ) : (
              <span>
                {i.key}
                {i.key === 'b' && (
                  <button type="button" onClick={() => setPressed((n) => n + 1)}>
                    Still
                  </button>
                )}
              </span>
            )
          }
        />
      </div>
    </Page>
  )
}

/** A long table; every tenth row is higher, and only the texts far down are long. */
const LINES = Array.from({ length: 5000 }, (_, i) => ({
  id: i,
  name: `Line ${i}${i % 10 === 5 ? ' has a longer text than the others and so it takes more than one row of the page here' : ''}`,
  kind: i > 2000 ? 'something longer' : 'short',
}))
function Lines() {
  const [selected, setSelected] = useState<string[]>([])
  const [pressed, setPressed] = useState<number | null>(null)
  const [rows, setRows] = useState(LINES)
  const [width, setWidth] = useState(360)
  return (
    <Page out={{ selected, pressed }}>
      <button type="button" onClick={() => setRows([{ id: -1, name: 'New', kind: 'short' }, ...rows])}>
        Add
      </button>
      <button type="button" onClick={() => setRows(rows.slice(10))}>
        Drop
      </button>
      <button type="button" onClick={() => setRows(LINES.filter((l) => l.id % 10 === 5).slice(0, 100))}>
        High
      </button>
      <button type="button" onClick={() => setRows([...rows, { id: -2, name: 'Last', kind: 'short' }])}>
        Append
      </button>
      <button type="button" onClick={() => setWidth(300)}>
        Narrow
      </button>
      <Table
        aria-label="Lines"
        width={width}
        maxHeight={400}
        selectable
        {...{ rows, selected }}
        columns={[
          { key: 'name', title: 'Name', sortable: true },
          { key: 'kind', title: 'Kind' },
        ]}
        onSelectedChange={setSelected}
        onRowClick={(r) => setPressed(r.id)}
      />
    </Page>
  )
}

function Strip() {
  const [order, setOrder] = useState([0, 1, 2, 3])
  return (
    <Page out={{ order }}>
      <PageStrip
        count={4}
        page={0}
        onPageChange={() => {}}
        onMove={(from, to) => {
          const next = [...order]
          next.splice(to, 0, ...next.splice(from, 1))
          setOrder(next)
        }}
      />
    </Page>
  )
}

const MANY = ['Overview', 'Appearance', 'Notifications', 'Permissions', 'Integrations'].map((label) => ({
  value: label,
  label,
}))
function Narrow() {
  const [tab, setTab] = useState('Overview')
  return (
    <Page out={{ tab }}>
      <Tabs aria-label="Tabs" options={MANY} value={tab} onChange={setTab} />
      <Segmented aria-label="Segmented" options={MANY} defaultValue="Integrations" />
      <Tabs aria-label="Full" fullWidth options={MANY.slice(0, 2)} defaultValue="Overview" />
      <TextField label="Name" />
      {/* Hung at the middle of a small thing, as apps do. */}
      <div style={{ position: 'relative', width: 90, height: 60 }}>
        <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
          <UndoBar label="Clock removed" onUndo={() => {}} />
        </div>
      </div>
      <UndoBar label="A tile with a name that no phone has room for in one line removed" onUndo={() => {}} />
    </Page>
  )
}

function Scrolled() {
  return (
    <Page out={{}}>
      <ScrollableTabs aria-label="Tabs" options={MANY} />
    </Page>
  )
}

const MORE = [
  { label: 'Copy' },
  { label: 'Export', items: [{ label: 'PNG' }, { label: 'More', items: [{ label: 'SVG' }] }] },
  { label: 'Paste' },
]
function Menus() {
  const [pressed, setPressed] = useState(0)
  return (
    <Page out={{ pressed }}>
      <ContextMenu items={MORE} id="area" width={300}>
        <Button onClick={() => setPressed((n) => n + 1)}>Photo</Button>
        <div style={{ height: 200 }}>text</div>
      </ContextMenu>
    </Page>
  )
}

/** A form with a date in it, a place for files that is off, and a menu whose items go. */
function Forms() {
  const [sent, setSent] = useState<string[]>([])
  const [names, setNames] = useState(['One', 'Two', 'Three'])
  const [files, setFiles] = useState(0)
  return (
    <Page out={{ sent, files }}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setSent([...sent, String(new FormData(e.currentTarget).get('day'))])
        }}
      >
        <DatePicker id="day" name="day" label="Day" locale="en-GB" />
        <Button type="submit">Send</Button>
      </form>
      <DropArea id="off" title="Off" state="disabled" onFiles={() => setFiles(files + 1)} />
      <DropArea id="on" title="On" onFiles={() => setFiles(files + 1)} />
      <Menu items={names.map((label) => ({ label, onClick: () => setNames(names.filter((n) => n !== label)) }))} />
    </Page>
  )
}

const CASES: Record<string, () => ReactNode> = {
  Dates,
  Menus,
  Scrolled,
  Sliders,
  Dialogs,
  Forms,
  Grid,
  Pages,
  Board,
  Lines,
  Strip,
  Narrow,
}
const Case = CASES[new URLSearchParams(location.search).get('case') ?? ''] ?? Sliders
createRoot(document.getElementById('root') as HTMLElement).render(
  <VesselProvider theme={getTheme('palenight', 'light')}>
    <Case />
  </VesselProvider>,
)
