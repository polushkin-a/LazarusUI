# @vessel-ui/native

React Native components for iOS, Android and, through react-native-web, the browser: the same controls, names and themes
as [`@vessel-ui/web`](https://www.npmjs.com/package/@vessel-ui/web), and a paged drag-and-drop grid.

```bash
npm install @vessel-ui/native
npx expo install react-native-svg
```

```tsx
import { Button, ThemeProvider } from '@vessel-ui/native'

export function App() {
  return (
    <ThemeProvider palette="palenight" scheme="dark">
      <Button icon="check">Save</Button>
    </ThemeProvider>
  )
}
```

The grid, `@vessel-ui/native/grid`, also needs `react-native-gesture-handler`,
`react-native-reanimated` and `react-native-worklets`.

[Documentation](https://polushkin-a.github.io/LazarusUI/) · MIT
