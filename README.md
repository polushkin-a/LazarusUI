# [WIP] VesselUI

Controls and a paged drag-and-drop grid — **one design, two renderers**: React Native
(iOS / Android / react-native-web) and React DOM. Both sides make their decisions with one pure engine, so a drag,
a resize or a page flip lands the same way on touch and with a mouse.

VesselUI is a standalone library: themeable controls, layout primitives and a drag-and-drop grid engine, with no
app logic and no data sources of its own — your app passes data and callbacks in as props.

```
packages/
  core/     @vessel-ui/core     pure TS: palettes → theme, grid, collisions, pages, snap/resize, chrome geometry, icons, web CSS
  native/   @vessel-ui/native   React Native: tile surface + chrome, 40+ controls (twins of the DOM ones), GridView (gestures) + usePager
  web/      @vessel-ui/web      React DOM: the same 40+ controls, DOM chrome, GridCanvas (mouse)
apps/
  demo/     @vessel-ui/demo     Expo app: every feature, RN and DOM side by side (web) / RN (device)
  docs/     @vessel-ui/docs     documentation site and landing page (Vite): live examples, API tables, theme playground
docs/                            guides: getting started, customization, theming, repository review (REVIEW.md)
```

**Documentation:** `npm run docs` starts the site — live, editable examples for every DOM component, props tables
generated from the sources and a theme playground; `npm run docs:build` writes a static build to `apps/docs/dist`.
The guides live in [`docs/`](docs/README.md).

**Online:** the docs site is at <https://polushkin-a.github.io/LazarusUI/> and the demo app
at <https://polushkin-a.github.io/LazarusUI/demo/> — a page opens with `?page=`, e.g.
[`demo/?page=grid`](https://polushkin-a.github.io/LazarusUI/demo/?page=grid). `.github/workflows/docs.yml`
publishes both on every push to `main` (`npm run pages:build`); Settings → Pages → Source must be "GitHub Actions".

`native` and `web` re-export `core`, so an app imports everything from one package.

---

## Quick start

### Demo

```bash
npm install
npm run demo          # web: http://localhost:8790 — every page shows React Native and React DOM side by side
npm run demo:native   # Expo dev server: open on a device (Expo Go / dev build) — the RN half
```

Demo pages: **Overview · Theme** (23 palettes, tokens in RN and as CSS variables) · **Tile states** (the 15 chrome
states, RN and DOM) · **Grid & DnD** (the same board on `GridView` and `GridCanvas`: drag, arrow resize, pages —
small dots, prev / next, the large `PageStrip`, Add tile, Undo; one panel drives both grids: portrait / landscape,
the cell size, and every collision rule, built-in and custom) · **Controls** (a table: one control per row — React DOM
and React Native, painted with the same theme; identical props and initial state from `apps/demo/src/parity`; any
difference is a bug) · **Icons**.

### React Native

```tsx
import { getTheme, previewMove } from '@vessel-ui/core'
import { Button, Tile } from '@vessel-ui/native'
import { GridView, usePager, PageDots, EdgeCue } from '@vessel-ui/native/grid'   // the gesture grid is a separate entry

const t = getTheme('palenight', 'dark')

<Tile t={t} style={{ width: 164, height: 74 }} onPress={open}>{/* your content */}</Tile>
<Button t={t} icon="check">Save</Button>
```

Peer dependencies: `react`, `react-native`, `react-native-svg`, `expo-linear-gradient`. The grid
(`@vessel-ui/native/grid`) also needs `react-native-gesture-handler` and `react-native-reanimated`
(+ `react-native-worklets`, its babel plugin last); an app that only draws controls does not pull them in.
Load the Onest / Geist Mono fonts with `@expo-google-fonts/*` (`useFonts`): Onest 400–800 and Geist Mono 400–700, under
the names in `FONT` (`Onest_600SemiBold`, `GeistMono_700Bold`, …). The full list is in [docs/native.md](docs/native.md).

On the web (react-native-web) call `injectWebStyles(theme)` once — it adds the keyframes (progress wave, alert pulse,
…) and the font aliases.

**Vite + react-native-web.** For a DOM app that draws the native components through Vite, `packages/native/vite/` holds
stubs (`react-native` → RNW, `react-native-svg`, `expo-linear-gradient`, `react-native-gesture-handler`, assets-registry,
codegen): add `react-native-web` and alias those modules to the stubs in your `vite.config.ts` (the root
`vitest.config.ts` does exactly that for the native test suite).

### React DOM

```tsx
import { createTheme, VesselProvider } from '@vessel-ui/web'
import { Button } from '@vessel-ui/web/buttons' // any component, as its own module

const theme = createTheme({ palette: 'palenight', scheme: 'dark' }) // or { seed: { h: 150, c: 0.14 } }

export function App() {
  return (
    <VesselProvider theme={theme} fonts scale={1} fontScale={1} radiusScale={1}>
      <Button icon="check" width="100%" color="tertiary">
        Save
      </Button>
    </VesselProvider>
  )
}
```

Everything is customizable at four levels — details in [docs/customization.md](docs/customization.md):

- **Theme** — `createTheme` (a built-in palette, your own oklch seed, exact token overrides), `ThemeScope` for a
  subtree.
- **Global knobs** — `--vsl-scale`, `--vsl-font-scale`, `--vsl-radius-scale`, `--vsl-font-ui`, `--vsl-font-mono`, and
  `--vsl-focus-ring` (the keyboard focus outline, default `2px solid var(--vsl-primary)`).
- **Component tokens** — `--vsl-button-height`, `--vsl-field-radius`, … (listed on each component page).
- **Props** — every DOM component takes `className`, `style`, `ref`, native attributes, layout props (`width`,
  `height`, `min/max*`, `flex`, `grow`, `shrink`, `basis`, `alignSelf`, `margin`; a number is px, a string is any CSS
  value), colour props (a theme role or any CSS colour), texts / i18n through `labels`, controlled and uncontrolled
  modes.
- **Forms** — controls with a `name` submit with the `<form>`, a form reset puts back their `defaultValue`, and a
  required `Check` holds the form until it is on.
- **Layout** — `View`, `Stack`, `Row`, `Grid`, `Text`, `Divider` instead of hand-written CSS.

Subpaths: `@vessel-ui/web/<module>` (`buttons`, `select`, `textfield`, `slider`, …), `/system`, `/theme`, `/icon`,
`/all-icons`, `/chrome`, `/grid`; `@vessel-ui/core/<module>`, `@vessel-ui/core/icons`. Everything is tree-shakable,
from the root entry too; icons are yours to pass or register (see [Icons](#icons)).
Peer dependencies: `react`, `react-dom`. Styles are plain CSS files that each component imports (inside
`@layer vessel`, so your own unlayered CSS always wins) — any bundler that handles CSS imports works (Vite, Next.js,
webpack, Parcel). See [docs/STYLING.md](docs/STYLING.md).

---

## Theme (`core`)

- **23 palettes** (`PALETTE_LIST`, `PALETTE_ORDER`) — each defined by 4 oklch numbers (`SEEDS`); `genTokens` derives
  ~24 tokens per scheme (`dark` / `light`) and returns **ready sRGB** — native RN does not understand `oklch()`.
- `getTheme(palette, scheme) → Theme`: tokens `bg s1 s2 s3 on onVar outline track primary onPrimary pc onPc tertiary
  onTertiary tc onTc ok okC warn warnC crit critC onStatus scrim` + shadows `shadowCard / shadowButton`.
  Legacy aliases (`card`, `sheet`, `blue`, `cyan`, `orange`, …) are kept for compatibility and marked `@deprecated`.
- `createTheme({ palette?, seed?, scheme?, tokens?, shadowColor? })` — a theme of your own: a built-in palette, your
  own oklch seed (`{ h, c, h2?, c2? }`) and/or exact token overrides.
- `themeCssVars(t)` — the theme as `--vsl-bg`, `--vsl-primary`, … for the DOM. `OLED_THEME` — a pure black theme.
- `level(v, warn, crit)` → 0/1/2; descending thresholds (`warn > crit`) mean an inverted scale (lower is worse, e.g.
  a battery's remaining charge). `zone` / `zoneFill` — the status / fill colour.
- `FONT` (family names by weight), `TYPE` (the type scale), `RADII`, `SPACING`, `GRID`, `cellSize(w, h, cols, rows)`.

## Tile surface (`native`)

`Tile` (`tint`, `onPress`; an alert pulse when `tint === t.critC`), `TileStateContext` (`hover` → `--vsl-s2`) and
`useTileSurface` — the rounded surface a grid item sits on; put your own content inside.

## Tile chrome — states

The 15 states: rest, hover, pressed, focus, alert, disabled, edit (a ±0.6° / .32s wiggle + ✕), hover ✕,
selected (3px ring, size chip, pads on every edge), pad → arrows, resizing ok / not allowed, dragging ok / occupied,
removed + Undo (5 s, `UNDO_MS`).

The parts exist in both renderers under the same names: `SelectedRing FocusRing EditOutline PressVeil RemoveBadge
SizeChip ResizePad ResizeArrow DropGhost UndoBar` (+ `liftStyle` in native, `GhostChip` in web). The geometry is
shared — `padPos(edge, W, H)`, `arrowPos(edge, grow, W, H)`, `ARROW_ICON`, `sizeLabel` from `core`.

## Grid

Model: items are `{ key, x, y, w, h }` in **absolute** cells; a page is `rows` rows, an item's page is
`floor(y / rows)`.

### Engine (`core`)

|                                                               |                                                                                                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `snapMove(cur, px, py, step, pageBase, cols, rows)`           | where a freely dragged tile lands                                                                                                                                         |
| `snapResize(cur, rawW, rawH, edge, allowed, cols, rows)`      | the nearest allowed size, with the opposite edge kept in place                                                                                                            |
| `resizeStep(cur, edge, ±1, allowed, others, cols, rows)`      | one arrow step: a box or `null` (size not allowed / off the page / a neighbour)                                                                                           |
| `resolveCollisions` / `resolveAndFit`                         | swap with a single neighbour or the minimal shift of the ones hit; never pushes onto the next page while the current one has room                                         |
| `previewMove(items, key, to, cols, rows, rules?)`             | live reflow: the layout a drop would leave, + `valid` (the tile stayed on its page and no rule refused). Both grids show it while hovering and commit exactly that layout |
| `dropNew(item, items, cols, rows, rules?)`                    | a new tile (a catalog drop, a paste) at its cell, under the same rules; `null` when they refuse                                                                           |
| `findSlot`, `nearestFreeSlot`, `compact`, `refitLayout`       | the first free slot, the nearest one, "gravity", re-layout for a new grid shape                                                                                           |
| `pagesUsed`, `contentPages`, `pageOf`, `nextFlipPage`         | pages                                                                                                                                                                     |
| `fitCount`, `spanPx`, `maxCellFor`, `gridDims`, `rotateFrame` | cell geometry for the screen, rotation                                                                                                                                    |
| `EDGE_DWELL_MS`                                               | how long to hold a tile at the edge before the page flips                                                                                                                 |

### Collision rules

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
import { type CollisionRules, keepClear, maxPerPage } from '@vessel-ui/core'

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

### `GridView` (React Native) — `@vessel-ui/native/grid`

```tsx
const pager = usePager({ items, rows, landscape, editing })   // stride?: the page-strip step (default: the screen)

<EdgeCue t={t} pager={pager} />            {/* a glow at the edge while holding */}
<GridView
  t={t} items={items} pager={pager} cols={4} rows={8} cell={64}
  editing={editing} selectedKey={sel} onSelect={setSel}
  allowedSizes={(it) => SIZES[it.kind]}
  rules={rules}                            {/* optional — see Collision rules */}
  onCommit={(key, box) => {                // or ask your backend
    const { layout, valid } = previewMove(items, key, box, 4, 8, rules)
    if (valid) setItems(layout)
    return valid
  }}
  onRemove={remove} onActivate={(it, hold) => fire(it, hold)}
  onFeedback={(kind) => haptics(kind)} onLongPressEmpty={() => setEditing(true)}
  renderTile={(it, size) => <MyTile item={it} {...size} />}
  busy={pending}                           {/* an edit in flight: the tile dims with a spinner, the grid is locked */}
/>
<PageDots t={t} totalPages={pager.totalPages} page={pager.page} goToPage={pager.goToPage} />
```

View mode: swipe between pages, tap / hold a tile. Edit mode: wiggle, ✕, long press to drag (the tile lifts over a
green ghost; at the screen edge the page flips), tap to select, tap a pad for arrows, tap an arrow to step one cell.
`usePager` is headless: put the dots and the edge glow wherever you like; `goToPage` goes up to one blank page past
the last (an "add page" button), as a drag held at the edge does.

Each tile is one stop for a screen reader and a hardware keyboard: moving, resizing, turning and removing are its
accessibility actions, with the result announced. Name the tiles and translate those texts through `labels`.

### `GridCanvas` (React DOM)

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
  renderTile={(it, s) => <MyTile item={it} hover={s.hover} width={s.width} height={s.height} />}
/>
```

Always editable: click to select (pads → hover shows arrows, click steps), hold 500 ms or move 5px to drag (the tile
moves to the browser's top layer, so it is never clipped, keeps its theme and survives a page change; the ghost is
green / red "No room"), hold past the `flipZone` edge to flip the page, Ctrl/⌘-click to activate. The canvas can be
scaled with CSS — pointer deltas are divided by the on-screen scale. For native tiles inside, wrap them in
`<TileStateContext.Provider value={{ hover: s.hover }}>`.

## Controls (`web` and `native`)

One set in two renderers: the same names and props (the RN version also takes an optional `t` — otherwise it reads
the theme from the nearest `ThemeProvider`). Platform differences: `FieldText` on RN uses `onChangeText` instead of a
DOM event; file drag-and-drop (`PathField`/`DropArea`) is DOM-only — on RN the state comes from the `dragOver`/`state`
props and picking goes through `onBrowse`/`onClick`; `ShortcutRecorder` listens to the keyboard in the DOM and on
react-native-web; `Tooltip` is hover on the web and long press on touch; `Dialog` without `inline` is a `Modal` on
RN. The web controls can also run uncontrolled (`defaultValue`, `defaultOn`, `defaultSelected`); the RN ones are
controlled, except `TreeSelect`, `Accordion`, `Table`, `Pagination` and the pickers, which take `defaultValue` too. Value controls report through one callback, `onChange(value)`
(Toggle, Select, IconGrid, MultiSelect, RadioGroup, Segmented, …), and list their choices in `options`.

Buttons (`Button` filled/tonal/outlined/text/danger × sizes, `IconButton`, `Fab`), `Segmented`, `ConnectedGroup`,
`Tabs`, `ScrollableTabs`, `FloatingTabBar`, `Chip`, `RadioGroup`, `Breadcrumbs`, `Pagination`, `Table`, `TextField`, `TextArea`,
`SecretField`, `SearchBar`, `Stepper`, `NumberField`, `DatePicker`, `Calendar`, `Select` (groups, search, browse), `Combobox`, `MultiSelect`, `IconGrid`, `Check`,
`Toggle`, `Slider`, `RangeSlider`, `VolumeFader`, `TreeSelect`, `PathField`, `DropArea`, `ShortcutRecorder`, `Badge`,
`StatusDot`, `Toast`, `Tooltip`, `Progress`, `WaveProgress`, `Loader`, `Skeleton`, `ListRow`, `Menu`, `MenuButton`, `Popover`, `Dialog`,
`Drawer`, `ToastRegion`,
`EmptyState`, `Note`, `Alert`, `Card`, `Accordion`, `Avatar`, `AvatarGroup`, `Link`, `FieldLabel`, `FieldText`, `Icon` (+ a bare `Switch` on RN). Every state of both renderers,
side by side, is on the demo's Controls page.

## Icons

247 icons (Material Symbols Rounded) — inline 24×24 paths in `core`, no icon font. A plain name is the outlined glyph,
`<name>_fill` the filled one where it differs (`<Icon name="bolt" filled />`). Each icon is a named export (`iconBolt`,
`iconBoltFill`) and `ICON_PATHS` maps every name to its path. An `icon` prop, and `Icon`'s `name`, takes either:

- the icon itself, `<Button icon={iconBolt}>`, or any 24×24 SVG path of yours: only that icon is bundled, and it
  works in a server component as it is;
- a name, `icon="bolt"`, from a registry. On the web it holds the glyphs the components draw themselves; add yours
  with `registerIcons({ bolt: iconBolt })`, or the whole set (60 KB gzipped) with `import '@vessel-ui/web/all-icons'`.
  In Next.js do either in the client component around your app. The native package registers the whole set by itself;
- an unregistered name draws a generic glyph and warns once.

To add an icon to the set, add its name in `packages/core/src/icons/generate.mjs` and run `npm run icons`.

---

## Development

```bash
npm test                # vitest: the engines (node) + web DOM controls + native controls through react-native-web
npm run test:coverage   # core holds 100%; web and native are counted whole and may not drop below today's level
npm run typecheck       # every package + the demo + the docs site
npm run lint            # biome
npm run docs            # the documentation site (Vite, http://localhost:8791)
```

- Packages are consumed **as TS sources** (`main: src/index.ts`) — Metro / Vite compile them; there is no build step.
- One React for the whole tree: `react`/`react-dom` are pinned at the root to the version Expo SDK 58 requires
  (19.3.0).
- Everything that makes a decision (where a tile lands, whether a step is allowed, whether to flip the page) lives in
  `core` with tests; the renderers only draw and track the pointer.
- A new feature goes into both renderers and onto a demo page (RN and DOM side by side).
- Files are UTF-8. Do not edit them with PowerShell `Get-Content`/`Set-Content` (the default code page produces
  mojibake).
- Transitive security patches are pinned with `overrides` in the root `package.json`; drop an entry once upstream
  ships the fix.

### Using it in an app

The packages are not on npm yet. Add the repository as a git submodule and list `vessel-ui/packages/*` in your npm
workspaces — the packages resolve as workspaces, with one copy of React. To update:
`git submodule update --remote vessel-ui`. Step by step: [docs/getting-started.md](docs/getting-started.md).

### Publishing

`npm run build` writes a folder to publish for each package, `packages/<name>/dist`: ES modules, type declarations, the
CSS and a `package.json` with compiled entries. `npm run build:check` packs them and uses them from a small app; CI runs
both. The packages in the workspace are `private`, so the sources can't be published by mistake. To release, set the
version in the three `package.json` files (and in the `@vessel-ui/core` dependency of `web` and `native`), build, and
run `npm publish` in `packages/core/dist`, then in the other two.

## License

[MIT](LICENSE) © 2026 Alexander Polushkin

The icon set inlines paths from [Material Symbols](https://fonts.google.com/icons) by Google (Apache 2.0). See
[NOTICE](NOTICE).
