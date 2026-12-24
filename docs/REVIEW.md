# Repository review (tech lead)

Goal: the library should be **independent and flexible** — every component importable on its own, everything
customizable (sizes, units, flex, texts, font sizes, colours), with clear documentation and a demo site.

State before the review: a strong foundation — a pure `core` engine at 100% coverage, two renderers with matching
names, 23 oklch palettes, strict CI gates (typecheck, biome with no warnings, a 400-line cap, coverage). The weak spot
was the **public API of the DOM components**: it was built for a single consumer, not for other people's code.

---

## 1. Findings

| #   | Finding                                                                                                                                                                                                                                                                                                         | Severity | Status                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------- |
| 1   | No DOM component accepted `className`, `style`, `ref` or native attributes (`id`, `data-*`, `aria-*`, handlers)                                                                                                                                                                                                 | high     | fixed                                                                        |
| 2   | ~640 hard-coded `px` in styles: height, padding, font size and radii could not be changed, globally or per instance                                                                                                                                                                                             | high     | fixed (web)                                                                  |
| 3   | Sizes were px numbers only; no `%`, `rem`, `auto`, `fit-content`, no flex props                                                                                                                                                                                                                                 | high     | fixed                                                                        |
| 4   | Components grouped into large files (`inputs`, `fields`, `nav`, `groups`, `feedback`, `surfaces`) and no `exports` in `package.json` — importing one component on its own was impossible                                                                                                                        | high     | fixed                                                                        |
| 5   | No way to build your own theme: only the 23 built-in palettes                                                                                                                                                                                                                                                   | medium   | fixed — `createTheme`                                                        |
| 6   | Accessibility: `Select` was a `div` with no keyboard support, its list was in the flow and did not close on an outside click; `Toggle`/`Check`/`MultiSelect`/`ListRow` were not focusable; `VolumeFader` had no keyboard; `Dialog` had no `role`/Esc; `Tooltip` was hover-only; `Progress`/`Toast` had no roles | high     | fixed                                                                        |
| 7   | Hard-coded English strings ("Search", "Browse", "Cancel", "Back", …)                                                                                                                                                                                                                                            | medium   | fixed — `labels` and similar props                                           |
| 8   | Many inputs were controlled-only: without `onChange` the component was dead                                                                                                                                                                                                                                     | medium   | fixed — `value` / `defaultValue`                                             |
| 9   | Colours were fixed `tone`s only; no arbitrary colour for one instance                                                                                                                                                                                                                                           | medium   | fixed — `color`, `bg`, `textColor`                                           |
| 10  | No layout or typography primitives — users had to write CSS                                                                                                                                                                                                                                                     | medium   | fixed — `View/Stack/Row/Grid/Text/Divider`                                   |
| 11  | No user documentation and no demo site                                                                                                                                                                                                                                                                          | medium   | fixed — `docs/`, `apps/docs`                                                 |
| 12  | Unprefixed global CSS variables (`--bg`, `--on`, `--track`, `--primary`) can clash with the host app's CSS                                                                                                                                                                                                      | medium   | fixed: one `--vsl-` prefix                                                   |
| 13  | Packages ship as TS sources only: no `dist`, `.d.ts` or ESM/CJS build; not published to npm                                                                                                                                                                                                                     | high     | the build is done, publishing is roadmap 1                                   |
| 14  | `UNLICENSED` and no `LICENSE` file — a portfolio project others may use needs a licence                                                                                                                                                                                                                         | high     | fixed — MIT                                                                  |
| 15  | `@vessel-ui/native`: its controls also lack `style` / layout props and tokens                                                                                                                                                                                                                                   | medium   | fixed: `style` + layout props; tokens stay web-only                          |
| 16  | `THEMES` (23 × 2 themes) is computed at module load — hurts tree-shaking of `core`                                                                                                                                                                                                                              | low      | fixed: `getTheme` builds one on demand                                       |
| 17  | Fonts are loaded from Google Fonts at runtime                                                                                                                                                                                                                                                                   | low      | opt-in with `fonts` (default off)                                            |
| 18  | `npm audit` failed: `cross-spawn` 7.0.6 (critical) via the Expo CLI, plus moderate/low advisories in `minimatch`, `css-what`, `node-forge` and `terser` (all transitive; present before the review)                                                                                                             | high     | fixed — 0 vulnerabilities                                                    |
| 19  | Second audit: `Button color="tertiary"` drew `onTc` (the container ink) on the solid `tertiary` fill — contrast 1.5:1 dark, 2.4:1 light                                                                                                                                                                         | high     | fixed — new `onTertiary` token                                               |
| 20  | Light scheme status colours failed AA in all 23 palettes (`warn` on `warnC` 2.8:1, `onStatus` on `warn` 3.4:1, `ok` on `bg` 3.9:1, …)                                                                                                                                                                           | high     | fixed — darker light `ok`/`warn`/`crit`; a test holds every palette to 4.5:1 |
| 21  | Any component drawing an `Icon` bundled the whole icon set (~70 KB), even with per-component imports                                                                                                                                                                                                            | medium   | fixed — icon registry, named icon exports                                    |
| 22  | `Progress`, `Slider` and `Stepper` had no accessible name without a visible label; `MultiSelect` nested a checkbox in a button; `Chip` with `onRemove` nested a button in a button                                                                                                                              | medium   | fixed                                                                        |
| 23  | Docs site: the top bar overflowed on narrow screens (390 px), no `<main>` on the landing, skipped heading levels, scrollable code not focusable, unlabelled demo inputs                                                                                                                                         | medium   | fixed                                                                        |
| 24  | Package `files`/`exports` shipped and exposed test files; Biome schema behind the CLI                                                                                                                                                                                                                           | low      | fixed                                                                        |
| 25  | GitHub Pages deploy fails until Pages is enabled for the repository                                                                                                                                                                                                                                             | low      | owner: Settings → Pages → Source: GitHub Actions                             |
| 26  | Grid chrome (✕, padlock, ↻, resize arrows, the drag ghost's "No room") could not be translated on web or native                                                                                                                                                                                                 | medium   | fixed — `labels` on `GridCanvas` / `GridView`                                |
| 27  | `TreeSelect`'s warning-row text (web + native)   and native "Select all" / "2 of 5" were hard-coded                                                                                                                                                                                                             | medium   | fixed — `labels`                                                             |
| 28  | `useMergedRef` ignored the cleanup a React 19 callback ref returns (and called it with `null` instead)                                                                                                                                                                                                          | medium   | fixed                                                                        |
| 29  | `useThemeVars` set the variables after the first paint (one unthemed frame)                                                                                                                                                                                                                                     | medium   | fixed — layout effect                                                        |
| 30  | `Stepper` ± disabled itself at a limit and dropped the keyboard focus to `<body>`                                                                                                                                                                                                                               | medium   | fixed — `aria-disabled`                                                      |
| 31  | A `GridCanvas` unmounted mid-press still lifted the tile 500 ms later and leaked window listeners                                                                                                                                                                                                               | medium   | fixed                                                                        |
| 32  | `DropArea` with any `state` refused drops, so the browser opened the dropped file                                                                                                                                                                                                                               | high     | fixed — only `disabled` / `uploading` refuse                                 |
| 33  | `PageStrip` drag used a fixed 40 px slot, wrong at any `--vsl-scale` but 1                                                                                                                                                                                                                                      | medium   | fixed — measures the cards                                                   |
| 34  | Enter during IME composition submitted `SearchBar`, picked a `Select` option, committed `Stepper`                                                                                                                                                                                                               | medium   | fixed                                                                        |

---

## 2. What changed

### Customization system (`packages/web/src/system.ts`)

- `Size = number | string` — a number is px, a string is any CSS value (`'100%'`, `'12rem'`, `'auto'`,
  `'min(100%, 320px)'`).
- Every size in the styles goes through `calc(Npx * var(--vsl-scale, 1))`; text also through `--vsl-font-scale`, radii
  through `--vsl-radius-scale`. One number scales the whole library or any part of it (the variables cascade).
- Component tokens: `var(--vsl-button-height, <canon × scale>)` — every dimension can be set in CSS, on a parent or on
  the instance itself through `style`.
- `LayoutProps` on every root: `width`, `height`, `min/maxWidth`, `min/maxHeight`, `flex`, `grow`, `shrink`, `basis`,
  `alignSelf`, `justifySelf`, `order`, `margin`.
- `rootProps()` — one merge path: base style → layout props → the user's `style` (the last one wins); a stable
  BEM class (`vsl-button`, `vsl-select__sheet`) with states and variants as data attributes; everything else goes to
  the root as native attributes.
  `ref` is a plain prop (React 19).
- `useControlled` — controlled / uncontrolled for every input.

### Separate imports

- One module per component; the old group files stay as re-exports (existing imports keep working).
- `exports` in `package.json`: `@vessel-ui/web/<module>`, `/system`, `/theme`, `/icon`, `/all-icons`, `/chrome`,
  `/grid`; `@vessel-ui/core/<module>`, `@vessel-ui/core/icons`. Test files are neither exported nor packed.
- Icons: every icon is a named export (`iconBolt`); `Icon` draws one passed as is, or by name from a registry.
  Every entry carries just the ~50 glyphs components draw themselves; an app registers the rest with `registerIcons`
  or `import '@vessel-ui/web/all-icons'`. `@vessel-ui/web/buttons` alone went from 74 KB to 13 KB minified.

### Styling: static CSS instead of styled-components

- `@vessel-ui/web` no longer depends on styled-components. Each component imports one plain CSS file; the rules live
  in `@layer vessel`, so the app's own CSS wins without specificity fights. No runtime style injection, no
  hydration cost, works in React Server Component trees (`'use client'` on component modules).
- BEM class names for every part (`vsl-select__option`) and data attributes for states and variants
  (`[data-selected]`, `[data-variant]`) — the convention of Radix, React Aria, Base UI and Ark UI.
- Dynamic values go through custom properties; hover rules sit inside `@media (hover: hover)`; focus is a
  `:focus-visible` outline; `prefers-reduced-motion` and `forced-colors` are handled; logical properties for RTL.
- The rules are written down in [STYLING.md](STYLING.md). The site's screenshots were compared before and after the
  migration: no visual differences.

### Theme

- `createTheme({ palette?, seed?, scheme?, tokens?, shadowColor? })` — a built-in palette, your own oklch seed and/or
  exact tokens. `VesselProvider` = global styles + a `ThemeScope` with the knobs `scale`, `fontScale`,
  `radiusScale`, `fontFamily`, `monoFamily`.
- `onTertiary` (`--vsl-on-tertiary`) — the ink on a solid tertiary fill, separate from `onTc` (on the tertiary container).
- Contrast: every palette keeps its text pairs at WCAG AA in both schemes (`contrast.test.ts`); `contrastRatio` is
  exported for checking your own themes.

### Accessibility

Roles and keyboard: `Select` (a button + `listbox`, arrows/Enter/Esc, outside click, `floating` mode), `Tabs` and
`Segmented` (arrows), `Menu` (arrows, disabled items), `Toggle`/`Check` (Space/Enter), `Slider`/`VolumeFader`/
`Stepper` (`slider`/`spinbutton`, arrows; `Slider` also PageUp/Down, Home/End), `Dialog` (`role="dialog"`,
`aria-modal`, Esc), `Tooltip` (focus), `Progress`/`Loader` (`progressbar`/`status`), `Breadcrumbs` (`nav`,
`aria-current`), `Icon` (`title` → `role="img"`, otherwise `aria-hidden`). Every `Progress`, `WaveProgress`,
`Slider` and `Stepper` has an accessible name (a default, `label` or `aria-label`); "Select all" in `MultiSelect` is a
tri-state checkbox; an input `Chip` is two sibling buttons with a "Remove <label>" name.

A second pass against the WAI-ARIA Authoring Practices (and the behaviour of Radix, React Aria and Base UI) added:

- **One tab stop per composite widget** (roving `tabindex`): `Tabs`, `ScrollableTabs`, `Segmented`, `RadioGroup`,
  `ConnectedGroup`, `IconGrid` (2-D arrows), `Menu` and `TreeSelect`. Arrows, Home/End, typeahead in `Menu`/`Select`/
  `TreeSelect`, mirrored arrows in RTL. The shared helpers live in `packages/web/src/a11y.tsx`.
- **`Select`**: opens on the selected option, Home/End/typeahead, Tab closes, focus returns to the pill; the searchable
  variant is a `combobox` with `aria-activedescendant`; the pill is named by its label and value; `floating` sheets go
  to the browser's top layer (`popover`) and flip/clamp to the viewport.
- **`Dialog`**: a native `<dialog>` opened with `showModal()` — inert background, focus kept inside, initial focus on
  Cancel for `tone="crit"` (an `alertdialog`), focus returned on close, body text as the description, scroll lock.
- **`Tooltip`**: the trigger gets `aria-describedby`, Esc dismisses (WCAG 1.4.13), hover delay, top-layer bubble.
- **Fields**: a `<label for>` instead of a wrapping label, helper/error/counter via `aria-describedby`, `required` on
  the input, a click anywhere on the pill focuses it.
- **`Tabs`** + `TabPanel` link `tab` ↔ `tabpanel`; **`TreeSelect`** is a full APG tree (levels, set positions,
  `aria-expanded`, tri-state `aria-checked`, → ← to expand/collapse and move to parent/child).
- **Forms**: `name` on `Select`, `Segmented`, `RadioGroup`, `ConnectedGroup`, `IconGrid`, `Toggle`, `Check`,
  `MultiSelect`, `Slider`, `Stepper` and `TreeSelect` renders hidden inputs, so the value submits with a `<form>`.
- **Uncontrolled modes**: `Check` (`defaultOn`), `Chip` (`defaultSelected`), `MultiSelect` (`defaultSelected`),
  `IconGrid` (`defaultValue`), `TreeSelect` (`defaultValue`, `defaultExpanded`).
- **RTL** for `Slider`/`VolumeFader`/`Progress` (logical CSS, mirrored pointer maths and arrow keys); `VolumeFader`
  gained Page Up/Down and Home/End.
- **Pointer events** in `GridCanvas` (touch and pen drag, `pointercancel` puts the tile back).

### Components added

- `Avatar` and `AvatarGroup`, `Card`, `Link`, `Alert`, `Accordion`, `Popover`, `MenuButton`, `Drawer`, `ToastRegion`,
  `Combobox`, `NumberField`, `RangeSlider`, `Calendar`, `DatePicker`, `Table`, `Pagination`, on both renderers, with a docs page and a row in
  the demo's parity table each.

### Documentation and site

- `docs/getting-started.md`, `docs/customization.md`, `docs/theming.md` — the guides.
- `apps/docs` — an MUI-style site: a landing page (live showcase, a switcher of the 23 palettes for the whole site, a
  seed/scale/font/radius playground that prints its code), a page per component with live **editable** examples, a
  token table, accessibility notes and props tables **generated from the TypeScript sources**
  (`scripts/gen-api.mjs`). The guides are rendered from the same `docs/*.md`.
- Deploy: `.github/workflows/docs.yml` → GitHub Pages (enable: Settings → Pages → Source: GitHub Actions): the docs
  site at the root and the demo app under `demo/` (`npm run pages:build`; Expo's `baseUrl` from `DEMO_BASE_URL`).

### Licence and dependencies

- MIT: `LICENSE` at the root and in each publishable package, `"license": "MIT"` in every `package.json`.
- `npm audit`: 0 vulnerabilities. `cross-spawn`, `node-forge` and `terser` were updated in the lockfile within their
  ranges; `minimatch` (in `@expo/fingerprint`) and `css-what` (in `react-native-svg`'s optional css entry, which the
  library does not import) are pinned to patched versions with `overrides` in the root `package.json` until upstream
  catches up.

### Checks

typecheck of every workspace, `biome --error-on-warnings`, the 400-line cap, 435 tests (+ new ones for the
customization system, uncontrolled modes, `Select`/`Toggle` keyboard, Esc in `Dialog`, layout primitives, APG
keyboard and form behaviour in `apg.test.tsx`), coverage thresholds, `npm audit` — all green.

### Behaviour changes (note when upgrading)

- `Toast`: the close button renders only when `onClose` is given.
- `Select`: the head is a `<button>`; the sheet floating over the content is opt-in (`floating`), the default is as
  before.
- The layout component is called `View` (the name `Box` is taken by a type in `core`).
- Light scheme: `ok`, `warn` and `crit` are darker (AA contrast). `Button color="tertiary"` ink is `--vsl-on-tertiary`.
- Per-component imports draw only registered icons (plus the components' own glyphs); the root entry is unchanged.
- An input `Chip` (`onRemove`) renders a `<span role="group">` with two buttons instead of one `<button>`.
- `Dialog` renders a `<dialog>` (modal unless `inline`); `tone="crit"` has `role="alertdialog"` and focuses Cancel.
- `FieldFrame`/`TextField` root is a `<div>` with a `<label for>`; the `as` prop is deprecated and ignored.
- Composite widgets have one tab stop: Tab leaves a radio group, tab list or menu instead of visiting every item.
- `Select` and `Tooltip` floating layers use the `popover` attribute (top layer) and position with `position: fixed`.
- `Stepper`: at a limit its − / + button is `aria-disabled="true"` (still focusable), not `disabled`.
- `DropArea`: a `state` other than `disabled` / `uploading` no longer turns drops off; `state="idle"` still shows
  the drag-over look.
- `useThemeVars` applies the variables in a layout effect (before paint) instead of a passive one.
- `Skeleton` with a `width` no longer shrinks in a flex row (a 40×40 circle next to a full-width line stayed an oval);
  it is capped at 100% of its parent instead.
- New: `HueSlider` (web and native) — a 0–360° hue picker on a rainbow track; `hueStops()` in `core`. The docs
  playground's seed hue uses it.
- `Loader` spins and morphs circle → diamond → star (web: SMIL on one path; native: an animated `d`); under
  Reduce Motion it holds a still circle. `morphPath()` in `core`; `useReducedMotion()` in `@vessel-ui/native`.
- **Breaking — renamed to VesselUI:** packages `@lazarus-ui/*` → `@vessel-ui/*`; `LazarusProvider`,
  `LazarusGlobalStyle`, `useLazarusTheme`, `LAZARUS_CSS` → `VesselProvider`, `VesselGlobalStyle`, `useVesselTheme`,
  `VESSEL_CSS`; classes `lz-*`, keyframes `lz*` and `@layer lazarus` → `vsl-*`, `vsl*`, `@layer vessel`. Every CSS
  variable has one prefix: `--lz-button-height` → `--vsl-button-height`, and the theme's bare `--bg`, `--primary`,
  `--font-ui`, … → `--vsl-bg`, `--vsl-primary`, `--vsl-font-ui`. The old names are gone, with no aliases.
- New: every `native` control takes `style` and the layout props (`width`, `flex`, `margin`, …) on its root, as on the
  web; `boxStyle` and `StyleProps` do the same for a component of your own.
- **Breaking:** `THEMES` is gone from `core`: `getTheme(palette, scheme)` builds a theme on its first call and returns
  the same object after that. Importing the package no longer computes 46 themes.
- **Breaking — app-specific code removed:** the `@lazarus-ui/tiles` package (ready-made dashboard tiles and their
  sizing engine), `CsvRecorder` (web and native), the brand icons `discord`, `spotify`, `steam`, `obs` (and the
  `simple-icons` dependency), the unused `lzEq` / `lzMarq` / `lzMorph` keyframes and the Figtree font face. The demo's
  third Controls column (a snapshot of an app design file) is gone, and the demo and docs sample data no longer
  describe any particular app. `TreeSelect`'s default warning text is now "Needs attention".
  `TileStateContext` keeps only `hover` and `ring` (the tile engine's `editing`, `onFix`, `onBlocked`, `scale`,
  `marquee` and `useTileScale` went with it).
- New: **collision rules** — `CollisionRules` (`swap`, `push`, `compact`, `respectLocked`, `custom`) on `GridView`,
  `GridCanvas`, `previewMove` and `dropNew`, with ready-made `maxPerPage`, `keepClear`, `maxSize`; the rules gate the
  drop preview, the resize arrows and pads, the ↻ turn and the keyboard. `resolveAndFit` takes `{ swap, compact }`.
  **Breaking (subpath imports only):** `previewMove`, `dropNew` and `shiftsLocked` moved from
  `@vessel-ui/core/collision` to `@vessel-ui/core/drop` (the root entry exports both). With no `rules`, every grid
  behaves as before. `GridCanvas`'s keyboard / arrow resize and `GridView`'s pads go through `previewMove` too.
- `GridCanvas`: a pointer drop under the red "No room" ghost changes nothing (it used to commit the layout with the
  tile pushed onto the next page), as the keyboard drop already did.
- Native `usePager().goToPage` goes up to one blank page past the last (it stopped at the last one), as a drag held
  at the edge does.
- **Sizes and states follow the design file**, web and native. The ones an app can notice: `Fab` has no shadow (set
  `--vsl-fab-shadow` to get one back) and a 26 glyph; `Segmented` with icons alone is 36 tall, not 40; `Loader` on its
  tile is 26 and `--vsl-primary`, not 20 and `--vsl-on-pc`; `FloatingTabBar` sits on `--vsl-s3`; the ring of a chosen
  `RadioGroup` card is outside the card. Native outlined `Button` and unselected `Chip` are 3 narrower: their line comes
  out of the padding, as on the web.
- **Icons are Material Symbols Rounded** (they were Material Design Icons), the design's own set, under the same names.
  A plain name is now the outlined glyph; `<name>_fill`, or `<Icon filled>`, is the filled one. Selected tabs, segments,
  icon cells and icon buttons, badges, alerts and toasts draw it by themselves. `dangerous` is an octagon now: for the
  triangle use `warning`. The whole set grew from 70 to 180 KB (27 to 60 KB gzipped), the glyphs that
  per-component imports carry from 7 to 19 KB (2.6 to 5.3 KB gzipped).
- `Stepper` (web): the buttons of a disabled stepper no longer fade twice.
- **Breaking — one set of prop names**, a neutral `Dialog` with `open`, and explicit exports: [every old and new
name](MIGRATION.md). New: `labels` and `locale` on `VesselProvider` (`LABELS`, `ConfigProvider`), your own elements as
  icons, `render` / `renderLink` for router links, `open` on `Select`, `Combobox` and `DatePicker`.

---

## 3. Roadmap

1. **Publish**: the build is done (`npm run build` → `packages/*/dist`: ESM, `.d.ts`, CSS; `npm run build:check` uses it
   from an app). Left: the first release, a changelog, and `npm i @vessel-ui/web` in the README and on the site.
2. ~~**Prefixed CSS variables**~~: done, `--vsl-bg`, `--vsl-primary`, …, without aliases (nothing was published yet).
3. **`native`**: `style` and layout props are done; tokens through the theme
   (`theme.components.Button.height`) are not.
4. ~~**Lazy theme**~~: done, `getTheme` computes a palette on its first call.
5. ~~**Visual regression tests and axe in CI**~~: done, `scripts/visual`: the demo is compared with that of the base
   branch (a difference warns), and axe checks every page of the site and the demo (a violation fails).
6. Drop the `overrides` once Expo and `react-native-svg` ship the patched `minimatch` / `css-what`.
7. ~~**Toast region**~~: done, `createToaster()` and `ToastRegion`.
8. **Forced colours**: `@media (forced-colors: active)` for every state drawn only by a fill — `Toggle`, `Check`,
   `Radio`, `Slider` / `VolumeFader`, `Progress`, `Tabs`, `Chip` — checked in Playwright with `forcedColors: 'active'`.
9. **Composition**: `MenuButton` and `Popover` are done; `asChild` on buttons and list rows and an `open` prop on
   `Dialog` are not.
10. **Size budget**: `size-limit` per entry in CI.

---

## 4. Against UI-library practice

Compared with Radix UI, React Aria, MUI, Chakra / Mantine (web) and React Native Paper / Tamagui (native).

| Practice                                                                  | Reference                                            | VesselUI                                                          | Status                                        |
| ------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------- |
| Controlled + uncontrolled (`value` / `defaultValue` / `onChange`)         | all                                                  | every input (`useControlled`)                                     | done                                          |
| `ref` on every component, merged with internal refs, React 19 ref cleanup | Radix, MUI                                           | `ref` prop + `useMergedRef`                                       | done (#28)                                    |
| `className` / `style` / native attributes pass through                    | all                                                  | `rootProps`                                                       | done                                          |
| One tab stop per composite widget, APG keyboard maps, tested              | React Aria, Radix                                    | `useRovingKeys`, `apg.test.tsx`                                   | done                                          |
| Focus never lost when a control changes state                             | React Aria                                           | Stepper fixed (#30)                                               | done                                          |
| Reduced motion respected globally                                         | React Aria, Chakra                                   | `prefers-reduced-motion` in `base.css`                            | done                                          |
| RTL (logical properties, mirrored keys)                                   | React Aria, MUI                                      | logical CSS, `isRtl`                                              | done                                          |
| IME-safe Enter handling                                                   | React Aria, Mantine                                  | `composing()` (#34)                                               | done                                          |
| Every built-in string overridable (i18n)                                  | React Aria (locale packs), MUI                       | `labels` props (#26, #27)                                         | done; a single locale provider is not offered |
| Styles overridable without specificity wars                               | Mantine (`@layer`), Radix Themes                     | `@layer vessel` + BEM + `--vsl-*` tokens                          | done                                          |
| SSR / RSC safe (`'use client'`, no DOM at import)                         | all                                                  | `'use client'`, guarded globals, `ThemeScope` renders vars inline | done                                          |
| No flash of unthemed content                                              | MUI, Chakra                                          | layout effect (#29); `ThemeScope` for SSR                         | done                                          |
| Per-component entries, tree-shakable, icons on demand                     | MUI, Mantine                                         | `exports` map, `sideEffects` (web/core), icon registry            | done (web, core)                              |
| Built `dist` (ESM + `.d.ts`), semver, changelog                           | all                                                  | `npm run build`, checked in CI; not published, no changelog       | roadmap 1                                     |
| Prefixed global CSS variables                                             | Radix Themes (`--accent-*`), Mantine (`--mantine-*`) | `--vsl-bg`, `--vsl-primary`, …                                    | done                                          |
| Same contract on native                                                   | Tamagui, Paper                                       | controlled-only, no `style` props                                 | roadmap 3                                     |
| Toasts announced from a persistent live region                            | Radix Toast viewport, React Aria `ToastRegion`       | `ToastRegion` writes each message into one                        | done                                          |
| Windows High Contrast (`forced-colors`) for state shown by fill only      | React Aria, Fluent                                   | handled in `Segmented`, `ConnectedGroup`, `Search` only           | roadmap 8                                     |
| Composable primitives (`asChild` / slots, a menu trigger, a popover)      | Radix, React Aria                                    | `MenuButton`, `Popover`; no `asChild`, `Dialog` opens by mounting | roadmap 9                                     |
| Automated axe + visual regression in CI                                   | Radix, Chakra                                        | jobs `site` and `visual`; open menus and dialogs aren't covered   | done                                          |
| Bundle-size budget in CI                                                  | MUI, Mantine (size-limit)                            | none                                                              | roadmap 10                                    |
