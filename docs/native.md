# React Native

`@lazarus-ui/native` draws the same design with React Native views: iOS, Android and, through react-native-web, the
browser. Colours, geometry and every grid decision come from `@lazarus-ui/core`, as for the DOM package.

## Set up

Add the packages as in [Getting started](#/docs/getting-started): Metro compiles the TypeScript sources. Then install
the peers with `npx expo install` (or your package manager in a bare app):

| Package                                                   | Needed for                               |
| --------------------------------------------------------- | ---------------------------------------- |
| `react-native-svg`, `expo-linear-gradient`                | icons, progress and the hue slider       |
| `react-native-gesture-handler`, `react-native-reanimated` | only the grid, `@lazarus-ui/native/grid` |
| `react-native-web`                                        | only the web build                       |

The controls draw text in **Onest** and **Geist Mono**. Load them under the family names in core's `FONT`, for example
with `expo-font`; a family that is not loaded falls back to the system font.

## Theme

Wrap the app in `ThemeProvider`. Every control reads the nearest one; a single control takes another theme through `t`.

```tsx
import { Button, ThemeProvider } from '@lazarus-ui/native'

export function App() {
  return (
    <ThemeProvider palette="palenight" scheme="dark">
      <Button icon="check" onClick={save}>
        Save
      </Button>
    </ThemeProvider>
  )
}
```

`theme={createTheme({ … })}` passes a theme of your own instead of `palette` and `scheme`. In your own components,
`useT()` returns the current theme with its colours as plain strings: `t.bg`, `t.primary`, `t.onVar`.

On react-native-web call `injectWebStyles()` once at startup: it adds the few CSS animations and the web fonts.

## What differs from the web

The controls keep the names, props and defaults of the DOM ones, so the component pages describe both. Each page lists
the props the React Native twin takes. The differences:

- **Controlled.** Pass the value and handle `onChange`. `TreeSelect` also runs on its own from `defaultValue`.
- **No `className`, `style` or layout props.** Put a control in a `View` to size and place it.
- **`FieldText`** reports through `onChangeText`.
- **`Tooltip`** shows on a long press, and on hover in the browser.
- **`Dialog`** without `inline` is a `Modal`.
- **`PathField` and `DropArea`** open your own picker from `onBrowse` / `onClick`: there is no file drag and drop.

## The grid

`GridView` is the touch twin of the web `GridCanvas`: pages you swipe, tiles you hold to drag. See
[GridView](#/components/grid-view) for a full example, its props and how it works with a screen reader.

## Accessibility

- Controls carry their role, name and state for TalkBack and VoiceOver. A control with no visible text needs a name:
  `title` on `IconButton` and `Fab`, `label` on `Progress` and `Loader`.
- With the system's "reduce motion" setting on, loops (loaders, progress, skeletons, the edit wiggle) stand still.
  `useReducedMotion` reads the same setting for your own animations.
- Every text a control writes itself is a prop with an English default, mostly in `labels`.
