import { defineConfig } from 'vitest/config'

// Two suites:
// - `core` — the pure engine (@lazarus-ui/core), held to 100%: both renderers trust it for every drop, resize and
//   page decision.
// - `web` — the DOM controls (@lazarus-ui/web) in happy-dom with Testing Library, held to 80% on the files tested.
// The React Native renderer is verified in the demo app.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'core',
          environment: 'node',
          include: ['packages/*/src/**/*.test.ts'],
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
    ],
    coverage: {
      provider: 'v8',
      include: [
        'packages/core/src/**/*.ts',
        'packages/web/src/components/select.tsx',
        'packages/web/src/components/stepper.tsx',
        'packages/web/src/components/inputs.tsx',
      ],
      exclude: ['**/*.test.{ts,tsx}', 'packages/core/src/index.ts', 'packages/core/src/icons/paths.ts'],
      reporter: ['text', 'text-summary'],
      thresholds: {
        'packages/core/src/**': { lines: 100, functions: 100, branches: 100, statements: 100 },
        'packages/web/src/**': { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  },
})
