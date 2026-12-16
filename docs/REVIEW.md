# Repository review (tech lead)

Goal: the library should be **independent and flexible** — every component importable on its own, everything
customizable (sizes, units, flex, texts, font sizes, colours), with clear documentation and a demo site.

State before the review: a strong foundation — a pure `core` engine at 100% coverage, two renderers with matching
names, 23 oklch palettes, strict CI gates (typecheck, biome with no warnings, a 400-line cap, coverage). The weak spot
was the **public API of the DOM components**: it was built for a single consumer, not for other people's code.

---

## 1. Findings

| #   | Finding                                                                                                                                                                                                                                                                                                         | Severity | Status                                                                            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| 1   | No DOM component accepted `className`, `style`, `ref` or native attributes (`id`, `data-*`, `aria-*`, handlers)                                                                                                                                                                                                 | high     | fixed                                                                             |
| 2   | ~640 hard-coded `px` in styles: height, padding, font size and radii could not be changed, globally or per instance                                                                                                                                                                                             | high     | fixed (web)                                                                       |
| 3   | Sizes were px numbers only; no `%`, `rem`, `auto`, `fit-content`, no flex props                                                                                                                                                                                                                                 | high     | fixed                                                                             |
| 4   | Components grouped into large files (`inputs`, `fields`, `nav`, `groups`, `feedback`, `surfaces`) and no `exports` in `package.json` — importing one component on its own was impossible                                                                                                                        | high     | fixed                                                                             |
| 5   | No way to build your own theme: only the 23 built-in palettes                                                                                                                                                                                                                                                   | medium   | fixed — `createTheme`                                                             |
| 6   | Accessibility: `Select` was a `div` with no keyboard support, its list was in the flow and did not close on an outside click; `Toggle`/`Check`/`MultiSelect`/`ListRow` were not focusable; `VolumeFader` had no keyboard; `Dialog` had no `role`/Esc; `Tooltip` was hover-only; `Progress`/`Toast` had no roles | high     | fixed                                                                             |
| 7   | Hard-coded English strings ("Search", "Browse", "Cancel", "Back", …)                                                                                                                                                                                                                                            | medium   | fixed — `labels` and similar props                                                |
| 8   | Many inputs were controlled-only: without `onChange` the component was dead                                                                                                                                                                                                                                     | medium   | fixed — `value` / `defaultValue`                                                  |
| 9   | Colours were fixed `tone`s only; no arbitrary colour for one instance                                                                                                                                                                                                                                           | medium   | fixed — `color`, `bg`, `textColor`                                                |
| 10  | No layout or typography primitives — users had to write CSS                                                                                                                                                                                                                                                     | medium   | fixed — `View/Stack/Row/Grid/Text/Divider`                                        |
| 11  | No user documentation and no demo site                                                                                                                                                                                                                                                                          | medium   | fixed — `docs/`, `apps/docs`                                                      |
| 12  | Unprefixed global CSS variables (`--bg`, `--on`, `--track`, `--primary`) can clash with the host app's CSS                                                                                                                                                                                                      | medium   | roadmap (breaking change)                                                         |
| 13  | Packages ship as TS sources only: no `dist`, `.d.ts` or ESM/CJS build; not published to npm                                                                                                                                                                                                                     | high     | roadmap                                                                           |
| 14  | `UNLICENSED` and no `LICENSE` file — a portfolio project others may use needs a licence                                                                                                                                                                                                                         | high     | fixed — MIT                                                                       |
| 15  | `@lazarus-ui/native`: its controls also lack `style` / layout props and tokens                                                                                                                                                                                                                                  | medium   | next phase                                                                        |
| 16  | `THEMES` (23 × 2 themes) is computed at module load — hurts tree-shaking of `core`                                                                                                                                                                                                                              | low      | roadmap                                                                           |
| 17  | Fonts are loaded from Google Fonts at runtime                                                                                                                                                                                                                                                                   | low      | opt-in with `fonts` (default off)                                                 |
| 18  | `npm audit` failed: `cross-spawn` 7.0.6 (critical) via the Expo CLI, plus moderate/low advisories in `minimatch`, `css-what`, `node-forge` and `terser` (all transitive; present before the review)                                                                                                             | high     | fixed — 0 vulnerabilities                                                         |
| 19  | Second audit: `Button color="tertiary"` drew `onTc` (the container ink) on the solid `tertiary` fill — contrast 1.5:1 dark, 2.4:1 light                                                                                                                                                                         | high     | fixed — new `onTertiary` token                                                    |
| 20  | Light scheme status colours failed AA in all 23 palettes (`warn` on `warnC` 2.8:1, `onStatus` on `warn` 3.4:1, `ok` on `bg` 3.9:1, …)                                                                                                                                                                           | high     | fixed — darker light `ok`/`warn`/`crit`; a test holds every palette to 4.5:1      |
| 21  | Any component drawing an `Icon` bundled the whole icon set (~70 KB), even with per-component imports                                                                                                                                                                                                            | medium   | fixed — icon registry, named icon exports                                         |
| 22  | `Progress`, `Slider` and `Stepper` had no accessible name without a visible label; `MultiSelect` nested a checkbox in a button; `Chip` with `onRemove` nested a button in a button                                                                                                                              | medium   | fixed                                                                             |
| 23  | Docs site: the top bar overflowed on phones (390 px), no `<main>` on the landing, skipped heading levels, scrollable code not focusable, unlabelled demo inputs                                                                                                                                                 | medium   | fixed                                                                             |
| 24  | Package `files`/`exports` shipped and exposed test files; Biome schema behind the CLI                                                                                                                                                                                                                           | low      | fixed                                                                             |
| 25  | GitHub Pages deploy fails until Pages is enabled for the repository                                                                                                                                                                                                                                             | low      | owner: Settings → Pages → Source: GitHub Actions                                  |
| 26  | Grid chrome (✕, padlock, ↻, resize arrows, the drag ghost's "No room") could not be translated on web or native                                                                                                                                                                                                 | medium   | fixed — `labels` on `GridCanvas` / `GridView`                                     |
| 27  | `TreeSelect`'s "May stall polling" (web + native) and native "Select all" / "2 of 5" were hard-coded                                                                                                                                                                                                            | medium   | fixed — `labels`                                                                  |
| 28  | `useMergedRef` ignored the cleanup a React 19 callback ref returns (and called it with `null` instead)                                                                                                                                                                                                          | medium   | fixed                                                                             |
| 29  | `useThemeVars` set the variables after the first paint (one unthemed frame)                                                                                                                                                                                                                                     | medium   | fixed — layout effect                                                             |
| 30  | `Stepper` ± disabled itself at a limit and dropped the keyboard focus to `<body>`                                                                                                                                                                                                                               | medium   | fixed — `aria-disabled`                                                           |
| 31  | A `GridCanvas` unmounted mid-press still lifted the tile 500 ms later and leaked window listeners                                                                                                                                                                                                               | medium   | fixed                                                                             |
| 32  | `DropArea` with any `state` refused drops, so the browser opened the dropped file                                                                                                                                                                                                                               | high     | fixed — only `disabled` / `uploading` refuse                                      |
| 33  | `PageStrip` drag used a fixed 40 px slot, wrong at any `--lz-scale` but 1                                                                                                                                                                                                                                       | medium   | fixed — measures the cards                                                        |
| 34  | Enter during IME composition submitted `SearchBar`, picked a `Select` option, committed `Stepper`                                                                                                                                                                                                               | medium   | fixed                                                                             |
| 35  | Tile faders (`FaderZone`, `Fader`, `WaveFader`, the mixer sheet) and `SeekZone` had no accessible name, value or step actions                                                                                                                                                                                   | high     | fixed — `sliderA11y` on all of them; `values` prop on `SizedTile`                 |
| 36  | Tile buttons were announced by internal ids (`mute.2`, `bigger-tile`, `0`), untranslated                                                                                                                                                                                                                        | high     | fixed — names from the tile dictionary, item titles or the text drawn in the zone |
| 37  | `step={0}` sent `NaN` volume from `MicVolume` / `VoiceMixer`                                                                                                                                                                                                                                                    | medium   | fixed — step clamped to ≥ 1                                                       |
| 38  | `VoiceMixer` dropped the last fader move when it unmounted within 250 ms                                                                                                                                                                                                                                        | medium   | fixed — flushed on unmount                                                        |
| 39  | Mixer and Wave Link sheet buttons had no role, the picked preset / mix no selected state, the scrim no name                                                                                                                                                                                                     | medium   | fixed                                                                             |
| 40  | A drag-scrolled queue stayed scrolled past its end after its content shrank                                                                                                                                                                                                                                     | low      | fixed — glides back to the end                                                    |
| 41  | A removed blocked tile stayed counted in `useBlockedTiles`                                                                                                                                                                                                                                                      | low      | fixed — reports `false` on unmount                                                |

---

## 2. What changed

### Customization system (`packages/web/src/system.ts`)

- `Size = number | string` — a number is px, a string is any CSS value (`'100%'`, `'12rem'`, `'auto'`,
  `'min(100%, 320px)'`).
- Every size in the styles goes through `calc(Npx * var(--lz-scale, 1))`; text also through `--lz-font-scale`, radii
  through `--lz-radius-scale`. One number scales the whole library or any part of it (the variables cascade).
- Component tokens: `var(--lz-button-height, <canon × scale>)` — every dimension can be set in CSS, on a parent or on
  the instance itself through `style`.
- `LayoutProps` on every root: `width`, `height`, `min/maxWidth`, `min/maxHeight`, `flex`, `grow`, `shrink`, `basis`,
  `alignSelf`, `justifySelf`, `order`, `margin`.
- `rootProps()` — one merge path: base style → layout props → the user's `style` (the last one wins); a stable
  BEM class (`lz-button`, `lz-select__sheet`) with states and variants as data attributes; everything else goes to
  the root as native attributes.
  `ref` is a plain prop (React 19).
- `useControlled` — controlled / uncontrolled for every input.

### Separate imports

- One module per component; the old group files stay as re-exports (existing imports keep working).
- `exports` in `package.json`: `@lazarus-ui/web/<module>`, `/system`, `/theme`, `/icon`, `/all-icons`, `/chrome`,
  `/grid`; `@lazarus-ui/core/<module>`, `@lazarus-ui/core/icons`. Test files are neither exported nor packed.
- Icons: every icon is a named export (`iconBolt`); `Icon` draws by name from a registry. The root entry registers the
  whole set (its only side effect); per-component imports carry just the ~35 glyphs components draw themselves and
  register the rest with `registerIcons`. `@lazarus-ui/web/buttons` alone went from 74 KB to 13 KB minified.

### Styling: static CSS instead of styled-components

- `@lazarus-ui/web` no longer depends on styled-components. Each component imports one plain CSS file; the rules live
  in `@layer lazarus`, so the app's own CSS wins without specificity fights. No runtime style injection, no
  hydration cost, works in React Server Component trees (`'use client'` on component modules).
- BEM class names for every part (`lz-select__option`) and data attributes for states and variants
  (`[data-selected]`, `[data-variant]`) — the convention of Radix, React Aria, Base UI and Ark UI.
- Dynamic values go through custom properties; hover rules sit inside `@media (hover: hover)`; focus is a
  `:focus-visible` outline; `prefers-reduced-motion` and `forced-colors` are handled; logical properties for RTL.
- The rules are written down in [STYLING.md](STYLING.md). The site's screenshots were compared before and after the
  migration: no visual differences.

### Theme

- `createTheme({ palette?, seed?, scheme?, tokens?, shadowColor? })` — a built-in palette, your own oklch seed and/or
  exact tokens. `LazarusProvider` = global styles + a `ThemeScope` with the knobs `scale`, `fontScale`,
  `radiusScale`, `fontFamily`, `monoFamily`.
- `onTertiary` (`--on-tertiary`) — the ink on a solid tertiary fill, separate from `onTc` (on the tertiary container).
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
- Light scheme: `ok`, `warn` and `crit` are darker (AA contrast). `Button color="tertiary"` ink is `--on-tertiary`.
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
- Tiles: zones are named in words (the tile dictionary, item titles, the zone's own text) and never by their id; a zone
  with no name is unnamed. New words in the tile dictionary: `nextPage`, `volume`, `timeOf`.
- Tiles: `SizedTile` takes `values` (a zone's current level, step, spoken text, read-only) for its fader and seek zones;
  `Fader` and `WaveFader` take a `label`; `sliderA11y` is exported from `@lazarus-ui/native`.
- Tiles: `MicVolume` / `VoiceMixer` treat a `step` below 1 as 1; `VoiceMixer` sends a pending level on unmount.
- `Skeleton` with a `width` no longer shrinks in a flex row (a 40×40 circle next to a full-width line stayed an oval);
  it is capped at 100% of its parent instead.
- New: `HueSlider` (web and native) — a 0–360° hue picker on a rainbow track; `hueStops()` in `core`. The docs
  playground's seed hue uses it.

---

## 3. Roadmap

1. **Build and publish**: `tsup`/`tsc` → `dist` (ESM + `.d.ts`), `files`, `publishConfig`, changesets; then
   `npm i @lazarus-ui/web` in the README and on the site.
2. **Prefixed CSS variables**: `--lz-bg`, `--lz-primary`, … with aliases for the old names during a
   deprecation window.
3. **`native`**: the same contract — `style`, layout props, tokens through the theme
   (`theme.components.Button.height`), `labels`.
4. **Lazy theme**: compute a palette on demand instead of `THEMES` at load.
5. **Visual regression tests** (Playwright screenshots of the site's pages) and accessibility checks (axe) in CI.
6. Drop the `overrides` once Expo and `react-native-svg` ship the patched `minimatch` / `css-what`.
7. **Toast region**: a `ToastRegion` (one persistent `aria-live` region, a stack, focus hotkey) so every toast is
   announced, whatever the screen reader does with live regions that arrive already filled.
8. **Forced colours**: `@media (forced-colors: active)` for every state drawn only by a fill — `Toggle`, `Check`,
   `Radio`, `Slider` / `VolumeFader`, `Progress`, `Tabs`, `Chip` — checked in Playwright with `forcedColors: 'active'`.
9. **Composition**: `asChild` on buttons and list rows, a `MenuButton` / `Popover` pair, an `open` prop on `Dialog`.
10. **Size budget**: `size-limit` per entry in CI.

---

## 4. Against UI-library practice

Compared with Radix UI, React Aria, MUI, Chakra / Mantine (web) and React Native Paper / Tamagui (native).

| Practice                                                                  | Reference                                            | Lazarus UI                                                        | Status                                        |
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
| Styles overridable without specificity wars                               | Mantine (`@layer`), Radix Themes                     | `@layer lazarus` + BEM + `--lz-*` tokens                          | done                                          |
| SSR / RSC safe (`'use client'`, no DOM at import)                         | all                                                  | `'use client'`, guarded globals, `ThemeScope` renders vars inline | done                                          |
| No flash of unthemed content                                              | MUI, Chakra                                          | layout effect (#29); `ThemeScope` for SSR                         | done                                          |
| Per-component entries, tree-shakable, icons on demand                     | MUI, Mantine                                         | `exports` map, `sideEffects` (web/core), icon registry            | done (web, core)                              |
| Built `dist` (ESM + `.d.ts`), semver, changelog                           | all                                                  | sources only, no changesets                                       | roadmap 1                                     |
| Prefixed global CSS variables                                             | Radix Themes (`--accent-*`), Mantine (`--mantine-*`) | `--bg`, `--primary`, …                                            | roadmap 2                                     |
| Same contract on native                                                   | Tamagui, Paper                                       | controlled-only, no `style` props                                 | roadmap 3                                     |
| Toasts announced from a persistent live region                            | Radix Toast viewport, React Aria `ToastRegion`       | each `Toast` is its own `role="status"` / `alert`                 | roadmap 7                                     |
| Windows High Contrast (`forced-colors`) for state shown by fill only      | React Aria, Fluent                                   | handled in `Segmented`, `ConnectedGroup`, `Search` only           | roadmap 8                                     |
| Composable primitives (`asChild` / slots, a menu trigger, a popover)      | Radix, React Aria                                    | fixed shapes; `Menu` has no trigger, `Dialog` opens by mounting   | roadmap 9                                     |
| Automated axe + visual regression in CI                                   | Radix, Chakra                                        | local Playwright harness only                                     | roadmap 5                                     |
| Bundle-size budget in CI                                                  | MUI, Mantine (size-limit)                            | none                                                              | roadmap 10                                    |
