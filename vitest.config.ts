import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Three suites:
// - `core` — the pure engines, held to 100%: @lazarus-ui/core (both renderers trust it for every drop, resize and
//   page decision) and the tile engine of @lazarus-ui/tiles (which layout a tile takes at a footprint).
// - `web` — the DOM controls (@lazarus-ui/web) in happy-dom with Testing Library.
// - `native` — the React Native controls and tiles (@lazarus-ui/native, @lazarus-ui/tiles, the demo's tile gallery) through react-native-web in happy-dom, with the
//   same stand-ins the PC window renders them with (packages/native/vite/*): what each layout shows, what a press sends.
//   Gestures (gesture-handler / reanimated) stay with the demo app and the device.
const mock = (f: string) => path.resolve(__dirname, 'packages/native/vite', f)
const rnw = (f: string) => path.resolve(__dirname, 'node_modules/react-native-web/dist/vendor/react-native', f)
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'core',
          environment: 'node',
          include: ['packages/*/src/**/*.test.ts', 'apps/demo/src/**/*.test.ts', 'apps/docs/src/**/*.test.ts'],
          exclude: ['**/node_modules/**', '**/dist/**'],
        },
      },
      {
        test: {
          name: 'web',
          environment: 'happy-dom',
          include: ['packages/web/src/**/*.test.tsx'],
          setupFiles: ['./packages/web/src/test-setup.ts'],
        },
      },
      {
        resolve: {
          alias: [
            { find: /^react-native$/, replacement: mock('reactNativeWebMock.js') },
            { find: 'react-native/Libraries/Utilities/codegenNativeComponent', replacement: mock('codegenStub.js') },
            {
              find: 'react-native/Libraries/vendor/emitter/EventEmitter',
              replacement: rnw('vendor/emitter/EventEmitter.js'),
            },
            { find: /^react-native-svg$/, replacement: mock('reactNativeSvgMock.js') },
            { find: /^@react-native\/assets-registry\/registry$/, replacement: mock('assetsRegistryStub.js') },
            { find: /^expo-linear-gradient$/, replacement: mock('expoLinearGradientMock.js') },
            { find: /^react-native-gesture-handler$/, replacement: mock('gestureHandlerMock.js') },
          ],
          extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.mjs', '.js', '.jsx', '.json'],
        },
        define: { __DEV__: 'true', global: 'globalThis' },
        test: {
          name: 'native',
          environment: 'happy-dom',
          include: [
            'packages/native/src/**/*.test.tsx',
            'packages/tiles/src/**/*.test.tsx',
            'apps/demo/src/**/*.test.tsx',
          ],
          // It also points styled-components' own `require('react-native')` at react-native-web.
          setupFiles: ['./packages/native/vite/testSetup.js'],
          // Through Vite, so the aliases above apply to these packages' imports too.
          server: { deps: { inline: [/react-native/, /expo/] } },
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: [
        'packages/core/src/**/*.ts',
        'packages/web/src/**/*.{ts,tsx}',
        'packages/native/src/**/*.{ts,tsx}',
        'packages/tiles/src/**/*.{ts,tsx}',
      ],
      exclude: [
        '**/*.test.{ts,tsx}',
        'packages/core/src/index.ts',
        'packages/tiles/src/index.ts',
        'packages/tiles/src/engine/index.ts',
        'packages/core/src/icons/index.ts',
        'packages/core/src/icons/paths.ts',
      ],
      reporter: ['text', 'text-summary'],
      // Coverage counts every source file of the packages, tested or not. The pure engines are held at 100%; the rest
      // are held at the level they have reached: a floor that only goes up — raise it when you add tests.
      thresholds: {
        'packages/core/src/**': { lines: 100, functions: 100, branches: 100, statements: 100 },
        'packages/tiles/src/engine/**': { lines: 100, functions: 100, branches: 100, statements: 100 },
        'packages/web/src/**': { lines: 74, functions: 67, branches: 66, statements: 72 },
        'packages/native/src/**': { lines: 82, functions: 78, branches: 81, statements: 81 },
        'packages/tiles/src/**': { lines: 93, functions: 87, branches: 92, statements: 92 },
      },
    },
  },
})
