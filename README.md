# VesselUI

React components with one design and two renderers: React DOM and React Native (iOS, Android and the web). Buttons,
inputs, pickers, overlays, tables, and a paged board of tiles that people drag and resize. 23 palettes, light and dark.

[Documentation](https://polushkin-a.github.io/LazarusUI/) ·
[Demo](https://polushkin-a.github.io/LazarusUI/demo/) ·
[Changelog](CHANGELOG.md) ·
[Contributing](CONTRIBUTING.md) ·
[Security](SECURITY.md)

- **Yours to restyle.** Plain CSS in a cascade layer, no styling runtime. Change a theme, a global knob, a component's
  variable or one instance: [customization](docs/customization.md).
- **Keyboard and screen readers.** Roles, focus, arrow keys and names in every component; every page of the docs and the
  demo goes through axe in CI.
- **You ship what you use.** A bundler takes in the components, styles and icons you import, and no more.
- **Your language.** All texts of the components, the locale and right-to-left layout are in your hands.

## Install

| Package                      | For                                                   | Also needs                                                                                     |
| ---------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `@unspoken/vessel-ui`        | React DOM                                             | `react` and `react-dom` 19                                                                     |
| `@unspoken/vessel-ui-native` | React Native, Expo, react-native-web                  | `react-native-svg`; for the grid `react-native-gesture-handler`, `-reanimated` and `-worklets` |
| `@unspoken/vessel-ui-core`   | themes, icons and the grid's maths, comes with either |                                                                                                |

The first release is not on npm yet; [Getting started](docs/getting-started.md) says how to install from this repository
until then.

## Use

```tsx
import { Button, createTheme, VesselProvider } from '@unspoken/vessel-ui'

const theme = createTheme({ palette: 'palenight', scheme: 'dark' }) // or your own colour: { seed: { h: 150, c: 0.14 } }

export function App() {
  return (
    <VesselProvider theme={theme} fonts>
      <Button icon="check">Save</Button>
    </VesselProvider>
  )
}
```

In React Native the same code imports from `@unspoken/vessel-ui-native`, and the gesture grid from `@unspoken/vessel-ui-native/grid`.

## Guides

[Getting started](docs/getting-started.md) ·
[Props, texts and links](docs/props.md) ·
[Theming](docs/theming.md) ·
[Customization](docs/customization.md) ·
[The grid](docs/grid.md) ·
[React Native](docs/native.md)

The documentation site has the same guides, and for every component live examples to edit, its props and its CSS
variables.

## This repository

```
packages/core     themes, grid, icons, and the state both renderers share
packages/web      React DOM
packages/native   React Native
apps/docs         the documentation site (Vite)
apps/demo         every component in both renderers, side by side (Expo)
docs              the guides
```

```bash
npm ci
npm run docs   # the documentation site, http://localhost:8791
npm run demo   # the demo in a browser, http://localhost:8790
npm test
```

How it is built, checked and released: [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Alexander Polushkin. The icons are [Material Symbols](https://fonts.google.com/icons) by Google
(Apache 2.0), see [NOTICE](NOTICE).
