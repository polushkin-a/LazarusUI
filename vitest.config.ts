import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Three suites:
// - `core` — the pure engine, held to 100%: @unspoken/vessel-ui-core (both renderers trust it for every drop, resize and
//   page decision).
// - `web` — the DOM controls (@unspoken/vessel-ui), and the hooks core shares with native, in happy-dom with Testing Library.
// - `native` — the React Native controls and grid (@unspoken/vessel-ui-native, the demo) through react-native-web in happy-dom,
//   with the same stand-ins the web build renders them with (packages/native/vite/*).
//   Gestures (gesture-handler / reanimated) are played through their handlers; how they feel stays with a device.
// What only a browser can tell of the web controls (touch, scroll, the top layer) is in scripts/visual/gestures.mjs.
// The largest scenarios (every day of a calendar pressed and typed at) take two seconds here, and the default five are
// not enough for them on a slow CI machine. One that hangs still fails.
const testTimeout = 20_000
const mock = (f: string) => path.resolve(__dirname, 'packages/native/vite', f)
const rnw = (f: string) => path.resolve(__dirname, 'node_modules/react-native-web/dist/vendor/react-native', f)
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'core',
          testTimeout,
          environment: 'node',
          include: ['packages/*/src/**/*.test.ts', 'apps/demo/src/**/*.test.ts', 'apps/docs/src/**/*.test.ts'],
          exclude: ['**/node_modules/**', '**/dist/**'],
        },
      },
      {
        test: {
          name: 'web',
          testTimeout,
          environment: 'happy-dom',
          include: ['packages/{core,web}/src/**/*.test.tsx'],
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
            { find: /^react-native-gesture-handler$/, replacement: mock('gestureHandlerMock.js') },
          ],
          extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.mjs', '.js', '.jsx', '.json'],
        },
        define: { __DEV__: 'true', global: 'globalThis' },
        test: {
          name: 'native',
          testTimeout,
          environment: 'happy-dom',
          include: ['packages/native/src/**/*.test.tsx', 'apps/demo/src/**/*.test.tsx'],
          setupFiles: ['./packages/native/vite/testSetup.js'],
          // Through Vite, so the aliases above apply to these packages' imports too.
          server: { deps: { inline: [/react-native/] } },
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: [
        'packages/core/src/**/*.{ts,tsx}',
        'packages/web/src/**/*.{ts,tsx}',
        'packages/native/src/**/*.{ts,tsx}',
      ],
      exclude: [
        '**/*.test.{ts,tsx}',
        'packages/core/src/index.ts',
        'packages/core/src/icons/index.ts',
        'packages/core/src/icons/{all,paths,paths-fill}.ts',
      ],
      reporter: ['text', 'text-summary', 'json-summary'],
      // Coverage counts every source file of the packages, tested or not. The pure engine is held at 100%; the rest
      // are held at the level they have reached: a floor that only goes up — raise it when you add tests.
      thresholds: {
        'packages/core/src/**': { lines: 100, functions: 100, branches: 100, statements: 100 },
        'packages/web/src/**': { lines: 98, functions: 95, branches: 93, statements: 97 },
        'packages/native/src/**': { lines: 97, functions: 95, branches: 92, statements: 96 },
      },
    },
  },
})
