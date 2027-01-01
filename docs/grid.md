# The grid

A paged board of tiles to drag, resize, turn and remove: `GridView` for React Native
(`@unspoken/vessel-ui-native/grid`) and `GridCanvas` for React DOM (`@unspoken/vessel-ui`). Both ask one engine in
`@unspoken/vessel-ui-core` where a tile lands, so a drop ends the same way under a finger and under a mouse.

Model: items are `{ key, x, y, w, h }` in **absolute** cells; a page is `rows` rows, an item's page is
`floor(y / rows)`.

## `GridView` (React Native) — `@unspoken/vessel-ui-native/grid`

```tsx
function Board({ t, editing }) {
  const [items, setItems] = useState(start)
  const [selected, setSelected] = useState(null)
  const pager = usePager({ items, rows: 8, landscape: false, editing })
  return (
    <>
      <GridView
        t={t}
        items={items}
        pager={pager}
        cols={4}
        rows={8}
        cell={64}
        editing={editing}
        selectedKey={selected}
        onSelect={setSelected}
        allowedSizes={(it) => SIZES[it.kind]}
        rules={rules} // optional, see Collision rules
        onCommit={(key, box) => {
          const { layout, valid } = previewMove(items, key, box, 4, 8, rules)
          if (valid) setItems(layout)
          return valid // false: the tile glides back
        }}
        onRemove={(key) => setItems(items.filter((it) => it.key !== key))}
        onActivate={(it, hold) => open(it, hold)} // a tap or a hold outside edit mode
        renderTile={drawTile} // (item, { width, height }) => …, the same function between renders
      />
      <PageDots t={t} count={pager.totalPages} page={pager.page} onPageChange={pager.goToPage} />
    </>
  )
}
```

More: `onFeedback` (haptics), `onLongPressEmpty` (start editing), `busy` (an edit is on its way: the grid waits), and
`<EdgeCue t={t} pager={pager} />`, a glow at the edge that is about to flip the page.

View mode: swipe between pages, tap / hold a tile. Edit mode: wiggle, ✕, long press to drag (the tile lifts over a
green ghost; at the screen edge the page flips), tap to select, drag a pad on an edge to resize in whole cells.
`usePager` is headless: put the dots and the edge glow wherever you like; `goToPage` goes up to one blank page past
the last (an "add page" button), as a drag held at the edge does.

Each tile is one stop for a screen reader and a hardware keyboard: moving, resizing, turning and removing are its
accessibility actions, with the result announced. Name the tiles and translate those texts through `labels`.

## `GridCanvas` (React DOM)

```tsx
;<GridCanvas
  items={items}
  onChange={setItems}
  rules={rules} // optional — see Collision rules
  cell={64}
  cols={4}
  rows={8}
  page={page}
  onPageChange={setPage}
  maxPage={contentPages(items, 8)}
  allowedSizes={(it) => SIZES[it.kind]}
  selectedKey={sel}
  onSelect={setSel}
  onRemove={remove}
  onActivate={fire}
  flipZone={() => frameRef.current}
  pendingItem={dragging} // the size being dragged in: its ghost is red where the rules refuse it
  onDropExternal={(x, y) => add(x, y)} // drag in from outside (HTML5 DnD)
  renderTile={drawTile} // (item, { hover, width, height }) => …, the same function between renders
/>
```

Always editable: click to select (pads → the mouse over one, or a tap on it, shows its arrows, a click steps), hold 500
ms or move 5px to drag (the tile moves to the browser's top layer, so it is never clipped, keeps its theme and survives
a page change; the ghost is green / red "No room"), hold past the `flipZone` edge to flip the page, Ctrl-click (⌘ on a
Mac) to activate. The canvas can be scaled with CSS — pointer deltas are divided by the on-screen scale. For native
tiles inside, wrap them in `<TileStateContext.Provider value={{ hover: s.hover }}>`.

## Collision rules

What a drop does to the tiles in its way is a `CollisionRules` object, given to `GridView` / `GridCanvas` as `rules`
and to `previewMove` / `dropNew` — every field optional, the defaults are what a grid does without it:

| rule            | default  | what it does                                                                                                |
| --------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `swap`          | `true`   | one tile in the way trades places with the dragged one when it fits where that came from                    |
| `push`          | `true`   | tiles in the way step aside to their nearest free cells; off, a drop onto a tile is refused unless it swaps |
| `compact`       | `'auto'` | close the gaps a drop leaves: only when that saves a page, `'always'`, or `'never'`                         |
| `respectLocked` | `true`   | a drop that would shift a `locked` tile is refused                                                          |
| `custom`        | `[]`     | rules of your own, `(ctx) => boolean`: false refuses the drop (the red "No room" ghost)                     |

A custom rule sees the tile at its new place and size (`moved`), where it came from (`from`), the layout before and
the one the built-in rules leave (`before`, `after`), and `cols`, `rows`. Ready-made: `maxPerPage(n)` (a drop may
not leave a page fuller than `n`), `keepClear(area)` (a reserved page-local zone), `maxSize(w, h)`.

```ts
import { type CollisionRules, keepClear, maxPerPage } from '@unspoken/vessel-ui-core'

const rules: CollisionRules<Item> = {
  push: false, // only swaps — never shove other tiles around
  custom: [
    maxPerPage(8),
    keepClear({ x: 0, y: 0, w: 4, h: 1 }), // the top row of every page stays empty
    ({ moved }) => moved.kind !== 'chart' || moved.w >= 2, // a rule of your own
  ],
}
```

The grids use the rules everywhere a tile can move: the live preview and the drop, the resize arrows and pads (a
step a rule refuses is not offered), the ↻ turn, and the keyboard ("No room here"). `GridCanvas` commits the
previewed layout itself; with `GridView` commit `previewMove(items, key, box, cols, rows, rules).layout` (return
false when `valid` is false and the tile glides back).

## What is in a tile

While the grid is edited, a tile is one button: a press selects it, and nothing in it can be pressed or reached with
Tab. `liveTile` says which tiles keep their own controls. In `GridCanvas` the text of a tile is still there for a
screen reader; in `GridView` the tile is read by its name.

## Speed

A tile is drawn again only when its own item, state or size changes. Give `renderTile` a function that stays the same
between renders (`useCallback`, or one outside the component), and keep the objects of the tiles that didn't change.
A tile that shows live data reads it itself, from a store or a context.

## The engine

Pure functions of `@unspoken/vessel-ui-core`, for a screen or a server of your own. Both grids are built on them.

| Function                                                      | What it does                                                                                                                                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `snapMove(cur, px, py, step, pageBase, cols, rows)`           | where a freely dragged tile lands                                                                                                                                         |
| `snapResize(cur, rawW, rawH, edge, allowed, cols, rows)`      | the nearest allowed size, with the opposite edge kept in place                                                                                                            |
| `resizeStep(cur, edge, ±1, allowed, others, cols, rows)`      | one arrow step: a box or `null` (size not allowed / off the page / a neighbour)                                                                                           |
| `resolveCollisions` / `resolveAndFit`                         | swap with a single neighbour or the minimal shift of the ones hit; never pushes onto the next page while the current one has room                                         |
| `previewMove(items, key, to, cols, rows, rules?)`             | live reflow: the layout a drop would leave, + `valid` (the tile stayed on its page and no rule refused). Both grids show it while hovering and commit exactly that layout |
| `dropNew(item, items, cols, rows, rules?)`                    | a new tile (dropped from outside, pasted) at its cell, under the same rules; `null` when they refuse                                                                      |
| `findSlot`, `nearestFreeSlot`, `compact`, `refitLayout`       | the first free slot, the nearest one, "gravity", re-layout for a new grid shape                                                                                           |
| `pagesUsed`, `contentPages`, `pageOf`, `nextFlipPage`         | pages                                                                                                                                                                     |
| `fitCount`, `spanPx`, `maxCellFor`, `gridDims`, `rotateFrame` | cell geometry for the screen, rotation                                                                                                                                    |
| `EDGE_DWELL_MS`                                               | how long to hold a tile at the edge before the page flips                                                                                                                 |

## Tile states

The 15 states: rest, hover, pressed, focus, alert, disabled, edit (a ±0.6° / .32s wiggle + ✕), hover ✕,
selected (3px ring, size chip, pads on every edge), pad → arrows, resizing ok / not allowed, dragging ok / occupied,
removed + Undo (5 s, `UNDO_MS`).

The parts exist in both renderers under the same names: `SelectedRing FocusRing EditOutline PressVeil RemoveBadge
SizeChip ResizePad ResizeArrow DropGhost UndoBar` (+ `liftStyle` in native, `GhostChip` in web). The geometry is
shared — `padPos(edge, W, H)`, `arrowPos(edge, grow, W, H)`, `ARROW_ICON`, `sizeLabel` from `core`.
