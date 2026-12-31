# Customization

Every visual decision in VesselUI can be changed, at the level you need — from one knob for the whole app down to a
single instance. The four layers, from global to local (each one wins over the one above it):

| Layer               | What it changes                             | How                                                                                         |
| ------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1. Theme            | Colours                                     | `createTheme`, `ThemeScope`, `useThemeVars` → `--vsl-primary`, `--vsl-s2`, …                |
| 2. Global knobs     | All sizes, all text, all corners, the fonts | `--vsl-scale`, `--vsl-font-scale`, `--vsl-radius-scale`, `--vsl-font-ui`, `--vsl-font-mono` |
| 3. Component tokens | One dimension of one component type         | `--vsl-button-height`, `--vsl-field-radius`, …                                              |
| 4. Props            | One instance                                | `size`, `color`, `width`, `flex`, `className`, `style`, …                                   |

## Sizes and units

Every size prop takes **a number (pixels) or any CSS string** — so every unit works:

```tsx
<Button width={200} />              // 200px
<Button width="100%" />             // percent
<Button width="12rem" />            // rem / em
<Button width="50vw" />             // viewport
<Button width="fit-content" />      // intrinsic
<Button width="min(100%, 320px)" /> // functions
<Button height="auto" />            // auto
```

## Layout props: width, height and flex

All components accept the same layout props on their root element:

| Prop                                          | CSS                                         |
| --------------------------------------------- | ------------------------------------------- |
| `width` `height`                              | `width` `height`                            |
| `minWidth` `maxWidth` `minHeight` `maxHeight` | the same                                    |
| `flex`                                        | `flex` shorthand (`1`, `'1 1 0'`, `'none'`) |
| `grow`                                        | `flex-grow` (`true` = 1)                    |
| `shrink`                                      | `flex-shrink` (`false` = 0)                 |
| `basis`                                       | `flex-basis`                                |
| `alignSelf` `justifySelf` `order`             | the same                                    |
| `margin`                                      | `margin` (number or any CSS value)          |

```tsx
<Row gap={12}>
  <TextField flex={1} placeholder="Search" />
  <Button shrink={false}>Go</Button>
</Row>

<Stack gap={16} maxWidth={480} margin="0 auto">
  <Select width="100%" … />
</Stack>
```

For layouts of your own, use the primitives — **View**, **Stack**, **Row**, **Grid** — instead of writing CSS. Here a `Grid` that fits as many columns
of 180 px as there is room for:

```tsx
;<Grid minColumnWidth={180} gap={12}>
  <Stack gap={4} padding={16} bg="s1" radius={18}>
    <Text variant="overline" color="muted">
      Team
    </Text>
    <Text variant="metricNum">62°</Text>
  </Stack>
</Grid>
```

## The global knobs

Three numbers resize the whole library — or any part of it, because CSS variables cascade:

| Variable             | Default    | Effect                                                                                      |
| -------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| `--vsl-scale`        | `1`        | Every size: heights, paddings, gaps, icons, text. `0.875` = compact, `1.125` = comfortable. |
| `--vsl-font-scale`   | `1`        | Text only.                                                                                  |
| `--vsl-radius-scale` | `1`        | Corners only. `0` = square, `0.5` = subtle.                                                 |
| `--vsl-font-ui`      | Onest      | The UI face.                                                                                |
| `--vsl-font-mono`    | Geist Mono | Numbers, codes, read-outs.                                                                  |

As props on `VesselProvider` / `ThemeScope`:

```tsx
<VesselProvider theme={theme} scale={0.9} fontScale={1.05} radiusScale={0.5} fontFamily="Inter, sans-serif">
```

The knobs reach every component. Three things keep their size: hairlines and focus rings, circles (a radio, an avatar, a
status dot), and the tile grid, which is as big as its `cell`.

Or in plain CSS — for example, a compact sidebar:

```css
.sidebar {
  --vsl-scale: 0.85;
}
```

## Component tokens

Each component reads a handful of `--vsl-*` variables for the dimensions that matter (height, radius, padding, font
size, its colours). Unset, they fall back to the designed value × the global knobs. Set them anywhere:

```tsx
// One instance
;<Button style={{ '--vsl-button-height': '56px', '--vsl-button-radius': '12px' }}>Tall</Button>
```

```css
/* Every button in the app */
:root {
  --vsl-button-height: 44px;
  --vsl-button-font-weight: 600;
}

/* Every field inside a form */
.checkout {
  --vsl-field-height: 52px;
  --vsl-field-bg: transparent;
  --vsl-field-ring: var(--vsl-tertiary);
}
```

Each component page lists its tokens. Families shared by several components:

| Family                                                                           | Components                                                                           |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `--vsl-field-*` (height, radius, padding-x, font-size, bg, bg-hover, edge, ring) | TextField, TextArea, SecretField, SearchBar, Select, Stepper, FieldText              |
| `--vsl-label-font-size`, `--vsl-helper-font-size`                                | every field's label and helper                                                       |
| `--vsl-menu-*`, `--vsl-option-*`                                                 | Select's sheet, Menu                                                                 |
| `--vsl-tile-radius` (24)                                                         | a grid tile's rings, ghosts and guides: set it to the corner of the tiles you draw   |
| `--vsl-z-popover`, `--vsl-z-tooltip`, `--vsl-z-dialog`, `--vsl-z-toast`          | stacking order                                                                       |
| `--vsl-focus-ring`                                                               | the outline of whatever has the keyboard focus: `2px solid var(--vsl-primary)`       |
| `--vsl-fx`, `--vsl-sp-fast`, `--vsl-sp-def`                                      | the easings: of colours and fades, of small moves, of larger ones                    |
| `--vsl-hint-font-size` (11.5), `--vsl-overline-font-size` (11)                   | the small second line of an option, a chip or a tooltip; a group's heading in a list |
| `--vsl-option-radius` (12), `--vsl-thumb-radius` (6)                             | a row of a menu or a list; the picture in it                                         |
| `--vsl-divider`, `--vsl-icon-size` (24)                                          | the line between things (`Divider`, `Stack`); an `Icon` with no `size`               |

## Text and typography

- Global: `--vsl-font-ui`, `--vsl-font-mono`, `--vsl-font-scale`.
- Per component: the `--vsl-<component>-font-size` tokens, or a `fontSize` prop where it exists (`Button`).
- In your layouts: `Text` with a `variant` and overrides for `size`, `weight`, `color`, `mono`, `align`, `tracking`,
  `lineHeight`, `truncate`. Numbers: `displayNum`, `metricNum`, `barNum`, `microNum`. UI text: `display`, `headline`,
  `title`, `subtitle`, `body`, `label`, `tileLabel`, `button`, `caption`, `overline`. And `code`:

```tsx
<Text variant="title" size="clamp(1.5rem, 4vw, 3rem)" color="primary">Fluid headline</Text>
<Text variant="caption" color="muted" truncate>One line with an ellipsis</Text>
```

## Colours on one instance

Most components take colour props that accept a theme role or any CSS colour:

```tsx
<Button color="ok">Ok</Button>
<Button variant="outlined" color="#e11d48">Hex</Button>
<Badge color="#1e293b" textColor="#7dd3fc">Custom</Badge>
<Slider color="var(--vsl-tertiary)" />
<Progress color="oklch(75% 0.15 150)" />
```

## Class names, style and ref

- **`className`** and **`style`** are merged onto the root element.
- Every part has a **stable BEM class** — `vsl-button`, `vsl-text-field__input`, `vsl-select__sheet`, … — and states and
  variants are **data attributes**: `[data-variant='outlined']`, `[data-selected]`, `[data-tone='crit']`,
  `[data-disabled]`. Each component's source lists its parts and tokens at the top.
- The library's CSS sits in **`@layer vessel`**, so any rule of yours outside a layer wins without `!important` or
  extra specificity.
- **`ref`** reaches the root DOM element (React 19: a plain prop, no `forwardRef`).
- **Every native attribute** (`id`, `data-*`, `aria-*`, `onKeyDown`, `tabIndex`, …) goes to the root.
- Fields have **`inputProps`** / **`inputRef`** for the `<input>` itself.

```tsx
<Button className="hero-cta" data-testid="cta" ref={buttonRef} aria-describedby="cta-hint" />
<TextField inputRef={inputRef} inputProps={{ autoComplete: 'one-time-code', inputMode: 'numeric' }} />
```

```css
.vsl-button:focus-visible {
  outline: 3px solid hotpink;
}
.vsl-select__sheet {
  backdrop-filter: blur(12px);
}
.vsl-toast[data-tone="crit"] {
  border-inline-start: 4px solid var(--vsl-crit);
}
```

## Controlled or uncontrolled

Every control with a value works both ways: pass `value` and `onChange` to control it, or only `defaultValue` (or nothing) and it keeps
its own state. For `Toggle` and `Check` they are `on` and `defaultOn`, for `Chip`
`selected` and `defaultSelected`, for `PageStrip`, `PageDots` and `GridCanvas` `page` and `defaultPage`, for
`ShortcutRecorder` `combo` and `defaultCombo`. `PathField` only shows its `value`: your picker changes it.

## In a form

Every control that takes a `name` submits its value with the `<form>` around it. A reset (`<button type="reset">`,
`form.reset()`) puts the uncontrolled ones back to their `defaultValue`, without an `onChange`; a value you control is
yours to reset. A `required` `Check` stops the form until it is on, with the browser's own message.

A form sent from the keyboard (`form.requestSubmit()`) has what is typed at that moment, also in a field that is still
being filled in. `onChange` comes when the text is read, on Enter or when the field is left: read a form's `FormData`
rather than your state if you send it by a key of your own.

A text that `DatePicker`, `DateRangePicker` or `TimePicker` can't read ("31.02."), or a value that the present `min`,
`max` and the like leave out, stops the form, required or not, with the message the field shows. A `required` field needs
a value. Spaces or a word that is no option or number do not count. A required `Combobox` or `NumberField` keeps
unrecognised text on Enter or blur and shows an error, so you can correct it. Escape brings the previous value back.

`<fieldset disabled>` turns off every control in it, the ones the browser knows nothing about too: sliders, `TreeSelect`,
`Stepper`. A list or a calendar that is open then closes (`onOpenChange(false)`), and stays closed once the field is on
again.

## On a phone

- On an iPhone and an iPad the text of a field is at least 16px: Safari zooms the page into a smaller one and stays there.
- A swipe that starts on a slider and goes up or down scrolls the page. The slider moves once the finger goes sideways,
  or on a tap.
- Tabs and `Segmented` that don't fit scroll sideways.

## Shadow DOM

The floating layers (`Select`, `Tooltip`, `Dialog`, toasts …) are made for an ordinary page. In a shadow root they are
not tested, and the CSS has to be loaded into the root by you.

## Texts and language

Every word a component writes itself is in `labels`, on the provider for the whole app or on one component: see
[Props, texts and links](props.md). On the tile grid they are also what the keyboard control announces:

```tsx
<GridCanvas labels={{ remove: 'Убрать', locked: 'Закреплено', noRoom: 'Нет места', noRoomHere: 'Здесь нет места.' }} … />
```

Text fields leave Enter to an input method while it is composing (Japanese, Chinese, Korean): confirming a
conversion never submits a `SearchBar`, picks a `Select` option or commits a `Stepper` value.
