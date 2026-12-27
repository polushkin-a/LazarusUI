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

Used the sources from this repository before? [Every renamed prop](docs/MIGRATION.md).
