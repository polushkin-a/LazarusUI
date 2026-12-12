# Repository review (tech lead)

Goal: the library should be **independent and flexible** — every component importable on its own, everything
customizable (sizes, units, flex, texts, font sizes, colours), with clear documentation and a demo site.

State before the review: a strong foundation — a pure `core` engine at 100% coverage, two renderers with matching
names, 23 oklch palettes, strict CI gates (typecheck, biome with no warnings, a 400-line cap, coverage). The weak spot
was the **public API of the DOM components**: it was built for one app (Lazarus), not for other people's code.

---

## 1. Findings

| #   | Finding                                                                                                                                                                                                                                                                                                         | Severity | Status                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------ |
| 1   | No DOM component accepted `className`, `style`, `ref` or native attributes (`id`, `data-*`, `aria-*`, handlers)                                                                                                                                                                                                 | high     | fixed                                      |
| 2   | ~640 hard-coded `px` in styles: height, padding, font size and radii could not be changed, globally or per instance                                                                                                                                                                                             | high     | fixed (web)                                |
| 3   | Sizes were px numbers only; no `%`, `rem`, `auto`, `fit-content`, no flex props                                                                                                                                                                                                                                 | high     | fixed                                      |
| 4   | Components grouped into large files (`inputs`, `fields`, `nav`, `groups`, `feedback`, `surfaces`) and no `exports` in `package.json` — importing one component on its own was impossible                                                                                                                        | high     | fixed                                      |
| 5   | No way to build your own theme: only the 23 built-in palettes                                                                                                                                                                                                                                                   | medium   | fixed — `createTheme`                      |
| 6   | Accessibility: `Select` was a `div` with no keyboard support, its list was in the flow and did not close on an outside click; `Toggle`/`Check`/`MultiSelect`/`ListRow` were not focusable; `VolumeFader` had no keyboard; `Dialog` had no `role`/Esc; `Tooltip` was hover-only; `Progress`/`Toast` had no roles | high     | fixed                                      |
| 7   | Hard-coded English strings ("Search", "Browse", "Cancel", "Back", …)                                                                                                                                                                                                                                            | medium   | fixed — `labels` and similar props         |
| 8   | Many inputs were controlled-only: without `onChange` the component was dead                                                                                                                                                                                                                                     | medium   | fixed — `value` / `defaultValue`           |
| 9   | Colours were fixed `tone`s only; no arbitrary colour for one instance                                                                                                                                                                                                                                           | medium   | fixed — `color`, `bg`, `textColor`         |
| 10  | No layout or typography primitives — users had to write CSS                                                                                                                                                                                                                                                     | medium   | fixed — `View/Stack/Row/Grid/Text/Divider` |
| 11  | No user documentation and no demo site                                                                                                                                                                                                                                                                          | medium   | fixed — `docs/`, `apps/docs`               |
| 12  | Unprefixed global CSS variables (`--bg`, `--on`, `--track`, `--primary`) can clash with the host app's CSS                                                                                                                                                                                                      | medium   | roadmap (breaking for Lazarus)             |
| 13  | Packages ship as TS sources only: no `dist`, `.d.ts` or ESM/CJS build; not published to npm                                                                                                                                                                                                                     | high     | roadmap                                    |
| 14  | `UNLICENSED` and no `LICENSE` file — a portfolio project others may use needs a licence                                                                                                                                                                                                                         | high     | fixed — MIT                                |
| 15  | `@lazarus-ui/native`: its controls also lack `style` / layout props and tokens                                                                                                                                                                                                                                  | medium   | next phase                                 |
| 16  | `THEMES` (23 × 2 themes) is computed at module load — hurts tree-shaking of `core`                                                                                                                                                                                                                              | low      | roadmap                                    |
| 17  | Fonts are loaded from Google Fonts at runtime                                                                                                                                                                                                                                                                   | low      | opt-out with `fonts={false}`               |
| 18  | `npm audit` failed: `cross-spawn` 7.0.6 (critical) via the Expo CLI, plus moderate/low advisories in `minimatch`, `css-what`, `node-forge` and `terser` (all transitive; present before the review)                                                                                                             | high     | fixed — 0 vulnerabilities                  |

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
  `lz-<Name>` class + modifiers for global CSS and tests; everything else goes to the root as native attributes.
  `ref` is a plain prop (React 19).
- `useControlled` — controlled / uncontrolled for every input.

### Separate imports

- One module per component; the old group files stay as re-exports (backwards compatible with Lazarus).
- `exports` in `package.json`: `@lazarus-ui/web/<module>`, `/system`, `/theme`, `/icon`, `/chrome`, `/grid`;
  `@lazarus-ui/core/<module>`. `sideEffects: false`.

### Theme

- `createTheme({ palette?, seed?, scheme?, tokens?, shadowColor? })` — a built-in palette, your own oklch seed and/or
  exact tokens. `LazarusProvider` = global styles + a `ThemeScope` with the knobs `scale`, `fontScale`,
  `radiusScale`, `fontFamily`, `monoFamily`.

### Accessibility

Roles and keyboard: `Select` (a button + `listbox`, arrows/Enter/Esc, outside click, `floating` mode), `Tabs` and
`Segmented` (arrows), `Menu` (arrows, disabled items), `Toggle`/`Check` (Space/Enter), `Slider`/`VolumeFader`/
`Stepper` (`slider`/`spinbutton`, arrows; `Slider` also PageUp/Down, Home/End), `Dialog` (`role="dialog"`,
`aria-modal`, Esc), `Tooltip` (focus), `Progress`/`Loader` (`progressbar`/`status`), `Breadcrumbs` (`nav`,
`aria-current`), `Icon` (`title` → `role="img"`, otherwise `aria-hidden`).

### Documentation and site

- `docs/getting-started.md`, `docs/customization.md`, `docs/theming.md` — the guides.
- `apps/docs` — an MUI-style site: a landing page (live showcase, a switcher of the 23 palettes for the whole site, a
  seed/scale/font/radius playground that prints its code), a page per component with live **editable** examples, a
  token table, accessibility notes and props tables **generated from the TypeScript sources**
  (`scripts/gen-api.mjs`). The guides are rendered from the same `docs/*.md`.
- Deploy: `.github/workflows/docs.yml` → GitHub Pages (enable: Settings → Pages → Source: GitHub Actions).

### Licence and dependencies

- MIT: `LICENSE` at the root and in each publishable package, `"license": "MIT"` in every `package.json`.
- `npm audit`: 0 vulnerabilities. `cross-spawn`, `node-forge` and `terser` were updated in the lockfile within their
  ranges; `minimatch` (in `@expo/fingerprint`) and `css-what` (in `react-native-svg`'s optional css entry, which the
  library does not import) are pinned to patched versions with `overrides` in the root `package.json` until upstream
  catches up.

### Checks

typecheck of every workspace, `biome --error-on-warnings`, the 400-line cap, 392 tests (+ new ones for the
customization system, uncontrolled modes, `Select`/`Toggle` keyboard, Esc in `Dialog`, layout primitives), coverage
thresholds, `npm audit` — all green.

### Behaviour changes (note when updating Lazarus)

- `Toast`: the close button renders only when `onClose` is given.
- `Select`: the head is a `<button>`; the sheet floating over the content is opt-in (`floating`), the default is as
  before.
- The layout component is called `View` (the name `Box` is taken by a type in `core`).

---

## 3. Roadmap

1. **Build and publish**: `tsup`/`tsc` → `dist` (ESM + `.d.ts`), `files`, `publishConfig`, changesets; then
   `npm i @lazarus-ui/web` in the README and on the site.
2. **Prefixed CSS variables**: `--lz-bg`, `--lz-primary`, … with aliases for the old names during a transition; then
   update Lazarus.
3. **`native`**: the same contract — `style`, layout props, tokens through the theme
   (`theme.components.Button.height`), `labels`.
4. **Lazy theme**: compute a palette on demand instead of `THEMES` at load.
5. **Visual regression tests** (Playwright screenshots of the site's pages) and accessibility checks (axe) in CI.
6. Drop the `overrides` once Expo and `react-native-svg` ship the patched `minimatch` / `css-what`.
