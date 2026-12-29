# Changelog

What changes for an app that uses VesselUI. The three packages share one version. Before 1.0 a minor version
(0.1 → 0.2) may break something, and says so under **Breaking**; a patch (0.1.0 → 0.1.1) does not.

## Unreleased

The first release.

- `@vessel-ui/web`: components for React DOM, from buttons and fields to tables, pickers, overlays and toasts, and
  `GridCanvas`, a paged board of tiles to drag and resize.
  Forms, touch, right-to-left, server rendering and a screen reader are part of every control. A `Slider` takes marks,
  steps that change between them and a fill from any point; a `DatePicker` takes dates typed in the user's own format or
  yours, and picked from a calendar; `DateRangePicker` and `TimePicker` do the same for a first and a last day and for a
  time. A `Menu` takes submenus, ticks and headings, and opens from a button or as a
  `ContextMenu`.
- `@vessel-ui/native`: the same components, with the same props, for iOS, Android and react-native-web, and `GridView`
  with gestures.
- `@vessel-ui/core`: 23 palettes, `createTheme`, 294 icons, the grid's engine and its collision rules.

What reads or behaves differently from the sources of before:

- Numbers: a mark that the user's language doesn't set thousands apart with is the decimal one, so "1.234" is 1.234 in
  Russian and 1234 in German. "1.234,5" and "1,234.5" are the same number everywhere,
  whatever stood in the field before.
- Dates: months are written so that no two look the same in any language, and are read back as they are written.
- A range that is typed or picked has no day in it that the present limits leave out.
- A text that a `DatePicker`, a `DateRangePicker` or a `TimePicker` can't read keeps its form from being sent. A
  `TimePicker` submits `HH:mm`, whatever seconds it was given. A form sent while a field is being typed in has the
  text of now.
- A disabled link (`render`, `renderLink`) has no `href`; from a server it is `inert` until the page wakes.
- `GridCanvas`: nothing in a tile can be reached with Tab, but in a `liveTile`.
- A `DropArea` or a `PathField` that is off no longer leaves a dropped file to the browser, which opened it.

Used the sources from this repository before? [Every renamed prop](docs/MIGRATION.md).
