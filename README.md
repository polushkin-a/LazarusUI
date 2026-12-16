# [WIP] Lazarus UI

Tiles, controls and a paged drag-and-drop tile grid — **one design, two renderers**: React Native
(iOS / Android / react-native-web) and React DOM. Both sides make their decisions with one pure engine, so a drag,
a resize or a page flip lands the same way on a phone and on a desktop.

Lazarus UI is a standalone library: themeable controls, layout primitives, presentational dashboard tiles and a
drag-and-drop grid engine, with no app logic and no data sources of its own — your app passes data and callbacks in
as props.

```
packages/
  core/     @lazarus-ui/core     pure TS: palettes → theme, grid, collisions, pages, snap/resize, chrome geometry, icons, web CSS
  native/   @lazarus-ui/native   React Native: tile surface + chrome, ~40 controls (twins of the DOM ones), GridView (gestures) + usePager
  tiles/    @lazarus-ui/tiles    ready-made RN tiles (media, metrics, voice, weather, clock, …) + the engine that sizes them
  web/      @lazarus-ui/web      React DOM: the same ~40 controls, DOM chrome, GridCanvas (mouse)
apps/
  demo/     @lazarus-ui/demo     Expo app: every feature, RN and DOM side by side (web) / RN (phone)
  docs/     @lazarus-ui/docs     documentation site and landing page (Vite): live examples, API tables, theme playground
docs/                            guides: getting started, customization, theming, repository review (REVIEW.md)
```

**Documentation:** `npm run docs` starts the site — live, editable examples for every DOM component, props tables
generated from the sources and a theme playground; `npm run docs:build` writes a static build to `apps/docs/dist`.
The guides live in [`docs/`](docs/README.md).

**Online:** the docs site is at <https://polushkin-a.github.io/LazarusUI/> and the demo app (tile gallery included)
at <https://polushkin-a.github.io/LazarusUI/demo/> — a page opens with `?page=`, e.g.
[`demo/?page=gallery`](https://polushkin-a.github.io/LazarusUI/demo/?page=gallery). `.github/workflows/docs.yml`
publishes both on every push to `main` (`npm run pages:build`); Settings → Pages → Source must be "GitHub Actions".

`native` and `web` re-export `core`, so an app imports everything from one package.

---

## Quick start

### Demo

```bash
npm install
npm run demo          # web: http://localhost:8790 — every page shows React Native and React DOM side by side
npm run demo:native   # Expo dev server: open on a phone (Expo Go / dev build) — the RN half
```

Demo pages: **Overview · Theme** (23 palettes, tokens in RN and as CSS variables) · **Tiles** (every tile in every
size and state) · **Tile states** (the 15 canonical chrome states, RN and DOM) · **Grid & DnD** (the same 4×8 board
on `GridView` and `GridCanvas`: drag, collisions, arrow resize, pages — small dots and the large `PageStrip`, Undo) ·
**Controls** (a table: one control per row — React DOM, React Native and the design itself: the "Ref - Components"
page markup, painted with the same theme CSS variables; identical props and initial state from `apps/demo/src/parity`;
any difference is a bug. Refresh the design snapshot with `node apps/demo/scripts/design-specimens.mjs
"<path>/Ref - Components.dc.html"`) · **Icons**.

### React Native

```tsx
import { getTheme, resolveAndFit } from '@lazarus-ui/core'
import { GridView, usePager, PageDots, EdgeCue } from '@lazarus-ui/native/grid'   // the gesture grid is a separate entry
import { BarWidget } from '@lazarus-ui/tiles'                                       // the ready-made tiles

const t = getTheme('palenight', 'dark')

<BarWidget t={t} box={{ width: 164, height: 74 }} label="CPU temp" value={62} unit="°C" warn={75} crit={85} />
```

Peer dependencies: `react`, `react-native`, `react-native-svg`, `expo-linear-gradient`. The grid
(`@lazarus-ui/native/grid`) also needs `react-native-gesture-handler` and `react-native-reanimated`
(+ `react-native-worklets`, its babel plugin last); an app that only draws tiles does not pull them in.
Load the Onest / Geist Mono fonts with `@expo-google-fonts/*` (`useFonts`) — tiles refer to names like
`GeistMono_700Bold`, `Onest_600SemiBold`.

On the web (react-native-web) call `injectWebStyles(theme)` once — it adds the keyframes (equalizer, progress wave,
marquee, alert pulse) and the font aliases.

**Vite + react-native-web.** For a DOM app that draws the native tiles through Vite, `packages/native/vite/` holds
stubs (`react-native` → RNW, `react-native-svg`, `expo-linear-gradient`, `react-native-gesture-handler`, assets-registry,
codegen): add `react-native-web` and alias those modules to the stubs in your `vite.config.ts` (the root
`vitest.config.ts` does exactly that for the native test suite).

### React DOM

```tsx
import { createTheme, LazarusProvider } from '@lazarus-ui/web'
import { Button } from '@lazarus-ui/web/buttons' // any component, as its own module

const theme = createTheme({ palette: 'palenight', scheme: 'dark' }) // or { seed: { h: 150, c: 0.14 } }

export function App() {
  return (
    <LazarusProvider theme={theme} fonts scale={1} fontScale={1} radiusScale={1}>
      <Button icon="check" width="100%" color="tertiary">
        Save
      </Button>
    </LazarusProvider>
  )
}
```

Everything is customizable at four levels — details in [docs/customization.md](docs/customization.md):

- **Theme** — `createTheme` (a built-in palette, your own oklch seed, exact token overrides), `ThemeScope` for a
  subtree.
- **Global knobs** — `--lz-scale`, `--lz-font-scale`, `--lz-radius-scale`, `--font-ui`, `--font-mono`, and
  `--lz-focus-ring` (the keyboard focus outline, default `2px solid var(--primary)`).
- **Component tokens** — `--lz-button-height`, `--lz-field-radius`, … (listed on each component page).
- **Props** — every DOM component takes `className`, `style`, `ref`, native attributes, layout props (`width`,
  `height`, `min/max*`, `flex`, `grow`, `shrink`, `basis`, `alignSelf`, `margin`; a number is px, a string is any CSS
  value), colour props (a theme role or any CSS colour), texts / i18n through `labels`, controlled and uncontrolled
  modes.
- **Layout** — `View`, `Stack`, `Row`, `Grid`, `Text`, `Divider` instead of hand-written CSS.

Subpaths: `@lazarus-ui/web/<module>` (`buttons`, `select`, `textfield`, `slider`, …), `/system`, `/theme`, `/icon`,
`/all-icons`, `/chrome`, `/grid`; `@lazarus-ui/core/<module>`, `@lazarus-ui/core/icons`. Everything is tree-shakable;
the root entry also registers the whole icon set (see [Icons](#icons)).
Peer dependencies: `react`, `react-dom`. Styles are plain CSS files that each component imports (inside
`@layer lazarus`, so your own unlayered CSS always wins) — any bundler that handles CSS imports works (Vite, Next.js,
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
- `themeCssVars(t)` — the theme as `--bg`, `--primary`, … for the DOM. `OLED_THEME` — a pure black theme.
- `level(v, warn, crit)` → 0/1/2; descending thresholds (`warn > crit`) mean an inverted scale (lower is worse, e.g.
  SSD endurance). `zone` / `zoneFill` — the status / fill colour.
- `FONT`, `TYPE`, `RADII`, `SPACING`, `GRID`, `cellSize(w, h, cols, rows)`.

## Tiles (`@lazarus-ui/tiles`)

The ready-made tiles are a package of their own, on top of `@lazarus-ui/native` (its `Tile` surface and controls).
Their sizing engine and view models are pure TypeScript, also importable alone as `@lazarus-ui/tiles/engine`.
Every tile is `({ t, box, ...props })`, where `box = { width, height }` in px. Tiles are presentational: data and
callbacks come in as props, with no data-source logic.

| Tile                | What                                                 | Key props                                                                                                     |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `ValueWidget`       | number + unit; at 2×2 a sparkline and a second line  | `label value unit warn crit digits history sub accent`                                                        |
| `BarWidget`         | bar (h1) / tall bar (h≥2), 90% mark                  | `label value max unit warn crit mark`                                                                         |
| `VerticalBarWidget` | vertical column                                      | as Bar                                                                                                        |
| `GraphWidget`       | line, min/max axes, avg/max, budget line             | `label value history unit digits budgetVal subLabels`                                                         |
| `SpeedometerWidget` | r42 arc                                              | `label value max unit warn crit`                                                                              |
| `LaunchWidget`      | action shortcut: 1×1 / N×1 / 2×2, states             | `action: LaunchSpec, displayName, w h, state: 'pressed' \| 'unset' \| 'failed'`                               |
| `ButtonTile`        | button (1×1) / row with a chip (2×1+) / text         | `data: ButtonTileData` (`icon primary secondary tone badge dim highlight pager imagePad`), `image`, `onPress` |
| `ClockWidget`       | time, sized to the footprint                         | `time ampm date`                                                                                              |
| `NowPlayingWidget`  | track: compact / default / full, wave or line        | `track artist album art pos len playing shuffle repeat liked progress on*`                                    |
| `LyricsWidget`      | synced lyrics                                        | `track artist lines idx pos`                                                                                  |
| `Feed`              | notification feed, "N new", sign-in state            | `items unread needsAuth title authTitle onPress`                                                              |
| `VoiceGrid`         | voice channel roster, a mixer sheet on tap           | `channel users joinTarget onJoin onUserVolume`                                                                |
| `VoiceMixer`        | per-member faders                                    | `channel users onUserVolume`                                                                                  |
| `MicVolume`         | your own microphone / output, horizontal or vertical | `volume muted channel onVolume`                                                                               |
| `OffVeil`           | an "off" veil over any tile                          | `label children`                                                                                              |

Surface (in `@lazarus-ui/native`, for your own tiles too): `Tile` (`tint`, `onPress`; an alert pulse when
`tint === t.critC`), `TileStateContext` (`hover` → `--s2`), `useTileSurface`. Tile primitives (`@lazarus-ui/tiles`):
`Fader` (a fader inside a tile), `Avatar`. Controls — see below.

## Tile chrome — "Tile states"

The 15 canonical states: rest, hover, pressed, focus, alert, disabled, edit (a ±0.6° / .32s wiggle + ✕), hover ✕,
selected (3px ring, size chip, pads on every edge), pad → arrows, resizing ok / not allowed, dragging ok / occupied,
removed + Undo (5 s, `UNDO_MS`).

The parts exist in both renderers under the same names: `SelectedRing FocusRing EditOutline PressVeil RemoveBadge
SizeChip ResizePad ResizeArrow DropGhost UndoBar` (+ `liftStyle` in native, `GhostChip` in web). The geometry is
shared — `padPos(edge, W, H)`, `arrowPos(edge, grow, W, H)`, `ARROW_ICON`, `sizeLabel` from `core`.

## Grid

Model: items are `{ key, x, y, w, h }` in **absolute** cells; a page is `rows` rows, an item's page is
`floor(y / rows)`.

### Engine (`core`)

|                                                               |                                                                                                                                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `snapMove(cur, px, py, step, pageBase, cols, rows)`           | where a freely dragged tile lands                                                                                                                                                    |
| `snapResize(cur, rawW, rawH, edge, allowed, cols, rows)`      | the nearest allowed size, with the opposite edge kept in place                                                                                                                       |
| `resizeStep(cur, edge, ±1, allowed, others, cols, rows)`      | one arrow step: a box or `null` (size not allowed / off the page / a neighbour)                                                                                                      |
| `resolveCollisions` / `resolveAndFit`                         | swap with a single neighbour or the minimal shift of the ones hit; never pushes onto the next page while the current one has room                                                    |
| `previewMove(items, key, to, cols, rows)`                     | live reflow: the layout a drop would leave, + `valid` (the tile stayed on its page). Both grids show it while hovering (neighbours glide on a spring) and commit exactly that layout |
| `findSlot`, `nearestFreeSlot`, `compact`, `refitLayout`       | the first free slot, the nearest one, "gravity", re-layout for a new grid shape                                                                                                      |
| `pagesUsed`, `contentPages`, `pageOf`, `nextFlipPage`         | pages                                                                                                                                                                                |
| `fitCount`, `spanPx`, `maxCellFor`, `gridDims`, `rotateFrame` | cell geometry for the screen, rotation                                                                                                                                               |
| `EDGE_DWELL_MS`                                               | how long to hold a tile at the edge before the page flips                                                                                                                            |

### `GridView` (React Native) — `@lazarus-ui/native/grid`

```tsx
const pager = usePager({ items, rows, landscape, editing })   // stride?: the page-strip step (default: the screen)

<EdgeCue t={t} pager={pager} />            {/* a glow at the edge while holding */}
<GridView
  t={t} items={items} pager={pager} cols={4} rows={8} cell={64}
  editing={editing} selectedKey={sel} onSelect={setSel}
  allowedSizes={(it) => SIZES[it.kind]}
  onCommit={(key, box) => setItems((p) => /* resolveAndFit(...) or send to the server */)}
  onRemove={remove} onActivate={(it, hold) => fire(it, hold)}
  onFeedback={(kind) => haptics(kind)} onLongPressEmpty={() => setEditing(true)}
  renderTile={(it, size) => <MyTile item={it} {...size} />}
  busy={pending}                           {/* an edit in flight: the tile dims with a spinner, the grid is locked */}
/>
<PageDots t={t} totalPages={pager.totalPages} page={pager.page} goToPage={pager.goToPage} />
```

View mode: swipe between pages, tap / hold a tile. Edit mode: wiggle, ✕, long press to drag (the tile lifts over a
green ghost; at the screen edge the page flips), tap to select, tap a pad for arrows, tap an arrow to step one cell.
`usePager` is headless: put the dots and the edge glow wherever you like.

### `GridCanvas` (React DOM)

```tsx
;<GridCanvas
  items={items}
  onChange={setItems}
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
  pendingItem={dragging}
  onDropExternal={(x, y) => add(x, y)} // drag in from outside (HTML5 DnD)
  renderTile={(it, s) => <MyTile item={it} hover={s.hover} width={s.width} height={s.height} />}
/>
```

Always editable: click to select (pads → hover shows arrows, click steps), hold 500 ms or move 5px to drag (the tile
is portalled into `<body>`, so it is never clipped and survives a page change; the ghost is green / red "No room"),
hold past the `flipZone` edge to flip the page, Ctrl/⌘-click to activate. The canvas can be scaled with CSS — pointer
deltas are divided by the on-screen scale. For native tiles inside, wrap them in
`<TileStateContext.Provider value={{ hover: s.hover }}>`.

## Controls (`web` and `native`)

One set in two renderers: the same names and props (the RN version also takes an optional `t` — otherwise it reads
the theme from the nearest `ThemeProvider`). Platform differences: `FieldText` on RN uses `onChangeText` instead of a
DOM event; file drag-and-drop (`PathField`/`DropArea`) is DOM-only — on RN the state comes from the `dragOver`/`state`
props and picking goes through `onBrowse`/`onClick`; `ShortcutRecorder` listens to the keyboard in the DOM and on
react-native-web; `Tooltip` is hover on the web and long press on a phone; `Dialog` without `inline` is a `Modal` on
RN. The web controls can also run uncontrolled (`defaultValue`, `defaultOn`, `defaultSelected`); the RN ones are
controlled. Value controls report through one callback, `onChange(value)` (Toggle, Select, IconGrid, MultiSelect,
RadioGroup, Segmented, …), and list their choices in `options`.

Buttons (`Button` filled/tonal/outlined/text/danger × sizes, `IconButton`, `Fab`), `Segmented`, `ConnectedGroup`,
`Tabs`, `ScrollableTabs`, `FloatingTabBar`, `Chip`, `RadioGroup`, `Breadcrumbs`, `TextField`, `TextArea`,
`SecretField`, `SearchBar`, `Stepper`, `Select` (groups, search, browse), `MultiSelect`, `IconGrid`, `Check`,
`Toggle`, `Slider`, `VolumeFader`, `TreeSelect`, `PathField`, `DropArea`, `ShortcutRecorder`, `CsvRecorder`, `Badge`,
`StatusDot`, `Toast`, `Tooltip`, `Progress`, `WaveProgress`, `Loader`, `Skeleton`, `ListRow`, `Menu`, `Dialog`,
`EmptyState`, `Note`, `FieldLabel`, `FieldText`, `Icon` (+ a bare `Switch` on RN). Every state of both renderers,
side by side, is on the demo's Controls page.

## Icons

235 icons (Material Design Icons + simple-icons brands) — inline 24×24 paths in `core`, no icon font. Each icon is a
named export (`iconBolt`) and `ICON_PATHS` maps every name to its path. `Icon` exists in both renderers and draws by
name from a registry:

- the root entry `@lazarus-ui/web` registers the whole set, so any name works;
- per-component imports carry only the glyphs the components draw themselves; register the rest with
  `registerIcons({ bolt: iconBolt })` (or your own 24×24 paths), draw one directly with `<Icon path={iconBolt} />`,
  or `import '@lazarus-ui/web/all-icons'`;
- an unregistered name draws a generic glyph and warns once.

To add an icon to the set, extend the mapping in `packages/core/src/icons/generate.mjs` and run `npm run icons`.

---

## Development

```bash
npm test                # vitest: the engines (node) + web DOM controls + native controls and tiles through react-native-web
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

The packages are not on npm yet. Add the repository as a git submodule and list `lazarus-ui/packages/*` in your npm
workspaces — the packages resolve as workspaces, with one copy of React. To update:
`git submodule update --remote lazarus-ui`. Step by step: [docs/getting-started.md](docs/getting-started.md).

## License

[MIT](LICENSE) © 2026 Alexander Polushkin

The icon set inlines paths from [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache 2.0) and brand
logos from [Simple Icons](https://simpleicons.org) (CC0; the logos stay their owners' trademarks). See [NOTICE](NOTICE).
