import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Three suites:
// - `core` — the pure engine (@lazarus-ui/core), held to 100%: both renderers trust it for every drop, resize and
//   page decision.
// - `web` — the DOM controls (@lazarus-ui/web) in happy-dom with Testing Library, held to 80% on the files tested.
// - `native` — the React Native tiles and controls (@lazarus-ui/native) through react-native-web in happy-dom, with the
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
          include: ['packages/*/src/**/*.test.ts', 'apps/demo/src/**/*.test.ts'],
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
            { find: /^expo-blur$/, replacement: mock('expoBlurMock.js') },
          ],
          extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.mjs', '.js', '.jsx', '.json'],
        },
        define: { __DEV__: 'true', global: 'globalThis' },
        test: {
          name: 'native',
          environment: 'happy-dom',
          include: ['packages/native/src/**/*.test.tsx'],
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
        'packages/web/src/system.ts',
        'packages/web/src/components/layout.tsx',
        'packages/web/src/components/select.tsx',
        'packages/web/src/components/stepper.tsx',
        'packages/web/src/components/textfield.tsx',
        'packages/web/src/components/search.tsx',
        'packages/web/src/components/secret.tsx',
        'packages/web/src/components/field.tsx',
        'packages/web/src/components/toggle.tsx',
      ],
      exclude: [
        '**/*.test.{ts,tsx}',
        'packages/core/src/index.ts',
        'packages/core/src/icons/index.ts',
        'packages/core/src/icons/paths.ts',
      ],
      reporter: ['text', 'text-summary'],
      thresholds: {
        'packages/core/src/**': { lines: 100, functions: 100, branches: 100, statements: 100 },
        'packages/web/src/**': { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  },
})
