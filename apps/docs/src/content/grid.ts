import type { DocPage } from './types'

// The tile the examples draw: any component of yours goes there.
const TILE = `const Tile = ({ name, hover }) => (
  <View bg={hover ? 's3' : 's2'} radius={18} padding={12} width="100%" height="100%">
    <Text variant="label">{name}</Text>
  </View>
)`

export const GRID: DocPage[] = [
  {
    slug: 'grid-canvas',
    title: 'GridCanvas',
    group: 'Grid',
    summary: 'A paged grid of tiles to drag, resize, turn and remove, with a mouse, a finger or the keyboard.',
    imports: ['GridCanvas'],
    api: ['GridCanvas'],
    demos: [
      {
        title: 'Basics',
        text: 'Drag a tile, or hold it for half a second. Click one to select it, then use the pads on its edges to resize it. Items are `{ key, x, y, w, h }` in whole cells; `onChange` gets the whole layout with every collision already resolved. A `locked` tile stays where it is. A tile is drawn again only when its item, state or size changes; if the grid’s parent renders often, keep `renderTile` stable with `useCallback`.',
        code: `${TILE}

function Demo() {
  const [items, setItems] = useState([
    { key: 'Clock', x: 0, y: 0, w: 2, h: 1 },
    { key: 'Notes', x: 2, y: 0, w: 1, h: 2 },
    { key: 'Lights', x: 0, y: 1, w: 1, h: 1 },
    { key: 'Pinned', x: 3, y: 0, w: 1, h: 1, locked: true },
  ])
  const [selected, setSelected] = useState(null)
  return (
    <GridCanvas
      items={items} onChange={setItems}
      cell={76} cols={4} rows={3}
      page={0} onPageChange={() => {}} maxPage={0}
      allowedSizes={() => [[1, 1], [2, 1], [1, 2], [2, 2]]}
      canRotate={() => true}
      selectedKey={selected} onSelect={setSelected}
      onRemove={(key) => setItems(items.filter((i) => i.key !== key))}
      renderTile={(item, state) => <Tile name={item.key} hover={state.hover} />}
    />
  )
}`,
        center: true,
      },
      {
        title: 'Collision rules',
        text: '`rules` says what a drop does to the tiles in its way. Switch the built-in ones and add your own: a rule that returns false refuses the drop, and the landing ghost turns red. Here the top row is reserved and a page takes at most five tiles.',
        code: `${TILE}
const rules = {
  push: false, // only trade places, never shove other tiles aside
  custom: [keepClear({ x: 0, y: 0, w: 4, h: 1 }), maxPerPage(5)],
}

function Demo() {
  const [items, setItems] = useState([
    { key: 'A', x: 0, y: 1, w: 1, h: 1 },
    { key: 'B', x: 1, y: 1, w: 1, h: 1 },
    { key: 'C', x: 2, y: 1, w: 2, h: 1 },
  ])
  return (
    <GridCanvas
      items={items} onChange={setItems} rules={rules}
      cell={76} cols={4} rows={3}
      page={0} onPageChange={() => {}} maxPage={0}
      allowedSizes={() => [[1, 1], [2, 1]]}
      renderTile={(item, state) => <Tile name={item.key} hover={state.hover} />}
    />
  )
}`,
        center: true,
      },
      {
        title: 'Pages',
        text: 'A page is `rows` rows tall, and a tile sits on page `floor(y / rows)`. Hold a dragged tile past the left or right edge to turn the page. `contentPages` counts the pages in use; letting `maxPage` go one further opens a fresh one.',
        code: `${TILE}

function Demo() {
  const [items, setItems] = useState([
    { key: 'One', x: 0, y: 0, w: 2, h: 1 },
    { key: 'Two', x: 2, y: 1, w: 1, h: 1 },
    { key: 'Next page', x: 1, y: 2, w: 2, h: 1 },
  ])
  const [page, setPage] = useState(0)
  const pages = contentPages(items, 2)
  return (
    <Stack gap={16} align="center">
      <GridCanvas
        items={items} onChange={setItems}
        cell={76} cols={4} rows={2}
        page={page} onPageChange={setPage} maxPage={pages}
        allowedSizes={() => [[1, 1], [2, 1]]}
        renderTile={(item, state) => <Tile name={item.key} hover={state.hover} />}
      />
      <Row gap={8}>
        <IconButton icon="chevron_left" title="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)} />
        <Text variant="label">Page {page + 1}</Text>
        <IconButton icon="chevron_right" title="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)} />
      </Row>
    </Stack>
  )
}`,
        center: true,
      },
      {
        title: 'Dragging in from outside',
        text: 'Give `pendingItem` the size of what is being dragged and place it in `onDropExternal`. The ghost is red where the rules refuse the drop; core `dropNew` returns null there, so you can put the tile somewhere free instead.',
        code: `${TILE}

function Demo() {
  const [items, setItems] = useState([{ key: 'Pinned', x: 1, y: 0, w: 1, h: 1, locked: true }])
  const [dragging, setDragging] = useState(null)
  return (
    <Stack gap={16} align="center">
      <View draggable bg="pc" radius={14} padding="10px 16px"
        onDragStart={(e) => { e.dataTransfer.setData('text', 'tile'); setDragging({ w: 1, h: 1 }) }}
        onDragEnd={() => setDragging(null)}>
        Drag me onto the grid
      </View>
      <GridCanvas
        items={items} onChange={setItems}
        cell={76} cols={4} rows={2}
        page={0} onPageChange={() => {}} maxPage={0}
        allowedSizes={() => [[1, 1]]}
        pendingItem={dragging}
        onDropExternal={(x, y) => {
          const next = dropNew({ key: 'New ' + items.length, x, y, w: 1, h: 1 }, items, 4, 2)
          if (next) setItems(next)
        }}
        renderTile={(item, state) => <Tile name={item.key} hover={state.hover} />}
      />
    </Stack>
  )
}`,
        center: true,
      },
    ],
    a11y: [
      'One tab stop: arrows move between tiles, Enter selects.',
      'Space picks a tile up; arrows move it, Page Up and Page Down change page, Space drops it, Escape puts it back.',
      'Shift with arrows resizes, R turns, Delete removes. Each step is announced.',
      'Name the grid with `aria-label`. What it says and the names of the badges are in `labels`.',
    ],
  },
  {
    slug: 'grid-view',
    title: 'GridView',
    group: 'Grid',
    platform: 'native',
    summary: 'The same grid for React Native: swipe between pages, hold a tile to drag it, pull a pad to resize it.',
    entry: '@vessel-ui/native/grid',
    imports: ['GridView', 'usePager', 'PageDots', 'EdgeCue'],
    api: ['GridView', 'PageDots', 'EdgeCue'],
    demos: [
      {
        title: 'Basics',
        text: '`usePager` holds the page and goes to `GridView`, `EdgeCue` (the glow while a tile waits at the edge) and `PageDots`, which you place yourself. `onCommit` gets one move or resize: resolve it with core `previewMove`, or ask your backend and return false to refuse. Keep `renderTile` stable with `useCallback` if the parent renders often: then only the tiles that changed are drawn again. The demo app has it running.',
        code: `import { useState } from 'react'
import { Text, View } from 'react-native'
import { previewMove } from '@vessel-ui/core'
import { useT } from '@vessel-ui/native'
import { EdgeCue, GridView, PageDots, usePager } from '@vessel-ui/native/grid'

export function Dashboard() {
  const t = useT()
  const [items, setItems] = useState([
    { key: 'clock', x: 0, y: 0, w: 2, h: 1 },
    { key: 'lights', x: 2, y: 0, w: 1, h: 1 },
  ])
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const pager = usePager({ items, rows: 6, landscape: false, editing })
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <EdgeCue t={t} pager={pager} />
      <GridView
        t={t}
        items={items}
        pager={pager}
        cols={4}
        rows={6}
        cell={76}
        editing={editing}
        selectedKey={selected}
        onSelect={setSelected}
        allowedSizes={() => [[1, 1], [2, 1], [2, 2]]}
        onCommit={(key, box) => {
          const { layout, valid } = previewMove(items, key, box, 4, 6)
          if (valid) setItems(layout)
          return valid
        }}
        onLongPressEmpty={() => setEditing(true)}
        renderTile={(item) => <Text style={{ color: t.on }}>{item.key}</Text>}
      />
      <PageDots t={t} count={pager.totalPages} page={pager.page} onPageChange={pager.goToPage} />
    </View>
  )
}`,
      },
    ],
    a11y: [
      'In edit mode each tile is one button. Its screen-reader actions move it a cell or a page, resize, turn and remove it, and the new place is announced.',
      'In view mode a tile that takes taps is a button with its own text; the long press and the double tap are actions. Return false from `canActivate` for a tile with controls of its own.',
      'A hardware keyboard works too: arrows move a tile in edit mode, Shift with arrows resizes, R turns, Delete removes, Enter activates.',
      'Name tiles and translate the actions through `labels`: `tile`, `moveLeft`, `wider`, `at` and the rest.',
      'With "reduce motion" on, tiles do not wiggle.',
    ],
  },
]
