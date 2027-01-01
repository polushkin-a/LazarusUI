# Renamed before the first release

Every name that changed when the props of all components were brought to one set ([the rules](props.md)). TypeScript
points at each of them. “Labels” go in the component's `labels` prop, or once in the provider.

## The packages

| Was                                           | Is                                                              |
| --------------------------------------------- | --------------------------------------------------------------- |
| `@vessel-ui/web`, `@vessel-ui/web/all-icons`  | `@unspoken/vessel-ui`, `@unspoken/vessel-ui/all-icons`          |
| `@vessel-ui/native`, `@vessel-ui/native/grid` | `@unspoken/vessel-ui-native`, `@unspoken/vessel-ui-native/grid` |
| `@vessel-ui/core`, `@vessel-ui/core/icons`    | `@unspoken/vessel-ui-core`, `@unspoken/vessel-ui-core/icons`    |

## Both packages

| Component                                 | Was                                                            | Is                                                                                |
| ----------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `Dialog`                                  | `{open && <Dialog … />}`                                       | `<Dialog open={open} … />` (`open` is required)                                   |
| `Dialog`                                  | `onCancel`, `body`                                             | `onClose`, `text`                                                                 |
| `Dialog`                                  | a red “Remove” with a bin by default                           | neutral, “OK”, no icon: give `tone="crit" icon="delete" confirmLabel="Remove"`    |
| `Dialog`                                  | “Cancel” and “OK” whatever the handlers                        | both only with `onClose` and `onConfirm`; with one of them, one button            |
| `Toast`, `toaster.show()`                 | `level`                                                        | `tone`                                                                            |
| `Toast`, `Alert`, `Drawer`, `ToastRegion` | `closeLabel`                                                   | `labels.close`                                                                    |
| `MultiSelect`                             | `selected`, `defaultSelected`, `countLabel="3 of 5"`           | `value`, `defaultValue`, `labels.count(on, of)`                                   |
| `Select`                                  | `note`                                                         | `helper`                                                                          |
| `Table`                                   | `onSort`, `onSelect`, `onPage`                                 | `onSortChange`, `onSelectedChange`, `onPageChange`                                |
| `Pagination`                              | `onChange`                                                     | `onPageChange`                                                                    |
| `PageStrip`                               | `pages`, `onPage`                                              | `count`, `onPageChange`                                                           |
| `PageStrip`                               | `label(i)`, `title(i)` (from 0), `addLabel`                    | `labels.number(n)`, `labels.page(n)` (from 1), `labels.add`                       |
| `VolumeFader`                             | `VolumeFader`, `title`, `defaultLabel`                         | `Fader`, `label`; the default is a mark: `{ value: 100, label: '100 · default' }` |
| `ShortcutRecorder`, `FloatingTabBar`      | always controlled                                              | controlled, or its own state (`defaultCombo`, `defaultValue`)                     |
| `Menu`                                    | `{ label: '-', divider: true }`                                | `{ divider: true }`                                                               |
| `TreeSelect`                              | `total` in every section                                       | optional: the number of its rows                                                  |
| `Breadcrumbs`                             | `onDeeper`                                                     | gone: give `onNavigate`                                                           |
| `Breadcrumbs`                             | `hideBack`; a back square and crumbs that do nothing           | gone: the square comes with `onBack`, crumbs to press with `onNavigate`           |
| `MultiSelect`, `ScrollableTabs`           | `current`, `off` in an option                                  | gone: use `sub`, `disabled`                                                       |
| core `zoneFill`, `huePaint`, `OLED_THEME` | exported                                                       | gone: `createTheme` with `tokens`                                                 |
| `Slider`, `RangeSlider`                   | `tone`                                                         | `color`                                                                           |
| `Slider`, `HueSlider`                     | `w`                                                            | `width`                                                                           |
| `TextArea`                                | `max`                                                          | `maxLength` (typing stops there now)                                              |
| `SearchBar`                               | `clearLabel`                                                   | `labels.clear`                                                                    |
| `IconButton`, `IconGrid` (web)            | `glyph`                                                        | `iconSize`                                                                        |
| `IconGrid`                                | `uploadLabel`                                                  | `labels.upload`                                                                   |
| `PathField`                               | `glyph`                                                        | `icon`                                                                            |
| `Progress`, `WaveProgress`, `Loader`      | `label`                                                        | `aria-label`                                                                      |
| `Avatar`, `AvatarGroup`                   | `statusLabel`, `moreLabel(n)`                                  | `labels.online` …, `labels.more(n)`                                               |
| `UndoBar`                                 | `undoLabel`                                                    | `labels.undo`                                                                     |
| `Toggle`                                  | `title`                                                        | `label`                                                                           |
| `DropArea`                                | `onFiles(files: FileList)`, dropped files of any type          | `onFiles(files: File[])`, only those `accept` allows; the rest go to `onReject`   |
| `PathField`                               | `onDropPath(path)`                                             | `onDropPath(name, file)`                                                          |
| the grid                                  | `RemoveBadge` is called “Remove”, `RotateBadge` “Rotate” (web) | “Remove tile”, “Rotate tile”                                                      |

## Web

| Component          | Was                                                                                                  | Is                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| imports            | `@vessel-ui/web/buttons`, `/theme`, `/grid` …                                                        | `@unspoken/vessel-ui`                                                    |
| `Text`             | `tone`                                                                                               | `color`                                                                  |
| `Badge`            | `bg`, `color`                                                                                        | `color`, `textColor`                                                     |
| `Note`             | `bg`, `fg`                                                                                           | `color`, `textColor`                                                     |
| `Fab`              | `glyph`                                                                                              | `iconSize`                                                               |
| `Icon`             | `path`                                                                                               | `name`                                                                   |
| `Link`             | `externalLabel`                                                                                      | `labels.newTab`                                                          |
| `Chip`             | `removeLabel`                                                                                        | `labels.remove(name)`                                                    |
| `Fader`            | `readOnlyLabel`                                                                                      | `labels.readOnly`                                                        |
| `ShortcutRecorder` | `metaLabel`                                                                                          | `labels.meta`                                                            |
| `ToastRegion`      | `label`                                                                                              | `aria-label`                                                             |
| `ListRow`          | `onClick()`                                                                                          | `onClick(event)`                                                         |
| `GridCanvas`       | `keyboardLabels`                                                                                     | in `labels`; its `at` has no full stop at the end                        |
| CSS                | `[data-level]` on a toast, `[data-tone]` on `Text`                                                   | `[data-tone]`, `[data-color]`                                            |
| CSS                | `vsl-dialog__body`, `vsl-path-field__glyph`, `vsl-toggle__title`                                     | `vsl-dialog__text`, `vsl-path-field__icon`, `vsl-toggle__label`          |
| CSS                | `--vsl-card-radius` on `Toggle` and `Radio` cards, `MultiSelect`                                     | `--vsl-toggle-radius`, `--vsl-radio-radius`, `--vsl-multi-select-radius` |
| no longer exported | `cx`, `sc`, `fs`, `toCss`, `rootProps`, `useControlled`, `useMergedRef`, `layoutStyle`, `GridTile` … | internal                                                                 |

## React Native

| Component                                 | Was                                                                                        | Is                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `ThemeProvider`                           | `ThemeProvider`                                                                            | `VesselProvider`, also with `labels`, `locale` |
| `Switch`                                  | `active`, `onValueChange`                                                                  | `on`, `onChange`                               |
| `PageDots`                                | `totalPages`, `goToPage`, `pageLabel(i)`                                                   | `count`, `onPageChange`, `labels.page(n)`      |
| `Select`, `Stepper`                       | `label` (never shown)                                                                      | `aria-label`                                   |
| `RemoveBadge`, `LockBadge`, `RotateBadge` | `label`                                                                                    | `title`                                        |
| `Link`                                    | `externalLabel`                                                                            | `labels.browser`                               |
| no longer exported                        | `useOptionalTheme`, `sliderA11y`, `ChromeRing`, `layoutStyle`, `Guides`, `Wiggle`, `Scrim` | internal                                       |

## Core

| Was                                                                       | Is                            |
| ------------------------------------------------------------------------- | ----------------------------- |
| `PaletteV2`, `SchemeV2`, `TokensV2`                                       | `Palette`, `Scheme`, `Tokens` |
| `@vessel-ui/core/theme`, `/collision`, `/drop` …                          | `@unspoken/vessel-ui-core`    |
| helpers of the controls (dates, numbers, sorting, `clamp`, `morphPath` …) | internal                      |
