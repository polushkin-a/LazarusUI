# Props, texts and links

One idea has one name in every component, on the web and on React Native. Know these and you can guess most props.

## Names

| Prop                                                     | What it is                                                                                               |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `value` `defaultValue` `onChange`                        | What a control holds. `onChange` gets the new value, not an event; a press on the chosen option is none  |
| `on` `defaultOn` `onChange`                              | The same for a thing that is on or off: `Toggle`, `Check`, `Switch`                                      |
| `open` `defaultOpen` `onOpenChange`                      | A popup a control opens: `Popover`, `MenuButton`, `Select`, `Combobox`, the date and time pickers        |
| `open` `onClose`                                         | A layer you open yourself: `Dialog`, `Drawer`. `onClose` asks to close it; set `open` to `false` there   |
| `page` `defaultPage` `onPageChange`, `sort` `selected` … | Any other state X: `x`, `defaultX`, `onXChange`                                                          |
| `selected` `defaultSelected` `onSelectedChange`          | The same for one of many that can be marked: `Chip`                                                      |
| `options`                                                | The choices of a control that has a value: `{ value, label, … }`                                         |
| `items`                                                  | Things that are shown or done, with no value: the entries of a `Menu`, the parts of an `Accordion`       |
| `label`                                                  | The visible name of a control, and of an option                                                          |
| `aria-label`                                             | A name for screen readers only                                                                           |
| `title`                                                  | The heading of a card, a dialog, a row, an alert. On an icon button: its tooltip and its name            |
| `helper` `error`                                         | The hint under a control, and the message that takes its place                                           |
| `required` `disabled` `readOnly`                         | Has to be filled; can't be used; can be read and copied, but not changed                                 |
| `onChangeEnd`                                            | The value a drag or a key press ended on: the time to save it (`Slider`, `RangeSlider`, `Fader` …)       |
| `format`                                                 | Turns the value into its text                                                                            |
| `tone`                                                   | What it means: `ok`, `warn`, `crit`, `info` …                                                            |
| `color`                                                  | A colour: a theme role (`tertiary`) or, on the web, any CSS colour. `textColor` is the text on top of it |
| `size`                                                   | A step (`small`, `medium`, `large`), or pixels where a component has no steps                            |
| `icon` `iconEnd` `iconSize`                              | See [Icons](#icons)                                                                                      |
| `labels`                                                 | The words the component writes itself, see [Texts and language](#texts-and-language)                     |

## A label, a hint and an error

Every control that holds a value takes `label`, `helper` and `error`, and draws them as a text field does. The label
names the control, the hint and the error describe it for a screen reader:

```tsx
<RadioGroup label="Delivery" required options={options} error={tried && !choice ? 'Pick one' : undefined} />
<Slider label="Volume" helper="Applies to this device" onChange={setVolume} onChangeEnd={save} />
```

A `Slider`, a `Toggle` and a `Check` have their label beside or over them already; the hint and the error go under it.
Without a visible label, name the control with `aria-label`. A control of your own gets the same frame from `FieldFrame`
(web).

## Opening a dialog

`Dialog` stays in the tree and opens with `open`. It says nothing about deleting unless you do:

```tsx
;<Dialog
  open={open}
  onClose={() => setOpen(false)}
  onConfirm={remove}
  icon="delete"
  tone="crit"
  title="Delete this file?"
  text="You can't undo this."
  confirmLabel="Delete"
/>
```

## Texts and language

The words components write themselves (“Close”, “No matches”, “Next page”) are in English. Give your own once, to the
provider, with the language for dates, numbers and sorting:

```tsx
<VesselProvider
  theme={theme}
  locale="de-DE"
  labels={{
    dialog: { cancel: 'Abbrechen' },
    toast: { close: 'Schließen' },
    pagination: { page: (n) => `Seite ${n}` },
  }}
>
```

- `LABELS`, exported by every package, holds all of them by component. The type `AppLabels` is that of your set: leave
  out what you don't use, and it stays English.
- A text with a number or a name in it is a function. Pages, rows and columns count from 1.
- The `labels` prop of one component wins over the provider: `<Drawer labels={{ close: 'Hide filters' }}>`.
- A provider inside another adds to it. `ConfigProvider` takes `labels` and `locale` alone, without a theme: for a part of
  the page in another language, or around an app that sets its theme with `useThemeVars`.
- **Give `locale` when a server draws the page.** The server can't know the language of the browser. Without `locale` the
  first render is in English (`en-US`), so that the two match, and turns to the browser's language right after: dates and
  numbers change before the reader's eyes.
- In Next.js, give functions in a client component.

## Icons

An `icon` prop takes any of these:

```tsx
<Button icon="check" />                      // a name, once it is registered
<Button icon={iconCheck} />                  // one of the package's icons, or any 24×24 SVG path
<Button icon={<Lightning weight="fill" />} /> // your own element, from any icon library
```

An element is centred in a box of the icon's size and takes the text's colour through `currentColor`. An `<svg>` or `<img>`
fills the box. React Native has no `currentColor`: there `icon` also takes a function,
`icon={({ size, color }) => <Lightning size={size} color={color} />}`.

## Links

A component that acts on a press can be a link of your router (web). Give the link in `render`; the component gives it its look, content and
state:

```tsx
import { Link as RouterLink } from 'react-router'

<Button render={<RouterLink to="/new" />} icon="add">New file</Button>
<Card render={<RouterLink to="/reports/7" />} title="Weekly report" />
<Link render={<RouterLink to="/help" />}>Help</Link>
```

- `render` is on `Button`, `IconButton`, `Fab`, `Card`, `ListRow`, `Link` and the entries of a `Menu`. `Card`, `ListRow` and
  `Link` take a plain `href` too.
- Lists of links take a function: `<Pagination renderLink={(page) => <RouterLink to={'?page=' + (page + 1)} />} />`,
  `<Breadcrumbs renderLink={(i) => <RouterLink to={paths[i]} />} />`.
- Classes, styles, refs and handlers of both elements hold. Your handler runs first.
- A disabled one can't be followed or focused, has no `href`, and says it is disabled. In a server's HTML a link of your
  router's still has its address, which the library can't know there; it is `inert` until the page wakes. For both your
  link has to pass on the props it doesn't know.
- On React Native use `onClick` and your navigator.

## What is public

Import from the package itself: `@unspoken/vessel-ui`, `@unspoken/vessel-ui-native`, `@unspoken/vessel-ui-native/grid`, `@unspoken/vessel-ui-core`. The other
entries are `@unspoken/vessel-ui/all-icons` and `@unspoken/vessel-ui-core/icons`. A bundler takes in only what you use. Names that these
don't export, `@unspoken/vessel-ui-core/internal`, `@unspoken/vessel-ui-core/react` and CSS variables that start with `--_` can change in any release.
