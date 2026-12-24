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

For layouts of your own, use the primitives — **View**, **Stack**, **Row**, **Grid** — instead of writing CSS:

```tsx
;<Grid minColumnWidth={180} gap={12}>
  {' '}
  {/* responsive auto-fill grid */}
  <Stack gap={4} padding={16} bg="s1" radius={18}>
    <Text variant="overline" tone="muted">
      CPU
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

Or in plain CSS — for example, a compact sidebar:

```css
.sidebar {
  --vsl-scale: 0.85;
}
```

## Component tokens

Each component reads a handful of `--vsl-*` variables for the dimensions that matter (height, radius, padding, font
size, its colours). Unset, they fall back to the canon value × the global knobs. Set them anywhere:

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

| Family                                                                     | Components                                                              |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `--vsl-field-*` (height, radius, padding-x, font-size, bg, bg-hover, ring) | TextField, TextArea, SecretField, SearchBar, Select, Stepper, FieldText |
| `--vsl-label-font-size`, `--vsl-helper-font-size`                          | every field's label and helper                                          |
| `--vsl-menu-*`, `--vsl-option-*`                                           | Select's sheet, Menu                                                    |
| `--vsl-z-popover`, `--vsl-z-tooltip`, `--vsl-z-dialog`, `--vsl-z-toast`    | stacking order                                                          |

## Text and typography

- Global: `--vsl-font-ui`, `--vsl-font-mono`, `--vsl-font-scale`.
- Per component: the `--vsl-<component>-font-size` tokens, or a `fontSize` prop where it exists (`Button`).
- In your layouts: `Text` with a `variant` and overrides for `size`, `weight`, `tone`, `mono`, `align`, `tracking`,
  `lineHeight`, `truncate`. Numbers: `displayNum`, `metricNum`, `barNum`, `microNum`. UI text: `display`, `headline`,
  `title`, `subtitle`, `body`, `label`, `tileLabel`, `button`, `caption`, `overline`. And `code`:

```tsx
<Text variant="title" size="clamp(1.5rem, 4vw, 3rem)" tone="primary">Fluid headline</Text>
<Text variant="caption" tone="muted" truncate>One line with an ellipsis</Text>
```

## Colours on one instance

Most components take colour props that accept a theme role or any CSS colour:

```tsx
<Button color="ok">Ok</Button>
<Button variant="outlined" color="#e11d48">Hex</Button>
<Badge bg="#1e293b" color="#7dd3fc">Custom</Badge>
<Slider tone="var(--vsl-tertiary)" />
<Progress color="oklch(75% 0.15 150)" />
```

## Class names, style and ref

- **`className`** and **`style`** are merged onto the root element.
- Every part has a **stable BEM class** — `vsl-button`, `vsl-text-field__input`, `vsl-select__sheet`, … — and states and
  variants are **data attributes**: `[data-variant='outlined']`, `[data-selected]`, `[data-level='crit']`,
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
.vsl-toast[data-level="crit"] {
  border-inline-start: 4px solid var(--vsl-crit);
}
```

## Controlled or uncontrolled

Inputs work both ways — pass `value` + `onChange` to control them, or only `defaultValue` (or nothing) and they keep
their own state: `TextField`, `TextArea`, `SearchBar`, `Select`, `Stepper`, `Slider`, `VolumeFader`, `Toggle`
(`on` / `defaultOn`), `Segmented`, `Tabs`, `ScrollableTabs`, `ConnectedGroup`, `RadioGroup`.

## In a form

Every control with a `name` submits its value with the `<form>` around it. A reset (`<button type="reset">`,
`form.reset()`) puts the uncontrolled ones back to their `defaultValue`, without an `onChange`; a value you control is
yours to reset. A `required` `Check` stops the form until it is on, with the browser's own message.

## Texts and i18n

User-facing words that a component writes itself are props: `labels` on `Select`, `SecretField`, `Stepper`,
`MultiSelect`, `Breadcrumbs`, `TreeSelect`, `DropArea`, `PathField`; `closeLabel` on `Toast`; `uploadLabel` on
`IconGrid`; `clearLabel` on `SearchBar`; `cancelLabel` / `confirmLabel` on `Dialog`.

The tile grid has two sets: `keyboardLabels` (what the keyboard control announces) and `labels` (the tile chrome —
✕, padlock, ↻, the resize arrows — and the drag ghost's "No room"):

```tsx
<GridCanvas
  keyboardLabels={{ noRoom: 'Здесь нет места.' }}
  labels={{ remove: 'Убрать', locked: 'Закреплено', rotate: 'Повернуть', grow: 'Больше', shrink: 'Меньше', noRoom: 'Нет места' }}
  …
/>
```

The React Native `GridView` takes the same `labels` (`remove`, `rotate`, `noRoom`, `notSupported(size)`), and its
`TreeSelect` takes `warn`, `selectAll` and `count(ticked, total)`.

Text fields leave Enter to an input method while it is composing (Japanese, Chinese, Korean): confirming a
conversion never submits a `SearchBar`, picks a `Select` option or commits a `Stepper` value.
