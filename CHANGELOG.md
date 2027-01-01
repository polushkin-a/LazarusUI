# Changelog

What changes for an app that uses VesselUI. The three packages share one version. Before 1.0 a minor version
(0.1 → 0.2) may break something, and says so under **Breaking**; a patch (0.1.0 → 0.1.1) does not.

## Unreleased

The first release.

- `@unspoken/vessel-ui`: components for React DOM, from buttons and fields to tables, pickers, overlays and toasts, and
  `GridCanvas`, a paged board of tiles to drag and resize.
  Forms, touch, right-to-left, server rendering and a screen reader are part of every control. A `Slider` takes marks,
  steps that change between them and a fill from any point; a `DatePicker` takes dates typed in the user's own format or
  yours, and picked from a calendar; `DateRangePicker` and `TimePicker` do the same for a first and a last day and for a
  time. A `Menu` takes submenus, ticks and headings, and opens from a button or as a
  `ContextMenu`.
- `@unspoken/vessel-ui-native`: the same components, with the same props, for iOS, Android and react-native-web, and
  `GridView` with gestures.
- `@unspoken/vessel-ui-core`: 23 palettes, `createTheme`, 294 icons, the grid's engine and its collision rules.

What reads or behaves differently from the sources of before:

- The packages have new names: `@vessel-ui/web` is `@unspoken/vessel-ui`, `@vessel-ui/native` is
  `@unspoken/vessel-ui-native`, `@vessel-ui/core` is `@unspoken/vessel-ui-core`. The rest is in
  [Renamed](docs/MIGRATION.md).
- Numbers: a mark that the user's language doesn't set thousands apart with is the decimal one, so "1.234" is 1.234 in
  Russian and 1234 in German. With both marks in it a number is read the way of its language: "1.234,5" is 1234.5 in
  German and Russian, and 1.2345 in English. Editing part of a formatted number keeps its grouping.
- A required `NumberField` or `Combobox` keeps a text that is no number or option, and says so when it is left.
- Dates: months are written so that no two look the same in any language, and are read back as they are written.
- A range that is typed or picked has no day in it that the present limits leave out. A date, a time or a range that new
  limits leave out stays, and keeps its form from being sent.
- A part of a number taken out or typed over at once is an edit of it, as digit by digit: "1,235" without its "35" is 12.
- `onChange` of a group of options, tabs or pages comes for another one only, not for a press on the chosen one. A
  `FloatingTabBar` and a `Calendar` report that press too.
- Keys with Alt, Ctrl or ⌘ are left to the browser and the app: Alt+← on a slider goes back.
- A field that is turned off while its list is open closes it for good.
- A text that a `DatePicker`, a `DateRangePicker` or a `TimePicker` can't read keeps its form from being sent. A
  `TimePicker` submits `HH:mm`, whatever seconds it was given. A form sent while a field is being typed in has the
  text of now.
- A disabled link (`render`, `renderLink`) has no `href`; from a server it is `inert` until the page wakes.
- `GridCanvas`: nothing in a tile can be reached with Tab, but in a `liveTile`.
- A `DropArea` or a `PathField` that is off no longer leaves a dropped file to the browser, which opened it.

Used the sources from this repository before? [Every renamed prop](docs/MIGRATION.md).
