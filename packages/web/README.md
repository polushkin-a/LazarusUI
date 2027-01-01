# @unspoken/vessel-ui

React components for the DOM: buttons, inputs, pickers, overlays, tables, and a paged drag-and-drop grid. 23 palettes,
light and dark. Plain CSS that you can override, no styling runtime.

```bash
npm install @unspoken/vessel-ui
```

```tsx
import { Button, createTheme, VesselProvider } from '@unspoken/vessel-ui'

const theme = createTheme({ palette: 'palenight', scheme: 'dark' })

export function App() {
  return (
    <VesselProvider theme={theme} fonts>
      <Button icon="check">Save</Button>
    </VesselProvider>
  )
}
```

React 19 and a bundler that takes CSS imports (Vite, Next.js, webpack with `css-loader`, Parcel).

[Documentation with live examples](https://polushkin-a.github.io/LazarusUI/) · MIT
