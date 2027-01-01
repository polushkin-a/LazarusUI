# React Native

`@unspoken/vessel-ui-native` draws the same design with React Native views: iOS, Android and, through react-native-web, the
browser. Colours, geometry and every grid decision come from `@unspoken/vessel-ui-core`, as for the DOM package.

## Set up

Install `@unspoken/vessel-ui-native` ([Getting started](getting-started.md)), then the peers with `npx expo install` (or your
package manager in a bare app):

| Package                                                                            | Needed for                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------------ |
| `react-native-svg`                                                                 | icons, progress and the hue slider               |
| `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets` | only the grid, `@unspoken/vessel-ui-native/grid` |
| `react-native-web`                                                                 | only the web build                               |

The controls draw text in **Onest** (400–800) and **Geist Mono** (400–700). On a device each weight is a font of its
own: load all nine under the family names in core's `FONT`, for example with `useFonts` and `@expo-google-fonts/onest`
and `@expo-google-fonts/geist-mono`. A family that is not loaded falls back to the system font.

```tsx
const [ready] = useFonts({
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  Onest_800ExtraBold,
  GeistMono_400Regular,
  GeistMono_500Medium,
  GeistMono_600SemiBold,
  GeistMono_700Bold,
})
```

For text of your own, spread a role of the type scale: `<Text style={{ ...TYPE.title, color: t.on }}>`.

## Theme

Wrap the app in `VesselProvider`. Every control reads the nearest one; a single control takes another theme through `t`.

```tsx
import { Button, VesselProvider } from '@unspoken/vessel-ui-native'

export function App() {
  return (
    <VesselProvider palette="palenight" scheme="dark">
      <Button icon="check" onClick={save}>
        Save
      </Button>
    </VesselProvider>
  )
}
```

`theme={createTheme({ … })}` passes a theme of your own instead of `palette` and `scheme`. `labels` and `locale` are
your app's words and language, see [Props, texts and links](props.md). In your own components,
`useT()` returns the current theme with its colours as plain strings: `t.bg`, `t.primary`, `t.onVar`.

### Sizes, corners and fonts of your own

`scale` and `fontScale` on the `VesselProvider` are the web's `--vsl-scale` and `--vsl-font-scale`: `scale` multiplies every
size of the controls (`0.875` is compact, `1.125` roomy), `fontScale` their text only. The text also follows the font size
set on the phone, and buttons, tabs and badges grow with it. The grid is as big as its `cell`, so neither changes it, nor
the widths you give yourself (`width`, a table's columns).

`radiusScale` on the `VesselProvider` multiplies the corners of every control and of the grid, as `--vsl-radius-scale`
does on the web: `0` is square, `0.5` subtle. A corner you set yourself (`style={{ borderRadius: 6 }}`) stays as it is.

```tsx
<VesselProvider palette="palenight" scheme="dark" scale={1.1} fontScale={1.05} radiusScale={0.5}>
```

To draw the controls in another font, load it under the names above. On a device:

```tsx
useFonts({ Onest_400Regular: Inter_400Regular, Onest_600SemiBold: Inter_600SemiBold /* …the rest */ })
```

### The notch and the home indicator

React Native does not tell a component where they are, so give the `VesselProvider` around the app the `insets` of the
screen. `Drawer`, `Dialog`, `Popover`, `MenuButton`, `ContextMenu` and `ToastRegion` then keep their content clear of them. With
`react-native-safe-area-context`:

```tsx
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'

function Themed({ children }) {
  return (
    <VesselProvider palette="palenight" scheme="dark" insets={useSafeAreaInsets()}>
      {children}
    </VesselProvider>
  )
}

export const App = () => (
  <SafeAreaProvider>
    <Themed>{/* your screens */}</Themed>
  </SafeAreaProvider>
)
```

A `VesselProvider` further down needs no `insets`: it passes on those above it. Your own screens keep clear of the
edges by themselves, as before.

On react-native-web call `injectWebStyles()` once at startup: it adds the few CSS animations, and loads Onest and
Geist Mono from Google Fonts. To serve the fonts yourself, or send nothing to Google, call
`injectWebStyles(undefined, { fonts: false })`.

Expo sets up react-native-web by itself. With Vite, point `react-native`, `react-native-svg`,
`react-native-gesture-handler` and the two internal modules they import to the stand-ins in `@unspoken/vessel-ui-native/vite/*`:
the `native` project of this repository's `vitest.config.ts` lists the aliases.

## What differs from the web

The controls keep the names, props and defaults of the DOM ones, so the component pages describe both. Each page lists
the props the React Native twin takes. The differences:

- **`style` and layout props, no `className` or CSS tokens.** See [Style and size](#style-and-size) below.
- **`Combobox`** opens its list under the field, in the flow, as `Select` does. A long list scrolls on its own in both.
  Inside a `ScrollView` of yours, give
  that one `keyboardShouldPersistTaps="handled"`, or the first tap on an option only hides the keyboard.
- **`Table`** gives the columns without a `width` equal shares, and scrolls sideways when they would get narrower than
  their `minWidth` (96). Of more than 100 rows with `maxHeight` it draws those in sight, as on the web; without
  `maxHeight` all of them: give a long list one, or a `pageSize`.
- **`FieldText`** reports through `onChangeText`.
- **`Tooltip`** shows on a long press, and on hover in the browser.
- **`Dialog`** without `inline` is a `Modal`.
- **`Link`** opens its `href` with the system on a phone. Inside a `<Text>` it takes that text's font; on its own, give
  it a `size`.
- **`ToastRegion`** is drawn where you put it: last in the app's root view. Its `inset` counts from the `insets`
  of the `VesselProvider`. While a `Dialog` or a `Drawer` is open the toasts stand in it. A `Popover`, a `MenuButton`, a `ContextMenu` and a
  modal of your own lie over them.
- **`Menu`** opens a submenu in its own place, with a row over it that leads back: a phone has no room for two.
- **`ContextMenu`** opens on a long press, which presses no button, card or row of this library in it. A `Pressable` of
  your own needs an `onLongPress` for that; an empty one will do.
- **`Drawer`** can be dragged back to the edge by its head.
- **`Alert`** has the name of React Native's own `Alert`, which opens a system dialog: rename one where you import both.
- **No `render`.** To open another screen, handle `onClick`.
- **No colour or font props on `Button`, `IconButton` and `Note`**, and no `grow` for the members of a `ConnectedGroup`
  (there it is the layout prop): use `style`, or a `theme` of your own.
- **No `name` and no `required` on `Toggle`**: there is no form to submit.
- **`ShortcutRecorder`** records only in the browser: a phone has no keyboard to read, so there it shows a combination and
  clears it.
- **`PageStrip`** reorders its cards by a drag and by the screen reader's actions; there is no Alt with the arrows.
- **`PathField` and `DropArea`** open your own picker from `onBrowse` / `onClick`: there is no file drag and drop.

## Style and size

Every control takes `style` on its root view, over its own look, and the layout props of the DOM ones: `width`,
`height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`, `flex`, `grow`, `shrink`, `basis`, `alignSelf` and `margin`.
Numbers are points; `'100%'` and `'auto'` work where React Native takes them.

`Switch` keeps its 52×32 track: sizes place it, and the rest of `style` paints the track. A numeric `height` on `Select`
sizes the field, so its open list still has room below.

```tsx
;<View style={{ flexDirection: 'row', gap: 12 }}>
  <TextField flex={1} value={query} onChange={setQuery} />
  <Button height={44} style={{ borderRadius: 12 }} onClick={search}>
    Go
  </Button>
</View>
```

In a component of your own, spread the rest of the props into `boxStyle` to take the same ones:

```tsx
function Panel({ children, ...box }: { children: ReactNode } & StyleProps) {
  return <View style={[{ padding: 16 }, boxStyle(box)]}>{children}</View>
}
```

## Refs, tests and the text input

Every control passes `ref`, `testID` and `id` to its root view. For `Dialog`, `Drawer`, `Popover` and `MenuButton` that
is the panel they open.

Text fields take `inputProps`, everything else for the `TextInput` inside (`keyboardType`, `autoComplete`,
`onSubmitEditing`, …), and `inputRef` to focus it; for `TextArea` they are `textareaProps` and `textareaRef`. Your
handlers run besides the field's own. `FieldText` is a bare `TextInput`: its `ref` is the input.

```tsx
;<TextField
  label="E-mail"
  value={email}
  onChange={setEmail}
  testID="email"
  inputRef={emailRef}
  inputProps={{ keyboardType: 'email-address', autoComplete: 'email', onSubmitEditing: next }}
/>
```

## The grid

`GridView` is the touch twin of the web `GridCanvas`: pages you swipe, tiles you hold to drag. See
[GridView](https://polushkin-a.github.io/LazarusUI/#/components/grid-view) for a full example, its props and how it works with a screen reader.

Collision rules, speed and the engine are in [The grid](grid.md).

## Accessibility

- Controls carry their role, name and state for TalkBack and VoiceOver. A control with no visible text needs a name:
  `title` on `IconButton` and `Fab`, `aria-label` on `Progress`, `Loader` and a field without a `label`.
- Presses, switches, drawers, toasts and most loops run on the UI thread, and stay smooth while the app is busy. What
  changes a size can't: an `Accordion` that opens, the growing members of `ConnectedGroup` and `FloatingTabBar`; nor can
  the outline of `Loader` and the ring of an alerting tile.
- With the system's "reduce motion" setting on, loops (loaders, progress, skeletons, the edit wiggle) stand still.
  `useReducedMotion` reads the same setting for your own animations.
- Every text a control writes itself is a prop with an English default, mostly in `labels`.
