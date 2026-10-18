import { defineConfig } from 'vitest/config'

// The pure engine (@lazarus-ui/core) is held to 100% coverage — it's the part both renderers trust for every
// drop, resize and page decision. The React / React Native renderers are verified in the demo app.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['packages/*/src/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    coverage: {
      provider: 'v8',
      include: ['packages/core/src/**/*.ts'],
      exclude: ['**/*.test.ts', 'packages/core/src/index.ts', 'packages/core/src/icons/paths.ts'],
      reporter: ['text', 'text-summary'],
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
})
