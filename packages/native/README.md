# @unspoken/vessel-ui-native

React Native components for iOS, Android and, through react-native-web, the browser: the same controls, names and themes
as [`@unspoken/vessel-ui`](https://www.npmjs.com/package/@unspoken/vessel-ui), and a paged drag-and-drop grid.

```bash
npm install @unspoken/vessel-ui-native
npx expo install react-native-svg
```

```tsx
import { Button, VesselProvider } from '@unspoken/vessel-ui-native'

export function App() {
  return (
    <VesselProvider palette="palenight" scheme="dark">
      <Button icon="check">Save</Button>
    </VesselProvider>
  )
}
```

The grid, `@unspoken/vessel-ui-native/grid`, also needs `react-native-gesture-handler`,
`react-native-reanimated` and `react-native-worklets`.

[Documentation](https://polushkin-a.github.io/LazarusUI/) · MIT
